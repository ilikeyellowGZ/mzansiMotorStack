import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

// Stand in for the Supabase platform inside a fresh in-memory database.
// No provider sessions, user accounts, or network connections are needed.
const db = new PGlite({ extensions: { pgcrypto } });
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema extensions;
    create schema auth;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
    create function auth.jwt() returns jsonb language sql as
      $$ select jsonb_build_object('sub', current_setting('test.subject')) $$;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint);
    create table storage.objects (bucket_id text, name text);
  `);
  const migrations = new URL("../supabase/migrations/", import.meta.url);
  for (const file of (await readdir(migrations)).filter(name => name.endsWith(".sql")).sort()) {
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  }
  await db.exec(`
    insert into public.profiles (clerk_user_id,email,email_verified_at) values
      ('fixture-owner','owner@example.test', now()), ('fixture-staff','staff@example.test', now());
    set test.subject = 'fixture-owner';
    set role authenticated;
    insert into public.onboarding_drafts (user_id) select private.current_profile_id();
  `);
  const submit = async answers => (await db.query("select public.submit_onboarding_request($1::jsonb) as result", [JSON.stringify(answers)])).rows[0].result;
  const answers = {
    dealershipName: "Sample Autos", phone: "0000000000", city: "Sample Town", province: "Gauteng",
    plan: "growth", billingInterval: "monthly", setupPayment: "three_monthly", setupMethod: "online",
    contactPerson: "Sample Owner", contactPhone: "0000000000", preferredTime: "11:15",
    preferredDate: (await db.query("select ((now() at time zone 'Africa/Johannesburg')::date)::text as today")).rows[0].today,
  };
  await assert.rejects(submit(answers), /Accept the current service terms/);
  await db.exec(`
    reset role;
    update public.pricing_configuration set tax_treatment = 'inclusive', service_terms_version = 'sample', privacy_notice_version = 'sample';
    set role authenticated;
    select public.save_onboarding_terms('sample', 'sample');
  `);
  await assert.rejects(submit(answers), /future date/);
  answers.preferredDate = (await db.query("select ((now() at time zone 'Africa/Johannesburg')::date + 1)::text as tomorrow")).rows[0].tomorrow;
  const request = await submit(answers);
  assert.equal(request.due_today_minor, 249967);
  assert.deepEqual(request.setup_schedule_minor, [99967, 99967, 99966]);
  assert.equal((await submit(answers)).id, request.id);
  assert.equal((await db.query("select submitted_request_id from public.onboarding_drafts")).rows[0].submitted_request_id, request.id);
  assert.equal((await db.query("select count(*) from public.appointment_requests")).rows[0].count, 1);

  // Exercise finalization and a duplicate notification without contacting Paystack.
  await db.exec(`
    reset role;
    insert into public.billing_checkout_sessions
      (organization_id, onboarding_request_id, provider_reference, currency, amount_minor)
      select organization_id, id, 'sample-ref', currency, due_today_minor from public.onboarding_requests;
    select public.claim_paystack_checkout('sample-ref');
  `);
  for (let i = 0; i < 2; i++) {
    const result = await db.query(`
      select public.finalize_paystack_checkout('sample-ref', 1, 'sample-customer',
        'sample-subscription', now(), now() + interval '1 month') as result
    `);
    assert.equal(result.rows[0].result.status, "paid");
  }
  assert.equal((await db.query("select count(*) from public.billing_charges")).rows[0].count, 4);
  assert.equal((await db.query("select payment_status from public.onboarding_requests")).rows[0].payment_status, "paid");
  await db.exec("set role authenticated");
  const isOwner = async () => (await db.query("select public.is_organization_owner(id) as owner from public.organizations")).rows[0].owner;
  assert.equal(await isOwner(), true);
  await db.exec(`
    reset role;
    set test.subject = 'fixture-staff';
    insert into public.organization_memberships (organization_id, user_id, role, status)
      select id, private.current_profile_id(), 'manager', 'active' from public.organizations;
    set role authenticated;
  `);
  assert.equal(await isOwner(), false);
  assert.equal((await db.query("select count(*) from public.onboarding_requests")).rows[0].count, 0);
  console.log("Migrations, onboarding terms, assisted setup, quote, retry, checkout finalization, draft linkage and owner checks passed in PGlite.");
} finally {
  await db.close();
}
