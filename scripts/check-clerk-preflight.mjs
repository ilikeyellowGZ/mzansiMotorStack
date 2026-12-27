import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

// No database URL, migrations, DDL or stored fixture records. Every query is
// executed in a read-only transaction in a fresh, in-memory PostgreSQL engine.
const read = path => readFile(new URL(path, import.meta.url), "utf8");
const sql = await read("./sql/clerk-identity-preflight.sql");
const db = new PGlite();
async function run(statement, params = []) {
  await db.exec("begin read only");
  try {
    return (await db.query(statement, params)).rows;
  } finally {
    await db.exec("rollback");
  }
}

// Parse the application baseline as text only. Fail if its inline FK set changes.
async function baseline() {
  const keys = [];
  for (const file of ["20261107195358_onboarding_and_billing_intents", "20261107195417_dealership_operational_schema"]) {
    const source = await read("../supabase/migrations/" + file + ".sql");
    let table;
    for (const line of source.split("\n")) {
      table = line.match(/^create table public\.(\w+)/i)?.[1] ?? table;
      const column = line.match(/^\s+(\w+) uuid .*references auth\.users\(id\)/i)?.[1];
      if (column) keys.push({
        table, column,
        deletion: /on delete cascade/i.test(line) ? "c" : /on delete set null/i.test(line) ? "n" : "a",
      });
    }
  }
  assert.equal(keys.length, 10);
  return keys;
}

// Use PostgreSQL's real catalog types and functions first, substituting only
// an empty count source and a relation that exists in a pristine engine.
const empty = sql.replaceAll("'auth.users'::regclass", "'pg_catalog.pg_class'::regclass")
  .replace("FROM auth.users", "FROM (SELECT 1 WHERE false) AS empty_users");

// For positive cases supply catalog-shaped CTEs. Only the relation bindings,
// owner/definition lookups and RLS signal are mocked. The joins, ordinality,
// action translation, comparison and decision logic are the release SQL.
const synthetic = sql
  .replace("WITH auth_state AS", `WITH
    fixtures AS (
      SELECT * FROM jsonb_to_recordset($1::jsonb) AS f(
        oid oid, conname text, conrelid oid, confrelid oid, contype text,
        conkey smallint[], confkey smallint[], confdeltype text, confupdtype text,
        convalidated boolean, condeferrable boolean, condeferred boolean,
        confmatchtype text, conparentid oid, definition text,
        relname text, owner_name text, schema_name text, extension_owned boolean
      )
    ),
    relations AS (SELECT conrelid AS oid, relname, conrelid AS relnamespace, owner_name FROM fixtures),
    namespaces AS (SELECT conrelid AS oid, schema_name AS nspname FROM fixtures),
    attributes AS (
      SELECT * FROM jsonb_to_recordset($2::jsonb) AS a(attrelid oid, attnum smallint, attname text)
    ),
    dependencies AS (
      SELECT 'pg_catalog.pg_class'::regclass AS classid, conrelid AS objid,
             'pg_catalog.pg_extension'::regclass AS refclassid, 'e' AS deptype
      FROM fixtures WHERE extension_owned
    ),
    auth_state AS`)
  .replace("pg_catalog.row_security_active('auth.users'::regclass)", "$4::boolean")
  .replace("FROM auth.users", "FROM pg_catalog.generate_series(1, $3::integer)")
  .replace("'auth.users'::regclass", "42::oid")
  .replace("pg_catalog.pg_constraint AS fk", "fixtures AS fk")
  .replace("pg_catalog.pg_class AS rel", "relations AS rel")
  .replace("pg_catalog.pg_namespace AS ns", "namespaces AS ns")
  .replaceAll("pg_catalog.pg_attribute AS a", "attributes AS a")
  .replace("pg_catalog.pg_depend AS dep", "dependencies AS dep")
  .replace("pg_catalog.pg_get_userbyid(rel.relowner)", "rel.owner_name")
  .replace("pg_catalog.pg_get_constraintdef(fk.oid, false)", "fk.definition");

function inspect(keys, users = 0, rls = false) {
  const attributes = [
    { attrelid: 42, attnum: 1, attname: "id" },
    { attrelid: 42, attnum: 2, attname: "tenant" },
  ];
  const constraints = keys.map(({ table, column, deletion, ...overrides }, index) => {
    const relation = 100 + index;
    attributes.push({ attrelid: relation, attnum: 1, attname: column },
                    { attrelid: relation, attnum: 2, attname: "company" });
    return {
      oid: 200 + index, conrelid: relation, confrelid: 42, contype: "f",
      conname: table + "_" + column + "_fkey", conkey: [1], confkey: [1],
      confdeltype: deletion ?? "a", confupdtype: "a", convalidated: true,
      condeferrable: false, condeferred: false, confmatchtype: "s", conparentid: 0,
      definition: "FOREIGN KEY (" + column + ") REFERENCES auth.users(id)",
      relname: table, schema_name: "public", owner_name: "fixture_owner", ...overrides,
    };
  });
  return run(synthetic, [JSON.stringify(constraints), JSON.stringify(attributes), users, rls]);
}

