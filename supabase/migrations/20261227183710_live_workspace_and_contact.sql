-- The public form goes to the existing private operator queue, never to a tenant.
alter table public.assistant_enquiries add column phone text
  check (phone is null or (length(phone) <= 40 and phone ~ '^\+?([ ().-]*[0-9]){7,15}$'));

-- The same activation check must hold for Data API calls and CSV writes.
do $$
declare relation_name text;
begin
  foreach relation_name in array array['vehicles', 'customers', 'leads', 'dealership_tasks', 'import_jobs'] loop
    execute format('create policy active_workspace on public.%I as restrictive for all to authenticated
      using (exists (select from public.organizations o where o.id = organization_id and o.onboarding_status = ''active''))',
      relation_name);
  end loop;
end;
$$;

-- Protect direct API writes too. An actor managing two organizations must
-- never be able to move a record or attribute its creation to another user.
create function private.guard_workspace_record() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.organization_id is distinct from old.organization_id
        or new.created_by_user_id is distinct from old.created_by_user_id then
      raise exception 'The dealership and creator cannot be changed' using errcode = '42501';
    end if;
    if tg_table_name = 'dealership_tasks' then
      if new.status = 'completed' and old.status <> 'completed' then new.completed_at := now();
      elsif new.status <> 'completed' then new.completed_at := null;
      end if;
    end if;
    new.updated_at := now();
  elsif current_user = 'authenticated' and new.created_by_user_id is distinct from private.current_profile_id() then
    raise exception 'The creator must be the current member' using errcode = '42501';
  end if;
  if tg_table_name <> 'vehicles' then
    if new.assigned_to_user_id is not null and
       (tg_op = 'INSERT' or new.assigned_to_user_id is distinct from old.assigned_to_user_id) and
       not exists (select 1 from public.organization_memberships m
         where m.organization_id = new.organization_id and m.user_id = new.assigned_to_user_id and m.status = 'active') then
      raise exception 'Choose an active member of this dealership' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_workspace_record() from public, anon, authenticated;
create trigger guard_workspace_vehicle before insert or update on public.vehicles
  for each row execute function private.guard_workspace_record();
create trigger guard_workspace_lead before insert or update on public.leads
  for each row execute function private.guard_workspace_record();
create trigger guard_workspace_task before insert or update on public.dealership_tasks
  for each row execute function private.guard_workspace_record();
create trigger guard_workspace_customer before insert or update on public.customers
  for each row execute function private.guard_workspace_record();

-- Profiles are self-only. Return only the names and IDs needed for a
-- manager's assignment picker, scoped to active members of this organization.
create function private.workspace_assignees(p_org uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', m.user_id, 'name',
    coalesce(nullif(trim(p.full_name), ''), initcap(m.role) || ' ' || left(m.user_id::text, 8)))
    order by p.full_name, m.user_id), '[]'::jsonb)
  from public.organization_memberships m join public.profiles p on p.id = m.user_id
  where m.organization_id = p_org and m.status = 'active' and public.is_organization_manager(p_org)
    and exists (select from public.organizations where id = p_org and onboarding_status = 'active');
$$;
revoke all on function private.workspace_assignees(uuid) from public, anon;
grant execute on function private.workspace_assignees(uuid) to authenticated;

create function private.require_workspace(p_org uuid, p_write boolean) returns void
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not public.is_organization_member(p_org)
     or (p_write and not public.is_organization_manager(p_org)) then
    raise exception 'Workspace access denied' using errcode = '42501';
  end if;
  if not exists (select from public.organizations where id = p_org and onboarding_status = 'active') then
    raise exception 'Workspace activation is pending' using errcode = 'P0001';
  end if;
end;
$$;
revoke all on function private.require_workspace(uuid,boolean) from public, anon;
grant execute on function private.require_workspace(uuid,boolean) to authenticated;

-- Explicit projections. The caller's RLS limits salespeople to assigned
-- work, and the customer join stays empty without customer read permission.
create function public.workspace_page(p_org uuid, p_module text, p_search text default '',
  p_status text default '', p_offset integer default 0)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  q text := lower(trim(coalesce(p_search, '')));
  records jsonb;
  manager boolean := public.is_organization_manager(p_org);
