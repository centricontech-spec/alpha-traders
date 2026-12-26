import type { Connection } from "mysql2/promise";
export function saveOwner(db: Connection, owner: { email: string; name: string; password: string }): Promise<void>;