let scenarios = 0;
function stopped(rows, ...reasons) {
  assert.ok(rows.length && rows.every(row => row.cutover === "STOP"));
  for (const reason of reasons) assert.ok(rows.some(row => row.stop_reasons.includes(reason)), reason);
  scenarios++;
}

try {
  // An absent target must raise an error, never a misleading zero.
  await assert.rejects(run(sql), error => error.code === "42P01" || error.code === "3F000");
  scenarios++;
  const missing = await run(empty);
  stopped(missing, "MISSING_EXPECTED");
  assert.equal(missing.length, 10);
  assert.ok(missing.every(row => row.fk_count === 0 && row.constraint_name === null));

  const keys = await baseline();
  const extra = { table: "other", column: "buyer" };
  const clean = await inspect([...keys, { ...extra, contype: "c" }, { ...extra, confrelid: 99 }]);
  assert.equal(clean.length, 10);
  assert.ok(clean.every(row => row.cutover === "REVIEW" && !row.stop_reasons.length &&
    row.auth_user_count === 0 && row.fk_count === 10 && row.table_owner === "fixture_owner"));
  assert.equal(clean.find(row => row.source_table === "profiles").on_delete, "CASCADE");
  assert.equal(clean.find(row => row.source_table === "audit_events").on_delete, "SET NULL");
  scenarios++;

  const populated = await inspect(keys, 3);
  stopped(populated, "AUTH_USERS_PRESENT");
  assert.ok(populated.every(row => row.auth_user_count === 3));
  stopped(await inspect(keys, 0, true), "COUNT_MAY_BE_FILTERED");
  stopped(await inspect(keys.slice(1)), "MISSING_EXPECTED");
  stopped(await inspect([...keys, keys[0]]), "DUPLICATE_REFERENCE");
  const extraProfile = await inspect([...keys, { table: "profiles", column: "reviewer_id" }]);
  stopped(extraProfile, "UNEXPECTED_REFERENCE");
  assert.deepEqual(extraProfile.find(row => row.constraint_name === "profiles_reviewer_id_fkey").stop_reasons,
    ["UNEXPECTED_REFERENCE"]);
  const wrongSchema = await inspect([{ ...keys[0], schema_name: "custom" }, ...keys.slice(1)]);
  stopped(wrongSchema, "UNEXPECTED_REFERENCE", "MISSING_EXPECTED");
  assert.equal(wrongSchema.length, 11);
  assert.ok(wrongSchema.every(row => row.fk_count === 10));
  stopped(await inspect([...keys, { ...extra, schema_name: "auth" }]), "POSSIBLY_PROVIDER_MANAGED", "UNEXPECTED_REFERENCE");
  stopped(await inspect([...keys, { ...extra, schema_name: "storage" }]), "POSSIBLY_PROVIDER_MANAGED");
  for (const variant of [
    { owner_name: "supabase_auth_admin" }, { extension_owned: true }, { confkey: [2] },
    { confupdtype: "c" }, { deletion: "r" }, { convalidated: false }, { condeferrable: true }, { conparentid: 1 },
  ]) {
    const reason = variant.owner_name || variant.extension_owned ? "POSSIBLY_PROVIDER_MANAGED"
      : variant.confkey ? "UNEXPECTED_REFERENCE"
      : variant.confupdtype || variant.deletion ? "ACTION_DRIFT" : "CONSTRAINT_DRIFT";
    stopped(await inspect([{ ...keys[0], ...variant }, ...keys.slice(1)]), reason);
  }
  const definition = "FOREIGN KEY (company, buyer) REFERENCES auth.users(tenant, id) ON UPDATE RESTRICT ON DELETE SET DEFAULT";
  const mixed = await inspect([...keys, {
    ...extra, schema_name: "custom", conkey: [2, 1], confkey: [2, 1],
    confdeltype: "d", confupdtype: "r", definition,
  }]);
  stopped(mixed, "MULTI_COLUMN", "UNEXPECTED_REFERENCE", "ACTION_DRIFT");
  const composite = mixed.find(row => row.source_schema === "custom");
  assert.equal(composite.fk_count, 11);
  assert.equal(composite.definition, definition);
  assert.equal(composite.on_delete, "SET DEFAULT");
  assert.equal(composite.on_update, "RESTRICT");
  assert.deepEqual(composite.source_columns, ["company", "buyer"]);
  assert.deepEqual(composite.target_columns, ["tenant", "id"]);
  console.log(`Clerk preflight passed ${scenarios} isolated read-only scenarios (${keys.length} baseline FKs).`);
} finally {
  await db.close();
}
