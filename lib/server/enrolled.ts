import "server-only";
import { rows } from "./db";

export type Enrolled = {
  id: number;
  batch_id: number;
  user_id: number;
  name: string;
  email: string;
  phone: string;
  amount: number | null;
  currency: string | null;
  status: string | null;
  created_at: Date;
};

export const enrolled = (batchId?: number) =>
  rows<Enrolled>(
    `SELECT e.id, e.batch_id, e.user_id, u.name, u.email, e.phone, p.amount, p.currency, p.status, e.created_at
       FROM enrollments e JOIN users u ON u.id = e.user_id LEFT JOIN payments p ON p.id = e.payment_id
      ${batchId ? "WHERE e.batch_id = ?" : ""} ORDER BY e.id`,
    batchId ? [batchId] : [],
  );
