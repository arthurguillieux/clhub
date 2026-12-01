/** The version the server runs (fixed at build time, see next.config.ts), for UpdateBanner. Public: it says nothing private. */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ v: process.env.CLHUB_BUILD ?? "" }, { headers: { "Cache-Control": "no-store" } });
}
