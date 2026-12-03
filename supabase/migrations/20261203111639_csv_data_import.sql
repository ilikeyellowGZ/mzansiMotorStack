-- Browser-local CSV imports. The source file is never uploaded. Mapped rows are
-- sent to this function for validation but preview rows are not retained.
create or replace function public.process_csv_import(
  p_organization_id uuid,
  p_import_type text,
  p_file_name text,
  p_rows jsonb,
  p_commit boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := private.current_profile_id();
  v_job_id uuid;
  v_location_id uuid;
  v_row jsonb;
  v_result jsonb := '[]'::jsonb;
  v_count integer;
  v_row_number integer := 0;
  v_valid integer := 0;
  v_invalid integer := 0;
  v_duplicate integer := 0;
  v_imported integer := 0;
  v_seen text[] := array[]::text[];
  v_key text;
  v_reason text;
  v_status text;
  v_stock text;
  v_make text;
  v_model text;
  v_vin text;
  v_registration text;
  v_year integer;
  v_price integer;
  v_odometer integer;
  v_first text;
  v_last text;
  v_business text;
  v_email text;
  v_phone text;
  v_subject text;
  v_message text;
  v_source text;
  v_customer_id uuid;
  v_customer_matches integer;
begin
  if p_organization_id is null or not public.is_organization_manager(p_organization_id)
    or v_user_id is null then
    raise exception 'Only an active dealership owner or manager can import records';
  end if;
  if p_import_type is null or p_import_type not in ('vehicles', 'customers', 'leads') then
    raise exception 'Unsupported import type';
  end if;
  if p_file_name is null or length(trim(p_file_name)) = 0 or length(p_file_name) > 255 then
    raise exception 'A valid file name is required';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'Import rows must be an array';
  end if;
  v_count := jsonb_array_length(p_rows);
  if v_count = 0 or v_count > 500 or pg_catalog.octet_length(p_rows::text) > 1048576 then
    raise exception 'Import must contain 1 to 500 rows and be under 1 MB';
  end if;

  if p_import_type = 'vehicles' then
    select id into v_location_id
    from public.dealership_locations
    where organization_id = p_organization_id
    order by is_default desc, created_at, id
    limit 1;
    if v_location_id is null then
      raise exception 'Add a dealership location before importing vehicles';
    end if;
  end if;

  if p_commit then
    -- Serialise import commits for this tenant so duplicate checks stay reliable.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_organization_id::text));
    v_job_id := gen_random_uuid();
    insert into public.import_jobs (
      id, organization_id, uploaded_by_user_id, bucket_id, object_path,
      file_name, import_type, status, total_rows, started_at
    ) values (
      v_job_id, p_organization_id, v_user_id, 'browser-local',
      p_organization_id::text || '/browser-local/' || v_job_id::text,
      trim(p_file_name), p_import_type, 'committing', v_count, now()
    );
  end if;

  for v_row in select value from pg_catalog.jsonb_array_elements(p_rows) loop
    v_row_number := v_row_number + 1;
    v_reason := null;
    v_status := 'valid';
    v_key := null;
    v_customer_id := null;
    if jsonb_typeof(v_row) is distinct from 'object' then
      v_reason := 'Row is not an object.';
    elsif p_import_type = 'vehicles' then
      v_stock := nullif(trim(v_row->>'stock_number'), '');
      v_make := nullif(trim(v_row->>'make'), '');
      v_model := nullif(trim(v_row->>'model'), '');
      v_vin := nullif(upper(trim(v_row->>'vin')), '');
      v_registration := nullif(upper(trim(v_row->>'registration_number')), '');
      if coalesce(v_row->>'model_year', '') ~ '^[0-9]{4}$' then
        v_year := (v_row->>'model_year')::integer;
      else v_year := null; end if;
      if coalesce(v_row->>'listing_price_minor', '') ~ '^[0-9]{1,10}$'
        and (v_row->>'listing_price_minor')::numeric <= 2147483647 then
        v_price := (v_row->>'listing_price_minor')::integer;
      else v_price := null; end if;
      if coalesce(v_row->>'odometer_km', '') ~ '^[0-9]{1,10}$'
        and (v_row->>'odometer_km')::numeric <= 2147483647 then
        v_odometer := (v_row->>'odometer_km')::integer;
      else v_odometer := null; end if;
      if v_stock is null or v_make is null or v_model is null then
        v_reason := 'Stock number, make and model are required.';
      elsif v_year is null or v_year < 1886 or v_year > 2100 then
        v_reason := 'Model year must be between 1886 and 2100.';
      elsif v_price is null then
        v_reason := 'Listing price must be a non-negative ZAR amount.';
      elsif v_odometer is null then
        v_reason := 'Odometer must be a non-negative whole number.';
      else
        v_key := 'stock:' || lower(v_stock);
        if v_key = any(v_seen) or (v_vin is not null and 'vin:' || v_vin = any(v_seen))
          or (v_registration is not null and 'reg:' || v_registration = any(v_seen)) then
          v_status := 'duplicate';
          v_reason := 'Another row in this file has the same stock number, VIN or registration.';
        elsif exists (
          select 1 from public.vehicles
          where organization_id = p_organization_id
            and (lower(stock_number) = lower(v_stock)
              or (v_vin is not null and upper(vin) = v_vin)
              or (v_registration is not null and upper(registration_number) = v_registration))
        ) then
          v_status := 'duplicate';
          v_reason := 'A vehicle with this stock number, VIN or registration already exists.';
        end if;
        v_seen := array_append(v_seen, v_key);
        if v_vin is not null then v_seen := array_append(v_seen, 'vin:' || v_vin); end if;
        if v_registration is not null then v_seen := array_append(v_seen, 'reg:' || v_registration); end if;
      end if;
    else
      v_first := coalesce(trim(v_row->>'first_name'), '');
      v_last := coalesce(trim(v_row->>'last_name'), '');
      v_business := nullif(trim(v_row->>'business_name'), '');
      v_email := nullif(lower(trim(v_row->>'email')), '');
      v_phone := nullif(trim(v_row->>'phone'), '');
      if v_email is null and v_phone is null then
        v_reason := 'Email or phone is required.';
      elsif v_email is not null and v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
        v_reason := 'Email address is invalid.';
      elsif v_business is null and v_first = '' and v_last = '' then
        v_reason := 'A customer name or business name is required.';
      end if;
      if p_import_type = 'leads' then
        v_subject := nullif(trim(v_row->>'subject'), '');
        v_message := coalesce(trim(v_row->>'enquiry_message'), '');
        v_source := coalesce(nullif(trim(v_row->>'source'), ''), 'other');
        if v_reason is null and v_subject is null then
          v_reason := 'Lead subject is required.';
        elsif v_reason is null and v_source not in (
          'website', 'phone', 'walk_in', 'facebook', 'instagram', 'tiktok',
          'marketplace', 'referral', 'whatsapp', 'email', 'other'
        ) then
          v_reason := 'Lead source is unsupported.';
        end if;
        if v_reason is null then
          select count(distinct id) into v_customer_matches
          from public.customers
          where organization_id = p_organization_id and archived_at is null
            and ((v_email is not null and lower(email) = v_email)
              or (v_phone is not null and phone = v_phone));
          if v_customer_matches > 1 then
            v_reason := 'Contact matches multiple customers; resolve it before importing.';
          end if;
        end if;
      end if;
      if v_reason is null then
        if p_import_type = 'customers' then
          v_key := coalesce('email:' || v_email, 'phone:' || v_phone);
          if v_key = any(v_seen)
            or (v_email is not null and 'email:' || v_email = any(v_seen))
            or (v_phone is not null and 'phone:' || v_phone = any(v_seen)) then
            v_status := 'duplicate';
            v_reason := 'Another row in this file has the same email or phone.';
          elsif exists (
            select 1 from public.customers
            where organization_id = p_organization_id and archived_at is null
              and ((v_email is not null and lower(email) = v_email)
                or (v_phone is not null and phone = v_phone))
          ) then
            v_status := 'duplicate';
            v_reason := 'A customer with this email or phone already exists.';
          end if;
          if v_email is not null then v_seen := array_append(v_seen, 'email:' || v_email); end if;
          if v_phone is not null then v_seen := array_append(v_seen, 'phone:' || v_phone); end if;
        else
          v_key := lower(v_subject) || ':' || coalesce(v_email, v_phone);
          if v_key = any(v_seen) then
            v_status := 'duplicate';
            v_reason := 'Another row in this file has this subject and contact.';
          elsif exists (
            select 1 from public.leads l
            join public.customers c on c.organization_id = l.organization_id and c.id = l.customer_id
            where l.organization_id = p_organization_id and l.archived_at is null
              and lower(coalesce(l.subject, '')) = lower(v_subject)
              and ((v_email is not null and lower(c.email) = v_email)
                or (v_phone is not null and c.phone = v_phone))
          ) then
            v_status := 'duplicate';
            v_reason := 'A lead with this subject and contact already exists.';
          end if;
          v_seen := array_append(v_seen, v_key);
        end if;
      end if;
    end if;

    if v_reason is not null and v_status = 'valid' then v_status := 'invalid'; end if;
    if v_status = 'invalid' then
      v_invalid := v_invalid + 1;
    elsif v_status = 'duplicate' then
      v_duplicate := v_duplicate + 1;
    else
      v_valid := v_valid + 1;
      if p_commit then
        begin
          if p_import_type = 'vehicles' then
            insert into public.vehicles (
              organization_id, location_id, created_by_user_id, stock_number,
              make, model, model_year, listing_price_minor, vin,
              registration_number, odometer_km
            ) values (
              p_organization_id, v_location_id, v_user_id, v_stock,
              v_make, v_model, v_year, v_price, v_vin,
              v_registration, v_odometer
            );
          elsif p_import_type = 'customers' then
            insert into public.customers (
              organization_id, created_by_user_id, customer_type, first_name,
              last_name, business_name, email, phone
            ) values (
              p_organization_id, v_user_id,
              case when v_business is not null then 'business' else 'individual' end,
              v_first, v_last, v_business, v_email, v_phone
            );
          else
            select id into v_customer_id from public.customers
            where organization_id = p_organization_id and archived_at is null
              and ((v_email is not null and lower(email) = v_email)
                or (v_phone is not null and phone = v_phone))
            order by created_at, id limit 1;
            if v_customer_id is null then
              insert into public.customers (
                organization_id, created_by_user_id, customer_type, first_name,
                last_name, business_name, email, phone
              ) values (
                p_organization_id, v_user_id,
                case when v_business is not null then 'business' else 'individual' end,
                v_first, v_last, v_business, v_email, v_phone
              ) returning id into v_customer_id;
            end if;
            insert into public.leads (
              organization_id, customer_id, created_by_user_id, subject,
              enquiry_message, source
            ) values (
              p_organization_id, v_customer_id, v_user_id, v_subject,
              v_message, v_source
            );
          end if;
          v_status := 'imported';
          v_imported := v_imported + 1;
        exception when others then
          v_status := 'invalid';
          v_reason := 'The database rejected this row.';
          v_invalid := v_invalid + 1;
          v_valid := v_valid - 1;
        end;
      end if;
    end if;
    v_result := v_result || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'row_number', v_row_number, 'status', v_status, 'reason', v_reason
      )
    );
  end loop;

  if p_commit then
    update public.import_jobs set
      status = 'completed', valid_rows = v_imported,
      invalid_rows = v_invalid, duplicate_rows = v_duplicate,
      completed_at = now(), updated_at = now()
    where id = v_job_id and organization_id = p_organization_id;
  end if;
  return pg_catalog.jsonb_build_object(
    'job_id', v_job_id, 'total', v_count, 'valid', v_valid,
    'invalid', v_invalid, 'duplicate', v_duplicate,
    'imported', v_imported, 'rows', v_result
  );
end;
$$;

revoke all on function public.process_csv_import(uuid, text, text, jsonb, boolean) from public, anon;
grant execute on function public.process_csv_import(uuid, text, text, jsonb, boolean) to authenticated;
