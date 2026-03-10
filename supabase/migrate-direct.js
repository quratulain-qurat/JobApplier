/**
 * Direct schema migration via Supabase pgmeta SQL endpoint
 */
const fs = require('fs');
const path = require('path');

try {
  require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
} catch {}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const schemaPath = path.resolve(__dirname, 'schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

// Split SQL into individual statements, handling $$ blocks
function splitStatements(sql) {
  const stmts = [];
  let current = '';
  let inDollarBlock = false;

  const lines = sql.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    // Skip pure comments and empty lines
    if (trimmed.startsWith('--') && !inDollarBlock) {
      continue;
    }

    if (trimmed.includes('$$')) {
      const count = (trimmed.match(/\$\$/g) || []).length;
      if (count % 2 === 1) {
        inDollarBlock = !inDollarBlock;
      }
    }

    current += line + '\n';

    if (!inDollarBlock && trimmed.endsWith(';')) {
      const stmt = current.trim();
      if (stmt && stmt !== ';') {
        stmts.push(stmt);
      }
      current = '';
    }
  }

  if (current.trim()) {
    stmts.push(current.trim());
  }

  return stmts;
}

async function runSQL(sql) {
  // Use the pg_meta SQL endpoint (available in all Supabase projects)
  const resp = await fetch(`${SUPABASE_URL}/pg`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_KEY,
      'Authorization': `Bearer ${SERVICE_KEY}`,
      'X-Supabase-Api-Key': SERVICE_KEY,
    },
    body: JSON.stringify({ query: sql }),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`HTTP ${resp.status}: ${text}`);
  }

  return resp.json();
}

async function main() {
  console.log('Applying schema to:', SUPABASE_URL);
  console.log('');

  const statements = splitStatements(schemaSql);
  console.log(`Found ${statements.length} SQL statements to execute.`);
  console.log('');

  let success = 0;
  let failed = 0;
  let skipped = 0;

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    const preview = stmt.substring(0, 80).replace(/\n/g, ' ');
    process.stdout.write(`[${i + 1}/${statements.length}] ${preview}... `);

    try {
      await runSQL(stmt);
      console.log('OK');
      success++;
    } catch (err) {
      const msg = err.message || '';
      if (msg.includes('already exists') || msg.includes('duplicate')) {
        console.log('SKIPPED (already exists)');
        skipped++;
      } else {
        console.log(`FAILED: ${msg}`);
        failed++;
      }
    }
  }

  console.log('');
  console.log(`Done. Success: ${success}, Skipped: ${skipped}, Failed: ${failed}`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
