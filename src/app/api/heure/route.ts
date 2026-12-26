/** The club's clock, for everyone to count down together (modules/village/ui/clock.ts). */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ t: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
