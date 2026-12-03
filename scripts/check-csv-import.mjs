import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const org = "11111111-1111-4111-8111-111111111111";
const user = "22222222-2222-4222-8222-222222222222";

await db.exec(`
  create role anon;
  create role authenticated;
  create schema private;
  create function private.current_profile_id() returns uuid language sql as $$select '${user}'::uuid$$;
  create function public.is_organization_manager(p_organization_id uuid) returns boolean language sql as $$select p_organization_id = '${org}'::uuid$$;
  create table public.dealership_locations (id uuid primary key default gen_random_uuid(), organization_id uuid, is_default boolean default true, created_at timestamptz default now());
  create table public.import_jobs (id uuid primary key, organization_id uuid, uploaded_by_user_id uuid, bucket_id text, object_path text, file_name text, import_type text, status text, total_rows integer, started_at timestamptz, valid_rows integer, invalid_rows integer, duplicate_rows integer, completed_at timestamptz, updated_at timestamptz);
  create table public.vehicles (id uuid primary key default gen_random_uuid(), organization_id uuid, location_id uuid, created_by_user_id uuid, stock_number text, make text, model text, model_year integer, listing_price_minor integer, vin text, registration_number text, odometer_km integer);
  create table public.customers (id uuid primary key default gen_random_uuid(), organization_id uuid, created_by_user_id uuid, customer_type text, first_name text, last_name text, business_name text, email text, phone text, archived_at timestamptz, created_at timestamptz default now());
  create table public.leads (id uuid primary key default gen_random_uuid(), organization_id uuid, customer_id uuid, created_by_user_id uuid, subject text, enquiry_message text, source text, archived_at timestamptz);
  insert into public.dealership_locations (organization_id) values ('${org}');
`);
const migration = await readFile("supabase/migrations/20261203111639_csv_data_import.sql", "utf8");
await db.exec(migration);
const grants = await db.query("select has_function_privilege('anon', 'public.process_csv_import(uuid,text,text,jsonb,boolean)', 'EXECUTE') as anonymous, has_function_privilege('authenticated', 'public.process_csv_import(uuid,text,text,jsonb,boolean)', 'EXECUTE') as signed_in");
assert.deepEqual(grants.rows[0], { anonymous: false, signed_in: true });

async function process(type, rows, commit = false, orgId = org) {
  const result = await db.query(
    "select public.process_csv_import($1::uuid, $2::text, 'sample.csv', $3::jsonb, $4::boolean) as result",
    [orgId, type, JSON.stringify(rows), commit],
  );
  return result.rows[0].result;
}

const vehicle = { stock_number: "STK-1", make: "Toyota", model: "Corolla", model_year: 2022, listing_price_minor: 23990000, odometer_km: 42000 };
const vehiclePreview = await process("vehicles", [vehicle, { ...vehicle, stock_number: "STK-2", listing_price_minor: "bad" }, vehicle]);
assert.deepEqual([vehiclePreview.valid, vehiclePreview.invalid, vehiclePreview.duplicate], [1, 1, 1]);
const vehicleCommit = await process("vehicles", [vehicle], true);
assert.equal(vehicleCommit.imported, 1);
assert.equal((await process("vehicles", [vehicle], true)).duplicate, 1);

const customer = { first_name: "Nomsa", last_name: "Dlamini", email: "nomsa@example.com", phone: "+27821234567" };
assert.equal((await process("customers", [customer], true)).imported, 1);
assert.equal((await process("customers", [customer])).duplicate, 1);
const lead = { ...customer, subject: "Corolla enquiry", enquiry_message: "Availability?", source: "website" };
assert.equal((await process("leads", [lead], true)).imported, 1);
assert.equal((await process("leads", [lead])).duplicate, 1);
const newLead = { first_name: "Lebo", last_name: "Mokoena", email: "lebo@example.com", subject: "Polo enquiry", source: "phone" };
assert.equal((await process("leads", [newLead], true)).imported, 1);
await db.query("insert into public.customers (organization_id, email, phone) values ($1::uuid, 'other@example.com', '+27999999999')", [org]);
assert.equal((await process("leads", [{ ...lead, phone: "+27999999999", subject: "Another enquiry" }])).invalid, 1);
const counts = await db.query("select (select count(*) from public.vehicles) vehicles, (select count(*) from public.customers) customers, (select count(*) from public.leads) leads");
assert.deepEqual(counts.rows[0], { vehicles: 1, customers: 3, leads: 2 });
await assert.rejects(process("vehicles", [vehicle], false, "33333333-3333-4333-8333-333333333333"));

console.log("CSV migration compiled and vehicle, customer, lead, duplicate, and access checks passed in PGlite.");
await db.close();
