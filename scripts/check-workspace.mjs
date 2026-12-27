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
  const query = async (sql, ...args) => (await db.query(sql, args)).rows;
  const one = async (sql, ...args) => Object.values((await query(sql, ...args))[0])[0];
  const as = subject => one("select set_config('test.subject', $1, false)", subject);
  const page = (org, type, search = "", status = "", offset = 0) =>
    one("select workspace_page($1,$2,$3,$4,$5)", org, type, search, status, offset);
  const stock = (org, number) => one("select add_stock_vehicle($1,$2,'Test','Hatch',2025,105050,100)", org, number);
  const lead = (org, car, email = "a@example.test", phone = "") =>
    one("select capture_workspace_lead($1,'Buyer',$2,$3,'Availability','Test question','phone',false,$4)", org, email, phone, car);
  const task = (org, user, linked = null) =>
    one("select add_workspace_task($1,'Check details',$2,now(),$3)", org, user, linked);
  const ids = {};
  for (const name of ["owner","manager","sales","peer","paused","other","dual"]) {
    ids[name] = await one("insert into profiles(clerk_user_id,full_name) values ($1,$1) returning id", name);
  }
  async function tenant(name, owner) {
    const id = await one(`insert into organizations(name,created_by_user_id,phone,city,province,role,staff_size,stock_band,onboarding_status)
      values ($1,$2,'0000000000','Town','Gauteng','Owner','Just me','More than 60','active') returning id`, name, owner);
    await query("insert into dealership_locations(organization_id,name,city,province,is_default) values ($1,'Main','Town','Gauteng',true)", id);
    await query("insert into organization_memberships(organization_id,user_id,role) values ($1,$2,'owner'),($1,$3,'manager')", id,owner,ids.dual);
    return id;
  }
  const a = await tenant("Alpha", ids.owner);
  const b = await tenant("Beta", ids.other);
  await query(`insert into organization_memberships(organization_id,user_id,role,status)
    values ($1,$2,'manager','active'),($1,$3,'salesperson','active'),($1,$4,'salesperson','active'),($1,$5,'manager','suspended')`,
    a,ids.manager,ids.sales,ids.peer,ids.paused);
  await db.exec("set role anon");
  await assert.rejects(page(a,"stock"), /permission denied/);
  await assert.rejects(query("select * from assistant_enquiries"), /permission denied/);
  await db.exec("reset role; set role authenticated");
  await as("other");
  const otherCar = await stock(b, "001");
  const otherLead = await lead(b,otherCar);
  await as("owner");
  await assert.rejects(page(b,"stock"), /access denied/);
  await assert.rejects(stock(b,"002"), /access denied/);
  assert.equal(await one("select count(*) from vehicles"), 0);
  const car = await stock(a,"001");
  await assert.rejects(stock(a,"001"), /already exists/);
  await assert.rejects(lead(a,otherCar), /foreign key/);
  assert.equal(await one("select count(*) from customers"),0);
  await assert.rejects(task(a,ids.sales,otherLead), /Lead unavailable/);
  await assert.rejects(task(a,ids.other), /active member/);
  await assert.rejects(task(a,ids.paused), /active member/);
  await assert.rejects(query("insert into dealership_tasks(organization_id,title,created_by_user_id) values ($1,'Invalid',$2)",a,ids.manager),/creator/);
  await as("manager");
  const first = await lead(a,car);
  await lead(a,null,"A@example.test");
  assert.equal(await one("select count(*) from customers"),1);
  await lead(a,null,"b@example.test","0000000000");
  await assert.rejects(lead(a,null,"a@example.test","0000000000"), /multiple customers/);
  const leads = await page(a,"leads","a@example.test");
  assert.equal(leads.rows.length,2);
  assert.equal(leads.rows[0].consent_to_contact,false);
  assert.equal(leads.manager,true);
  assert.deepEqual(leads.members.map(m=>m.name).sort(),["dual","manager","owner","peer","sales"]);
  await assert.rejects(query("update leads set assigned_to_user_id=$1 where id=$2",ids.paused,first),/active member/);
  await query("update leads set assigned_to_user_id=$1 where id=$2",ids.sales,first);
  const follow = await task(a,ids.sales,first);
  await task(a,ids.peer);
  await query("update dealership_tasks set status='completed' where id=$1",follow);
  assert.ok((await page(a,"tasks","","completed")).rows[0].completed_at);
  await query("update dealership_tasks set status='open' where id=$1",follow);
  assert.equal(await one("select completed_at from dealership_tasks where id=$1",follow),null);
  await query("update vehicles set status='available' where id=$1",car);
  assert.equal((await page(a,"stock","hatCH","available")).rows[0].listing_price_minor,105050);
  await as("sales");
  assert.equal((await page(a,"stock")).rows.length,1);
  assert.equal((await page(a,"tasks")).rows.length,1);
  const assigned = await page(a,"leads");
  assert.deepEqual(assigned.rows.map(row=>row.id),[first]);
  assert.equal(assigned.rows[0].email,null);
  assert.equal(assigned.manager,false);
  assert.deepEqual(assigned.members,[]);
  assert.equal((await page(a,"leads","example.test")).rows.length,0);
  for (const attempt of [()=>stock(a,"bad"),()=>task(a,ids.sales),()=>lead(a,car)]) {
    await assert.rejects(attempt(), /access denied/);
  }
  for (const table of ["vehicles","leads","dealership_tasks"]) {
    assert.deepEqual(await query("update "+table+" set status=status returning id"),[]);
  }
  await assert.rejects(query("select * from assistant_enquiries"),/permission denied/);
  await as("paused");
  await assert.rejects(page(a,"stock"),/access denied/);
  await as("unknown");
  await assert.rejects(page(a,"tasks"),/access denied/);
  await as("dual");
  await assert.rejects(query("update dealership_tasks set organization_id=$1 where id=$2",b,follow),/cannot be changed/);
  assert.equal((await page(b,"stock")).rows[0].id,otherCar);
  await query("select add_stock_vehicle($1,n::text,'Test','Hatch',2025,999,100) from generate_series(10,39) n",a);
  assert.equal((await page(a,"stock")).hasMore,true);
  assert.equal((await page(a,"stock")).rows.length,30);
  assert.equal((await page(a,"stock","","",30)).rows.length,1);
  await db.exec("reset role");
  await query("update organizations set onboarding_status='closed' where id=$1",a);
  const contact = phone => query(`insert into assistant_enquiries(request_id,kind,name,email,phone,dealership,summary)
    values(gen_random_uuid(),'other','Test','user@example.test',$1,'Sample','Question') returning status, expires_at > now() as expires`,phone);
  assert.deepEqual(await contact("+27 000 000 000"),[{status:"received",expires:true}]);
  await assert.rejects(contact("abc"),/check constraint/);
  await db.exec("set role authenticated");
  await as("owner");
  await assert.rejects(page(a,"leads"),/activation/);
  assert.equal(await one("select count(*) from vehicles"),0);
  assert.deepEqual(await query("update leads set status='won' returning id"),[]);
  console.log("Workspace isolation, record lifecycle, pagination, activation and contact storage passed in PGlite.");
} catch (error) {
  console.error(error.message, error.detail ?? "", error.where ?? "", error.stack?.split("\n").filter(line => line.includes("check-workspace")).join("\n"));
  process.exitCode = 1;
} finally {
  await db.close();
}
