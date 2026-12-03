import { connection } from "next/server";

// Doesn't call GitHub: monitors load this every few minutes, and it must work when GitHub is down.
export async function GET() {
  await connection(); // Without this, Next.js runs the handler once, at build time.
  return Response.json(
    { status: "ok", release: process.env.RELEASE_SHA },
    { headers: { "Cache-Control": "no-store" } },
  );
}
