-- Before 20261107210000_clerk_third_party_identity.sql only.
-- One read-only snapshot. The only user-table value returned is count(*).
-- See docs/PRODUCTION-READINESS.md. Any STOP blocks the entire cutover.
WITH auth_state AS (
  SELECT count(*) AS auth_user_count,
         pg_catalog.row_security_active('auth.users'::regclass) AS count_rls_active
  FROM auth.users
),
-- Direct auth.users references from 20261107195358 and 20261107195417.
-- The migration skips rebuilding every FK on profiles. Only profiles.id is expected.
expected(table_name, column_name, delete_action) AS (
  VALUES
    ('profiles',                    'id',                   'CASCADE'),
    ('organizations',               'created_by_user_id',   'NO ACTION'),
    ('organization_memberships',    'user_id',              'CASCADE'),
    ('onboarding_drafts',           'user_id',              'CASCADE'),
    ('onboarding_requests',         'onboarding_user_id',   'NO ACTION'),
    ('onboarding_requests',         'submitted_by_user_id', 'NO ACTION'),
    ('organization_invitations',    'invited_by_user_id',   'NO ACTION'),
    ('organization_invitations',    'accepted_by_user_id',  'NO ACTION'),
    ('audit_events',                'actor_user_id',        'SET NULL'),
    ('user_notification_preferences','user_id',             'CASCADE')
),
actions(code, label) AS (
  VALUES ('a', 'NO ACTION'), ('r', 'RESTRICT'), ('c', 'CASCADE'),
         ('n', 'SET NULL'), ('d', 'SET DEFAULT')
),
inventory AS (
  SELECT fk.oid AS constraint_oid, ns.nspname::text AS source_schema,
         rel.relname::text AS source_table, fk.conname::text AS constraint_name,
         pg_catalog.pg_get_userbyid(rel.relowner)::text AS table_owner,
         pg_catalog.pg_get_constraintdef(fk.oid, false) AS definition,
         ARRAY(
           SELECT a.attname::text
           FROM pg_catalog.unnest(fk.conkey) WITH ORDINALITY AS k(num, pos)
           LEFT JOIN pg_catalog.pg_attribute AS a ON a.attrelid = fk.conrelid AND a.attnum = k.num
           ORDER BY k.pos
         ) AS source_columns,
         ARRAY(
           SELECT a.attname::text
           FROM pg_catalog.unnest(fk.confkey) WITH ORDINALITY AS k(num, pos)
           LEFT JOIN pg_catalog.pg_attribute AS a ON a.attrelid = fk.confrelid AND a.attnum = k.num
           ORDER BY k.pos
         ) AS target_columns,
         del.label AS on_delete, upd.label AS on_update,
         fk.convalidated, fk.condeferrable, fk.condeferred, fk.confmatchtype,
         fk.conparentid <> 0 AS partition_child,
         EXISTS (
           SELECT 1 FROM pg_catalog.pg_depend AS dep
           WHERE dep.classid = 'pg_catalog.pg_class'::regclass AND dep.objid = rel.oid
             AND dep.refclassid = 'pg_catalog.pg_extension'::regclass AND dep.deptype = 'e'
         ) AS extension_owned
  FROM pg_catalog.pg_constraint AS fk
  JOIN pg_catalog.pg_class AS rel ON rel.oid = fk.conrelid
  JOIN pg_catalog.pg_namespace AS ns ON ns.oid = rel.relnamespace
  LEFT JOIN actions AS del ON del.code = fk.confdeltype::text
  LEFT JOIN actions AS upd ON upd.code = fk.confupdtype::text
  WHERE fk.contype = 'f' AND fk.confrelid = 'auth.users'::regclass
),
compared AS (
  SELECT i.*, e.table_name AS expected_table, e.column_name AS expected_column,
         e.delete_action AS expected_delete,
         count(i.constraint_oid) OVER (PARTITION BY i.source_schema, i.source_table, i.source_columns) AS copies,
         count(i.constraint_oid) OVER () AS fk_count
  FROM inventory AS i
  FULL JOIN expected AS e
    ON i.source_schema = 'public' AND i.source_table = e.table_name
   AND i.source_columns = ARRAY[e.column_name]
),
review AS (
  SELECT c.*, s.*,
         pg_catalog.array_remove(ARRAY[
           CASE WHEN s.auth_user_count > 0 THEN 'AUTH_USERS_PRESENT' END,
           CASE WHEN s.count_rls_active THEN 'COUNT_MAY_BE_FILTERED' END,
           CASE WHEN c.constraint_oid IS NULL THEN 'MISSING_EXPECTED' END,
           CASE WHEN c.expected_table IS NULL OR c.target_columns <> ARRAY['id']
             THEN 'UNEXPECTED_REFERENCE' END,
           CASE WHEN c.extension_owned OR c.source_schema IN
             ('auth','storage','realtime','_realtime','extensions','vault','graphql','graphql_public',
              'cron','net','information_schema','pgsodium','pgsodium_masks','pgbouncer')
             OR c.source_schema ~ '^(supabase_|pg_)'
             OR c.table_owner ~ '^(supabase(_|$)|pg_|authenticator$)'
             THEN 'POSSIBLY_PROVIDER_MANAGED' END,
           CASE WHEN pg_catalog.cardinality(c.source_columns) > 1
             OR pg_catalog.cardinality(c.target_columns) > 1 THEN 'MULTI_COLUMN' END,
           CASE WHEN c.copies > 1 THEN 'DUPLICATE_REFERENCE' END,
           CASE WHEN c.constraint_oid IS NOT NULL AND
             (c.on_update IS DISTINCT FROM 'NO ACTION' OR c.on_delete IS NULL
              OR (c.expected_table IS NOT NULL AND c.on_delete IS DISTINCT FROM c.expected_delete))
             THEN 'ACTION_DRIFT' END,
           CASE WHEN c.partition_child OR NOT c.convalidated OR c.condeferrable
             OR c.condeferred OR c.confmatchtype <> 's' THEN 'CONSTRAINT_DRIFT' END
         ], NULL) AS stop_reasons
  FROM compared AS c CROSS JOIN auth_state AS s
)
SELECT CASE WHEN bool_or(pg_catalog.cardinality(stop_reasons) > 0) OVER ()
            THEN 'STOP' ELSE 'REVIEW' END AS cutover,
       auth_user_count, count_rls_active, fk_count, stop_reasons,
       source_schema, source_table, table_owner, constraint_name, source_columns,
       'auth.users' AS target_table, target_columns, on_delete, on_update, definition,
       extension_owned, expected_table, expected_column, expected_delete
FROM review
ORDER BY source_schema, source_table, constraint_name, expected_table, expected_column;
