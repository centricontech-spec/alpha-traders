// Creates the database tables. Run once, and again after an update: npm run db:setup
import mysql from "mysql2/promise";
import { schema } from "../../lib/server/schema.mjs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL in .env.local first, like mysql://user:password@localhost:3306/elite_forex");
  process.exit(1);
}

// Make the database itself when the account is allowed to. On shared hosting it already exists.
const parsed = new URL(url);
const name = decodeURIComponent(parsed.pathname.slice(1));
if (/^\w+$/.test(name)) {
  const server = new URL(url);
  server.pathname = "/";
  try {
    const root = await mysql.createConnection(server.href);
    await root.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4`);
    await root.end();
  } catch {}
}

const db = await mysql.createConnection({ uri: url, multipleStatements: true });
await db.query(schema);
await db.end();
console.log("The database is ready. Next: npm run db:owner");
