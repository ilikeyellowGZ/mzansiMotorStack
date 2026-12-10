update public.pricing_configuration
set marketing_plans = jsonb_set(
      marketing_plans,
      '{starter}',
      (marketing_plans -> 'starter') || jsonb_build_object(
        'monthly_minor', 164900,
        'ad_min_minor', 120000
      ),
      false
    ),
    updated_at = now()
where singleton;

-- Quote the new Essentials rate for new onboarding requests.
create or replace function public.submit_onboarding_request(p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select private.current_profile_id());
  v_user_email text;
  v_email_confirmed_at timestamptz;
  v_terms_at timestamptz;
  v_profile_terms_version text;
  v_profile_privacy_version text;
  v_plan text := p_answers ->> 'plan';
  v_billing text := p_answers ->> 'billingInterval';
  v_method text := p_answers ->> 'setupMethod';
  v_setup_payment text := p_answers ->> 'setupPayment';
  v_monthly integer;
  v_annual integer;
  v_saving integer;
  v_subscription integer;
  v_setup_fee integer;
  v_parts smallint;
  v_schedule integer[];
  v_due_today integer;
  v_tax_status text;
  v_organization_id uuid;
  v_location_id uuid;
  v_request_id uuid;
  v_existing public.onboarding_requests%rowtype;
  v_source_count integer;
  v_status text := 'awaiting_billing_configuration';
  v_i integer;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  select u.email, u.email_verified_at into v_user_email, v_email_confirmed_at
  from public.profiles u where u.id = v_user_id;
  if v_email_confirmed_at is null then raise exception 'Verify your email before completing onboarding'; end if;
  if exists (select 1 from public.organization_invitations i where lower(trim(i.email)) = lower(trim(v_user_email)) and i.status = 'pending' and i.expires_at > now()) then
    raise exception 'Accept your outstanding dealership invitation before creating a dealership';
  end if;
  select p.terms_accepted_at, p.terms_version, p.privacy_version
    into v_terms_at, v_profile_terms_version, v_profile_privacy_version
    from public.profiles p where p.id = v_user_id;
  if v_terms_at is null then raise exception 'Accept the current service terms before completing onboarding'; end if;
  if not exists (
    select 1 from public.pricing_configuration pc where pc.singleton
      and pc.service_terms_version = v_profile_terms_version
      and pc.privacy_notice_version = v_profile_privacy_version
  ) then raise exception 'Accept the current service terms and privacy notice before completing onboarding'; end if;
  if p_answers ? 'password' then raise exception 'Passwords cannot be saved in onboarding data'; end if;

  select * into v_existing from public.onboarding_requests r where r.onboarding_user_id = v_user_id;
  if found then
    return jsonb_build_object(
      'id', v_existing.id, 'status', v_existing.status, 'currency', v_existing.currency,
      'due_today_minor', v_existing.due_today_minor, 'setup_fee_minor', v_existing.setup_fee_minor,
      'installments', v_existing.setup_installments, 'setup_schedule_minor', to_jsonb(v_existing.setup_schedule_minor)
    );
  end if;

  if exists (select 1 from public.organization_memberships m where m.user_id = v_user_id and m.status = 'active') then
    raise exception 'This account already belongs to a dealership';
  end if;

  if v_plan not in ('essentials', 'growth', 'managed') then raise exception 'Select a valid subscription plan'; end if;
  if v_billing not in ('monthly', 'annual') then raise exception 'Select a valid billing interval'; end if;
  if v_method not in ('self_service', 'online', 'in_person') then raise exception 'Select a setup method'; end if;
  if v_setup_payment not in ('upfront', 'three_monthly') then raise exception 'Select a setup payment option'; end if;
  if nullif(trim(p_answers ->> 'dealershipName'), '') is null
      or nullif(trim(p_answers ->> 'phone'), '') is null
      or nullif(trim(p_answers ->> 'city'), '') is null
      or nullif(trim(p_answers ->> 'province'), '') is null then
    raise exception 'Complete the dealership name, phone, city and province';
  end if;

  if v_plan = 'essentials' then v_monthly := 164900; v_annual := 1780920; v_saving := 197880;
  elsif v_plan = 'growth' then v_monthly := 150000; v_annual := 1620000; v_saving := 180000;
  else v_monthly := 350000; v_annual := 3780000; v_saving := 420000; end if;
  v_subscription := case when v_billing = 'annual' then v_annual else v_monthly end;

  if v_method = 'self_service' then
    v_setup_fee := case when v_plan = 'managed' then 450000 else 0 end;
  else
    v_setup_fee := case when v_plan = 'essentials' then 149900 when v_plan = 'growth' then 299900 else 599900 end;
  end if;
  v_parts := case when v_setup_fee > 0 and v_setup_payment = 'three_monthly' then 3 else 1 end;
  v_schedule := array[]::integer[];
  if v_parts = 1 then v_schedule := array[v_setup_fee];
  else
    for v_i in 1..v_parts loop
      v_schedule := array_append(v_schedule, (v_setup_fee / v_parts) + case when v_i <= (v_setup_fee % v_parts) then 1 else 0 end);
    end loop;
  end if;
  v_due_today := v_subscription + coalesce(v_schedule[1], 0);
  select pc.tax_treatment into v_tax_status from public.pricing_configuration pc where pc.singleton;

  insert into public.organizations (
    name, created_by_user_id, phone, city, province, address, role, staff_size, stock_band, help_areas,
    website_status, website_url, website_review_requested, social_platforms, social_profiles, social_help
  ) values (
    trim(p_answers ->> 'dealershipName'), v_user_id, trim(p_answers ->> 'phone'), trim(p_answers ->> 'city'),
    trim(p_answers ->> 'province'), nullif(trim(p_answers ->> 'address'), ''), coalesce(p_answers ->> 'role', 'Owner'),
    coalesce(p_answers ->> 'staffSize', 'Just me'), coalesce(p_answers ->> 'stockBand', '1–10'),
    array(select jsonb_array_elements_text(coalesce(p_answers -> 'helpAreas', '[]'::jsonb))),
    coalesce(nullif(p_answers ->> 'websiteStatus', ''), 'not_now'), nullif(p_answers ->> 'websiteUrl', ''),
    coalesce((p_answers ->> 'websiteReview')::boolean, false),
    array(select jsonb_array_elements_text(coalesce(p_answers -> 'socialPlatforms', '[]'::jsonb))),
    coalesce(p_answers -> 'socialProfiles', '{}'::jsonb), nullif(p_answers ->> 'socialHelp', '')
  ) returning id into v_organization_id;

  insert into public.dealership_locations (organization_id, name, city, province, address, is_default)
  values (v_organization_id, trim(p_answers ->> 'dealershipName'), trim(p_answers ->> 'city'),
    trim(p_answers ->> 'province'), nullif(trim(p_answers ->> 'address'), ''), true)
  returning id into v_location_id;
  insert into public.organization_memberships (organization_id, user_id, role, status)
  values (v_organization_id, v_user_id, 'owner', 'active');

  insert into public.onboarding_requests (
    onboarding_user_id, organization_id, submitted_by_user_id, plan_code, billing_interval, setup_method,
    subscription_amount_minor, annual_total_minor, annual_saving_minor, setup_fee_minor, setup_installments,
    setup_schedule_minor, due_today_minor, tax_status, service_scope_snapshot
  ) values (
    v_user_id, v_organization_id, v_user_id, v_plan, v_billing, v_method, v_subscription, v_annual, v_saving,
    v_setup_fee, v_parts, v_schedule, v_due_today, coalesce(v_tax_status, 'configuration_required'),
    jsonb_build_object(
      'answers', p_answers - 'password', 'email', v_user_email, 'currency', 'ZAR',
      'amount_due_today_before_tax_configuration', v_due_today, 'setup_schedule_minor', to_jsonb(v_schedule),
      'tax_treatment', coalesce(v_tax_status, 'configuration_required'),
      'ai_allowances', 'configuration_required', 'messaging_allowances', 'configuration_required',
      'payment_provider', 'unconfigured', 'service_terms_version', v_profile_terms_version,
      'privacy_notice_version', v_profile_privacy_version
    )
  ) returning id into v_request_id;

  update public.onboarding_drafts
    set submitted_request_id = v_request_id, current_step = 7, updated_at = now()
    where user_id = v_user_id;

  if v_method <> 'self_service' then
    if nullif(trim(p_answers ->> 'preferredDate'), '') is null or nullif(trim(p_answers ->> 'preferredTime'), '') is null then
      raise exception 'Provide a preferred date and time for your assistance request';
    end if;
    if (p_answers ->> 'preferredDate')::date <= (now() at time zone 'Africa/Johannesburg')::date then
      raise exception 'Choose a future date for your assistance request';
    end if;
    if nullif(trim(p_answers ->> 'contactPerson'), '') is null or nullif(trim(p_answers ->> 'contactPhone'), '') is null then
      raise exception 'Provide the assistance contact name and phone number';
    end if;
    if v_method = 'in_person' and nullif(trim(p_answers ->> 'appointmentAddress'), '') is null then
      raise exception 'Provide the dealership address for an in-person visit request';
    end if;
    insert into public.appointment_requests (
      organization_id, source_onboarding_request_id, preferred_date, preferred_time, meeting_format,
      contact_name, contact_phone, address, notes, travel_quote_status, status
    ) values (
      v_organization_id, v_request_id, (p_answers ->> 'preferredDate')::date,
      (p_answers ->> 'preferredTime')::time, case when v_method = 'in_person' then 'in_person' else 'online' end,
      trim(p_answers ->> 'contactPerson'), trim(p_answers ->> 'contactPhone'),
      nullif(trim(p_answers ->> 'appointmentAddress'), ''), nullif(trim(p_answers ->> 'appointmentNotes'), ''),
      case when v_method = 'in_person' then 'pending' else 'not_applicable' end, 'requested'
    );
  end if;

  if coalesce((p_answers ->> 'websiteReview')::boolean, false) then
    insert into public.service_requests (organization_id, source_onboarding_request_id, service_code, status, details)
      values (v_organization_id, v_request_id, 'website_review', 'awaiting_activation', jsonb_build_object('website_url', p_answers ->> 'websiteUrl'));
  end if;
  if v_plan = 'managed' or coalesce((p_answers ->> 'websiteOptions')::boolean, false) then
    insert into public.service_requests (organization_id, source_onboarding_request_id, service_code, status, details)
      values (v_organization_id, v_request_id, 'website_build', 'awaiting_activation', jsonb_build_object('scope', 'up_to_five_standard_pages_and_vehicle_templates'));
  end if;
  if v_plan = 'managed' then
    insert into public.service_requests (organization_id, source_onboarding_request_id, service_code, status, details)
      values (v_organization_id, v_request_id, 'managed_social', 'awaiting_activation', jsonb_build_object('scope', 'eight_original_posts_adapted_for_facebook_and_instagram'));
  elsif (p_answers ->> 'socialHelp') in ('profile_setup', 'ongoing', 'discuss') then
    insert into public.service_requests (organization_id, source_onboarding_request_id, service_code, status, details)
      values (v_organization_id, v_request_id,
        case when p_answers ->> 'socialHelp' = 'profile_setup' then 'social_profile_setup' else 'managed_social' end,
        'awaiting_activation', jsonb_build_object('requested_help', p_answers ->> 'socialHelp'));
  end if;

  insert into public.audit_events (organization_id, actor_user_id, event_type, record_type, record_id, details)
  values (v_organization_id, v_user_id, 'onboarding.requested', 'onboarding_request', v_request_id::text,
    jsonb_build_object('plan_code', v_plan, 'billing_interval', v_billing, 'payment_status', 'not_configured'));

  return jsonb_build_object(
    'id', v_request_id, 'status', v_status, 'currency', 'ZAR', 'due_today_minor', v_due_today,
    'setup_fee_minor', v_setup_fee, 'installments', v_parts, 'setup_schedule_minor', to_jsonb(v_schedule)
  );
end;
$$;
