import { connection } from "next/server";
import { accountsOn, one } from "@/lib/server/db";

// Pictures added in the admin panel. They are kept in the database, so a new deploy does not lose them.
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  await connection();
  const { name } = await params;
  const file =
    accountsOn() && /^[a-f0-9]{24}\.(jpg|png|webp)$/.test(name)
      ? await one<{ type: string; bytes: Buffer }>("SELECT type, bytes FROM uploads WHERE name = ?", [name])
      : undefined;
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
