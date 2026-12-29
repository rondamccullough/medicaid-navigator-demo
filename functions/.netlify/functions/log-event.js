/**
 * Compatibility route for the legacy endpoint path. Clinic reporting remains disabled.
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
