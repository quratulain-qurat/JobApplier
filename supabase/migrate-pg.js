const dns = require('dns');
// Force Node.js to prefer IPv6 since Supabase DB only has AAAA record
dns.setDefaultResultOrder('verbatim');

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
const net = require('net');

const schemaPath = path.resolve(__dirname, 'schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

const DB_HOST = 'db.tawzmwqyddquixucjmey.supabase.co';
const DB_PASSWORD = 'sKuQm9Y7PS+uipy';

function splitStatements(sql) {
  const stmts = [];
  let current = '';
  let inDollarBlock = false;
  for (const line of sql.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('--') && !inDollarBlock) continue;
    if (trimmed.includes('$$')) {
      const count = (trimmed.match(/\$\$/g) || []).length;
      if (count % 2 === 1) inDollarBlock = !inDollarBlock;
    }
    current += line + '\n';
    if (!inDollarBlock && trimmed.endsWith(';')) {
      const stmt = current.trim();
      if (stmt && stmt !== ';') stmts.push(stmt);
      current = '';
    }
  }
  if (current.trim()) stmts.push(current.trim());
  return stmts;
}

async function main() {
  // First resolve the IPv6 address manually
  console.log(`Resolving ${DB_HOST}...`);

  let resolvedHost = DB_HOST;
  try {
    const addresses = await dns.promises.resolve6(DB_HOST);
    if (addresses.length > 0) {
      resolvedHost = addresses[0];
      console.log(`Resolved to IPv6: ${resolvedHost}`);
    }
  } catch (err) {
    console.log(`IPv6 resolve failed: ${err.message}, trying hostname directly...`);
  }

  console.log('Connecting to Supabase Postgres...');

  const client = new Client({
    host: resolvedHost,
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 30000,
  });

  try {
    await client.connect();
    console.log('Connected!\n');
  } catch (err) {
    console.error('Connection failed:', err.message);
    process.exit(1);
  }

  // Try full schema in one go first
  console.log('Applying full schema...');
  try {
    await client.query(schemaSql);
    console.log('\nSchema applied successfully!');
    await client.end();
    return;
  } catch (err) {
    console.log(`Full schema failed: ${err.message.substring(0, 100)}`);
    console.log('Falling back to statement-by-statement...\n');
  }

  const stmts = splitStatements(schemaSql);
  let ok = 0, skip = 0, fail = 0;

  for (let i = 0; i < stmts.length; i++) {
    const stmt = stmts[i];
    const preview = stmt.substring(0, 70).replace(/\n/g, ' ');
    try {
      await client.query(stmt);
      console.log(`  OK   [${i+1}/${stmts.length}] ${preview}`);
      ok++;
    } catch (e) {
      if (e.message.includes('already exists') || e.message.includes('duplicate')) {
        console.log(`  SKIP [${i+1}/${stmts.length}] (already exists)`);
        skip++;
      } else {
        console.log(`  FAIL [${i+1}/${stmts.length}] ${preview}`);
        console.log(`       => ${e.message}`);
        fail++;
      }
    }
  }

  console.log(`\nDone. OK: ${ok}, Skipped: ${skip}, Failed: ${fail}`);
  await client.end();
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
