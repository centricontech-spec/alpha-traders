import "server-only";
import { one } from "./db";

export type Batch = { id: number; name: string; opens: string };

/** The batch people can book: the next one to open, or else the latest one that has. */
export const nextBatch = () =>
  one<Batch>("SELECT id, name, opens FROM batches ORDER BY opens < UTC_DATE(), ABS(DATEDIFF(opens, UTC_DATE())), id LIMIT 1");

/** The latest batch this member paid for. */
export const myBatch = (userId: number) =>
  one<Batch>(
    "SELECT b.id, b.name, b.opens FROM enrollments e JOIN batches b ON b.id = e.batch_id WHERE e.user_id = ? ORDER BY b.opens DESC, b.id DESC LIMIT 1",
    [userId],
  );
