/**
 * JobApplier - Supabase Schema Migration Script
 *
 * Reads schema.sql and executes it against the Supabase database
 * using the service-role key (bypasses RLS).
 *
 * Usage:
 *   SUPABASE_URL=https://<project>.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
 *   node supabase/migrate.js
 *
 * Or create a .env file in the project root with those variables
 * and install dotenv:  npm install dotenv
 */

const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

// ---------- Load environment variables ----------
try {
  require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });
} catch {
  // dotenv is optional; environment variables can be set directly
}

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error(
    "Error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required.\n" +
      "Set them in a .env file at the project root or export them in your shell."
  );
  process.exit(1);
}

// ---------- Initialise Supabase client with service role ----------
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// ---------- Read schema file ----------
const schemaPath = path.resolve(__dirname, "schema.sql");

if (!fs.existsSync(schemaPath)) {
  console.error(`Error: Schema file not found at ${schemaPath}`);
  process.exit(1);
}

const schemaSql = fs.readFileSync(schemaPath, "utf-8");

// ---------- Run migration ----------
async function migrate() {
  console.log("Starting migration...");
  console.log(`  Supabase URL : ${SUPABASE_URL}`);
  console.log(`  Schema file  : ${schemaPath}`);
  console.log("");

  // Use the rpc call to execute raw SQL via a Postgres function.
  // Supabase exposes this through the `rpc` method when calling
  // a server-side function, but raw SQL execution is best done
  // through the REST endpoint for the `query` function or via
  // the management API.
  //
  // The recommended approach is to use supabase.rpc with a
  // custom exec_sql function, or the Supabase Management API.
  // Below we split the SQL into individual statements and
  // execute them via the PostgREST rpc interface.

  // First, try using the pg_net or exec_sql rpc if available.
  // Otherwise, fall back to the Supabase Management API SQL endpoint.

  try {
    // Attempt 1: Use the Supabase Management API /sql endpoint
    // This is available for Supabase projects and accepts raw SQL.
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({ query: schemaSql }),
    });

    if (response.ok) {
      const result = await response.json();
      console.log("Migration completed successfully via exec_sql RPC.");
      console.log("Result:", JSON.stringify(result, null, 2));
      return;
    }

    // If exec_sql is not available, fall through to statement-by-statement execution.
    console.log(
      "exec_sql RPC not available (this is normal). " +
        "Falling back to statement-by-statement execution via SQL API...\n"
    );
  } catch {
    console.log("exec_sql RPC not reachable. Falling back...\n");
  }

  // Attempt 2: Use the Supabase SQL API (requires the project ref).
  // Extract project ref from the URL.
  const projectRefMatch = SUPABASE_URL.match(
    /https:\/\/([a-z0-9]+)\.supabase\./
  );
  if (projectRefMatch) {
    const projectRef = projectRefMatch[1];
    const sqlApiUrl = `https://api.supabase.com/v1/projects/${projectRef}/database/query`;

    try {
      const response = await fetch(sqlApiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        },
        body: JSON.stringify({ query: schemaSql }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log(
          "Migration completed successfully via Supabase SQL API."
        );
        console.log("Result:", JSON.stringify(result, null, 2));
        return;
      }

      console.log(
        `SQL API returned status ${response.status}. Falling back to statement-by-statement execution...\n`
      );
    } catch {
      console.log("SQL API not reachable. Falling back...\n");
    }
  }

  // Attempt 3: Split SQL into statements and execute them one by one
  // via supabase.rpc. This requires a helper function in the database.
  // If none of the above worked, instruct the user on alternatives.
  console.log("=".repeat(60));
  console.log("AUTOMATIC EXECUTION METHODS EXHAUSTED");
  console.log("=".repeat(60));
  console.log("");
  console.log(
    "The migration SQL could not be executed automatically.\n" +
      "Please run the schema manually using one of these methods:\n"
  );
  console.log("  1. Supabase Dashboard SQL Editor:");
  console.log("     - Go to your project dashboard -> SQL Editor");
  console.log("     - Paste the contents of schema.sql and click Run\n");
  console.log("  2. Supabase CLI:");
  console.log("     - npx supabase db push\n");
  console.log("  3. psql (direct connection):");
  console.log(
    "     - psql <your-database-connection-string> -f supabase/schema.sql\n"
  );
  console.log("  4. Create an exec_sql helper function in your database:");
  console.log("     CREATE OR REPLACE FUNCTION exec_sql(query TEXT)");
  console.log("     RETURNS VOID AS $$ BEGIN EXECUTE query; END; $$");
  console.log("     LANGUAGE plpgsql SECURITY DEFINER;");
  console.log("");
  console.log("     Then re-run this migration script.\n");

  process.exit(1);
}

migrate().catch((err) => {
  console.error("Migration failed with error:", err);
  process.exit(1);
});
