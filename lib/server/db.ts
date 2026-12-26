import "server-only";
import mysql, { type Pool, type PoolConnection, type ResultSetHeader } from "mysql2/promise";

/** Without DATABASE_URL nobody can sign in, and the public pages show the text in the code. */
export const accountsOn = () => Boolean(process.env.DATABASE_URL);

const store = globalThis as unknown as { efPool?: Pool };

function pool() {
  if (!store.efPool) {
    store.efPool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      connectionLimit: 8,
      timezone: "Z",
      dateStrings: ["DATE"],
      decimalNumbers: true,
    });
    store.efPool.on("connection", (c) => c.query("SET time_zone = '+00:00'"));
  }
  return store.efPool;
}

type Value = string | number | boolean | Date | Buffer | null;

export async function rows<T>(sql: string, values: Value[] = []) {
  const [result] = await pool().execute(sql, values);
  return result as T[];
}

export async function one<T>(sql: string, values: Value[] = []) {
  return (await rows<T>(sql, values))[0] as T | undefined;
}

export async function run(sql: string, values: Value[] = []) {
  const [result] = await pool().execute(sql, values);
  return result as ResultSetHeader;
}

export async function transaction<T>(work: (c: PoolConnection) => Promise<T>) {
  const c = await pool().getConnection();
  try {
    await c.beginTransaction();
    const result = await work(c);
    await c.commit();
    return result;
  } catch (error) {
    await c.rollback();
    throw error;
  } finally {
    c.release();
  }
}
