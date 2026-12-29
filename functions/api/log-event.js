/**
 * Preserve the intentionally disabled clinic-reporting endpoint on Cloudflare Pages.
 * No visitor or patient data is collected, transmitted, or stored.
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
