/**
 * Preserve the legacy disabled clinic-event endpoint during the Cloudflare Pages migration.
 * Clinic analytics remains disabled; this endpoint does not collect or store data.
 */
export async function onRequest() {
  return new Response(JSON.stringify({
    ok: false,
    message: "Clinic reporting is not enabled in this preview."
  }), {
    status: 410,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
