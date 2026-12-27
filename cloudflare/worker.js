/**
 * Radiant Motive public Medicaid site — Cloudflare Worker entry point.
 * Clinic analytics remains disabled exactly as in the existing Netlify function.
 * No visitor information is collected or persisted by this endpoint.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path === "/.netlify/functions/log-event" || path === "/api/log-event") {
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
    return env.ASSETS.fetch(request);
  }
};