begin
  perform private.require_workspace(p_org, false);
  if p_offset is null or p_offset < 0 then raise exception 'Invalid offset'; end if;
  if p_module = 'stock' then
    select jsonb_agg(to_jsonb(r)) into records from (
      select id, stock_number, make, model, variant, model_year, odometer_km, listing_price_minor, status, created_at
      from public.vehicles where organization_id = p_org and (p_status = '' or status = p_status)
        and strpos(lower(concat_ws(' ', stock_number, make, model, variant, model_year, exterior_colour, fuel_type, transmission, status)), q) > 0
      order by created_at desc, id limit 31 offset p_offset
    ) r;
  elsif p_module = 'leads' then
    select jsonb_agg(to_jsonb(r)) into records from (
      select l.id, l.subject, l.enquiry_message, l.status, l.source, l.assigned_to_user_id,
        l.follow_up_at, l.updated_at, (l.consent_to_contact and l.consent_captured_at is not null) as consent_to_contact,
        coalesce(c.business_name, nullif(trim(concat_ws(' ', c.first_name, c.last_name)), '')) as customer,
        c.email, c.phone, nullif(concat_ws(' ', v.make, v.model, v.model_year), '') as vehicle
      from public.leads l
      left join public.customers c on c.organization_id = l.organization_id and c.id = l.customer_id and c.archived_at is null
      left join public.vehicles v on v.organization_id = l.organization_id and v.id = l.vehicle_id
      where l.organization_id = p_org and l.archived_at is null and (p_status = '' or l.status = p_status)
        and strpos(lower(concat_ws(' ', l.subject, l.enquiry_message, l.source, l.status, c.business_name,
          c.first_name, c.last_name, c.phone, c.email, v.make, v.model)), q) > 0
      order by l.updated_at desc, l.id limit 31 offset p_offset
    ) r;
  elsif p_module = 'tasks' then
    select jsonb_agg(to_jsonb(r)) into records from (
      select t.id, t.title, t.description, t.status, t.due_at, t.completed_at, t.assigned_to_user_id,
        l.subject as lead_subject
      from public.dealership_tasks t
      left join public.leads l on l.organization_id = t.organization_id and l.id = t.lead_id and l.archived_at is null
      where t.organization_id = p_org and (p_status = '' or t.status = p_status)
        and strpos(lower(concat_ws(' ', t.title, t.description, t.status, l.subject)), q) > 0
      order by t.status in ('completed','cancelled'), t.due_at nulls last, t.id limit 31 offset p_offset
    ) r;
  else raise exception 'Unknown workspace module';
  end if;
  return jsonb_build_object('manager', manager, 'hasMore', coalesce(jsonb_array_length(records) > 30, false),
    'rows', coalesce(records - 30, '[]'::jsonb),
    'members', case when manager and p_module <> 'stock' then private.workspace_assignees(p_org) else '[]'::jsonb end);
end;
$$;

create function public.add_stock_vehicle(p_org uuid, p_stock text, p_make text, p_model text,
  p_year integer, p_price_minor integer, p_odometer integer)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare location uuid; result uuid;
begin
  perform private.require_workspace(p_org, true);
  if nullif(trim(p_stock),'') is null or nullif(trim(p_make),'') is null or nullif(trim(p_model),'') is null then
    raise exception 'Stock number, make and model are required';
  end if;
  select id into location from public.dealership_locations where organization_id = p_org
    order by is_default desc, created_at, id limit 1;
  if location is null then raise exception 'Add a dealership location first'; end if;
  -- Match the CSV import's serialization and case-insensitive duplicate check.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_org::text));
  if exists (select from public.vehicles where organization_id = p_org and lower(stock_number) = lower(trim(p_stock))) then
    raise exception 'Stock number already exists' using errcode = '23505';
  end if;
  insert into public.vehicles(organization_id, created_by_user_id, location_id, stock_number, make, model,
    model_year, listing_price_minor, odometer_km)
    values (p_org, private.current_profile_id(), location, trim(p_stock), trim(p_make), trim(p_model),
      p_year, p_price_minor, p_odometer) returning id into result;
  return result;
end;
$$;

create function public.capture_workspace_lead(p_org uuid, p_name text, p_email text, p_phone text,
  p_subject text, p_message text, p_source text, p_consent boolean, p_vehicle uuid default null)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  actor uuid := private.current_profile_id();
  mail text := nullif(lower(trim(p_email)), '');
  tel text := nullif(trim(p_phone), '');
  buyer uuid;
  result uuid;
begin
  perform private.require_workspace(p_org, true);
  if nullif(trim(p_name),'') is null or nullif(trim(p_subject),'') is null or (mail is null and tel is null) then
    raise exception 'Provide a name, subject and email or phone';
  end if;
  if mail is not null and mail !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Check the email address';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_org::text));
  begin
    select id into strict buyer from public.customers where organization_id = p_org and archived_at is null
      and (lower(email) = mail or phone = tel);
  exception
    when too_many_rows then raise exception 'Contact matches multiple customers. Resolve it before saving.';
    when no_data_found then
      insert into public.customers(organization_id, created_by_user_id, first_name, email, phone)
        values(p_org, actor, trim(p_name), mail, tel) returning id into buyer;
  end;
  insert into public.leads(organization_id, created_by_user_id, customer_id, vehicle_id, subject, enquiry_message, source, consent_to_contact, consent_captured_at)
    values(p_org, actor, buyer, p_vehicle, trim(p_subject), trim(coalesce(p_message,'')), p_source, p_consent,
      case when p_consent then now() end) returning id into result;
  return result;
end;
$$;

create function public.add_workspace_task(p_org uuid, p_title text, p_assignee uuid,
  p_due timestamptz default null, p_lead uuid default null)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare result uuid;
begin
  perform private.require_workspace(p_org, true);
  if nullif(trim(p_title), '') is null then raise exception 'Enter a task title'; end if;
  if p_lead is not null and not exists (select from public.leads
      where organization_id = p_org and id = p_lead and archived_at is null) then
    raise exception 'Lead unavailable';
  end if;
  insert into public.dealership_tasks(organization_id, created_by_user_id, title, assigned_to_user_id, due_at, lead_id)
    values (p_org, private.current_profile_id(), trim(p_title), p_assignee, p_due, p_lead) returning id into result;
  return result;
end;
$$;

revoke all on function public.workspace_page(uuid,text,text,text,integer),
  public.add_stock_vehicle(uuid,text,text,text,integer,integer,integer),
  public.capture_workspace_lead(uuid,text,text,text,text,text,text,boolean,uuid),
  public.add_workspace_task(uuid,text,uuid,timestamptz,uuid) from public, anon;
grant execute on function public.workspace_page(uuid,text,text,text,integer),
  public.add_stock_vehicle(uuid,text,text,text,integer,integer,integer),
  public.capture_workspace_lead(uuid,text,text,text,text,text,text,boolean,uuid),
  public.add_workspace_task(uuid,text,uuid,timestamptz,uuid) to authenticated;
