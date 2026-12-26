import { connection } from "next/server";
import { getLiveDashboardData } from "@/lib/live/cache";

export async function GET() {
  await connection();
  const payload = await getLiveDashboardData();
  return Response.json(payload, {
    headers: {
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
    },
  });
}
