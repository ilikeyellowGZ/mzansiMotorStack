# CSV data imports

Dealership owners and managers can use **Workspace → Imports** to add vehicles, customers or leads. Each import uses one UTF-8 CSV file of up to 500 records and 1 MB. The page provides a template for each record type and lets the user map CSV columns to fields.

The source file stays in the browser. The mapped rows are sent to `process_csv_import` for a server-side preview, then checked again when the user confirms the import. Preview rows are not stored. The import job stores the file name and counts; imported records are stored in their operational tables. Invalid and duplicate rows are skipped and listed in the result. Re-importing an unchanged file skips existing vehicles by stock number, VIN or registration; customers by email or phone; and leads by subject and contact. There is no automatic merge or overwrite.

Vehicle imports require a dealership location. Prices in the CSV are ZAR major units, for example `239900.00`; the database stores cents. Leads require a contact email or phone and a subject. A lead import links to an existing customer by email or phone, or creates a customer first. Marketing consent defaults to **off** for imported contacts. Imported vehicles default to draft status, and leads to new status.

## Deployment and verification

Follow the [ordered migration plan](PRODUCTION-READINESS.md). The caller-scoped process_csv_import function requires an active owner or manager membership. The live workspace migration also restricts access to operational records and import history to active organizations. Pending and closed organizations cannot commit imports.

The isolated CSV check exercises parsing and import behavior with stub tables. The separate workspace test runs the CSV function under PostgreSQL row-level security with synthetic Clerk subjects and verifies visibility in the live record queries. Neither test verifies a hosted project. Before release, repeat preview, commit, duplicate handling and tenant checks in an approved staging environment.
