# CSV data imports

Dealership owners and managers can use **Workspace → Imports** to add vehicles, customers or leads. Each import uses one UTF-8 CSV file of up to 500 records and 1 MB. The page provides a template for each record type and lets the user map CSV columns to fields.

The source file stays in the browser. The mapped rows are sent to `process_csv_import` for a server-side preview, then checked again when the user confirms the import. Preview rows are not stored. The import job stores the file name and counts; imported records are stored in their operational tables. Invalid and duplicate rows are skipped and listed in the result. Re-importing an unchanged file skips existing vehicles by stock number, VIN or registration; customers by email or phone; and leads by subject and contact. There is no automatic merge or overwrite.

Vehicle imports require a dealership location. Prices in the CSV are ZAR major units, for example `239900.00`; the database stores cents. Leads require a contact email or phone and a subject. A lead import links to an existing customer by email or phone, or creates a customer first. Marketing consent defaults to **off** for imported contacts. Imported vehicles default to draft status, and leads to new status.

## Deployment

Apply `supabase/migrations/20261203111639_csv_data_import.sql` after the Clerk identity migration, then deploy the new frontend. The function runs with the caller's privileges and requires an active owner or manager membership. `import_jobs` has tenant-scoped RLS. The app's generated database type includes the new RPC signature.

`npm test` runs parser tests and an embedded Postgres check that compiles the migration and exercises all three record types, repeat imports, and an unauthorized organization ID. It does not reproduce Supabase RLS, Clerk claims, Storage or a hosted project. The local environment has no Docker or Postgres service, so the migration has not been applied to Supabase here. Before enabling the route in a connected development project, apply the pending base and Clerk migrations, then verify a preview and commit for each type with two separate dealerships and a salesperson account. Check that duplicate and invalid rows are skipped, that a retry does not create extra records, and that one dealership cannot preview or commit into another.

This workflow handles CSV records only. Other document and media uploads still need the separate storage and scanning workflow.
