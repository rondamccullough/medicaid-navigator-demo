const DEFAULT_APP_ORIGIN = "https://app.radiantmotivenavigator.com";

function appOrigin(env) {
  return String(env.APP_ORIGIN || DEFAULT_APP_ORIGIN).replace(/\/+$/, "");
}

function isAllowedOrigin(origin, env) {
  if (!origin) return true;
  if (origin === appOrigin(env)) return true;
  const allowed = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return allowed.includes(origin);
}

function json(status, payload, origin, env) {
  const allowedOrigin = isAllowedOrigin(origin, env) ? (origin || appOrigin(env)) : appOrigin(env);
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin"
    }
  });
}

function safeEqual(a, b) {
  if (!a || !b) return false;
  const aa = new TextEncoder().encode(String(a));
  const bb = new TextEncoder().encode(String(b));
  if (aa.length !== bb.length) return false;
  let difference = 0;
  for (let i = 0; i < aa.length; i += 1) difference |= aa[i] ^ bb[i];
  return difference === 0;
}

function clean(value, max = 500) {
  return String(value === undefined || value === null ? "" : value)
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, max);
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
}

async function callAppsScript(action, fields, env) {
  const url = env.APPS_SCRIPT_URL;
  const secret = env.APPS_SCRIPT_SHARED_SECRET;
  if (!url || !secret) {
    throw new Error("The Google Apps Script backend has not been connected in Cloudflare yet.");
  }
  const response = await fetch(url, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, secret, ...(fields || {}) })
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("The Google Apps Script backend returned an unreadable response. Confirm its Web App deployment URL.");
  }
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || "The Google Apps Script request failed.");
  }
  return data;
}

async function createStripeCheckoutFromPrepared(prepared, customerToken, env) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_PRICE_ID) {
    throw new Error("Stripe is not configured in Cloudflare yet. Add STRIPE_SECRET_KEY and STRIPE_PRICE_ID as encrypted secrets.");
  }
  const organizationId = clean(prepared.organizationId, 80);
  const clinicIds = Array.isArray(prepared.clinicIds) ? prepared.clinicIds : [];
  const clinicCount = Number(prepared.clinicCount || clinicIds.length);
  if (!organizationId || clinicCount < 1 || clinicCount > 500) {
    throw new Error("The selected clinic list is invalid.");
  }

  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("line_items[0][price]", env.STRIPE_PRICE_ID);
  params.set("line_items[0][quantity]", String(clinicCount));
  const origin = appOrigin(env);
  const cancelUrl = customerToken
    ? origin + "/fqhconboarding/continue/?token=" + encodeURIComponent(customerToken)
    : origin + "/fqhconboarding/admin/";
  params.set("success_url", origin + "/fqhconboarding/success/?session_id={CHECKOUT_SESSION_ID}");
  params.set("cancel_url", cancelUrl);
  params.set("client_reference_id", organizationId);
  params.set("customer_email", clean(prepared.contactEmail, 180));
  params.set("metadata[organization_id]", organizationId);
  params.set("metadata[clinic_count]", String(clinicCount));
  params.set("subscription_data[metadata][organization_id]", organizationId);
  params.set("subscription_data[metadata][clinic_count]", String(clinicCount));
  params.set("subscription_data[metadata][product]", "Radiant Motive Navigator FQHC");

  const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.STRIPE_SECRET_KEY,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: params.toString()
  });
  const stripeText = await stripeResponse.text();
  let session;
  try {
    session = JSON.parse(stripeText);
  } catch {
    throw new Error("Stripe returned an unreadable response.");
  }
  if (!stripeResponse.ok) {
    throw new Error(session.error?.message || "Stripe could not create the checkout session.");
  }
  await callAppsScript("record_checkout", {
    organizationId,
    clinicIds,
    checkoutSessionId: session.id,
    checkoutUrl: session.url,
    monthlyTotal: prepared.monthlyTotal
  }, env);
  return { ok: true, checkoutUrl: session.url, clinicCount, monthlyTotal: prepared.monthlyTotal };
}

async function createStripeCheckout(body, env) {
  const organizationId = clean(body.organizationId, 80);
  const clinicIds = Array.isArray(body.clinicIds)
    ? body.clinicIds.map((id) => clean(id, 80)).filter(Boolean)
    : [];
  if (!organizationId || clinicIds.length < 1 || clinicIds.length > 500) {
    throw new Error("Organization and at least one selected clinic are required.");
  }
  const prepared = await callAppsScript("prepare_checkout", { organizationId, clinicIds }, env);
  return createStripeCheckoutFromPrepared(prepared, "", env);
}

export async function onRequest({ request, env }) {
  const origin = request.headers.get("Origin");
  if (request.method === "OPTIONS") return json(204, {}, origin, env);
  if (request.method !== "POST") return json(405, { ok: false, error: "POST only." }, origin, env);
  if (!isAllowedOrigin(origin, env)) return json(403, { ok: false, error: "Origin not allowed." }, origin, env);

  const rawBody = await request.text();
  if (rawBody.length > 12000) return json(413, { ok: false, error: "Request is too large." }, origin, env);
  let body;
  try {
    body = JSON.parse(rawBody || "{}");
  } catch {
    return json(400, { ok: false, error: "Invalid request body." }, origin, env);
  }

  const action = clean(body.action, 40);
  const adminActions = ["list_records", "start_evaluation", "create_checkout"];
  if (adminActions.includes(action) && !env.ADMIN_TOKEN) {
    return json(503, { ok: false, error: "Admin access is not configured in Cloudflare yet." }, origin, env);
  }
  if (adminActions.includes(action) && !safeEqual(body.adminToken, env.ADMIN_TOKEN)) {
    return json(401, { ok: false, error: "Admin access key is incorrect." }, origin, env);
  }

  try {
    let result;
    if (action === "create_inquiry") {
      if (clean(body.companyFax, 200)) {
        return json(200, { ok: true, message: "Thank you. Your request has been received." }, origin, env);
      }
      const organizationName = clean(body.organizationName, 180);
      const contactName = clean(body.contactName, 120);
      const contactEmail = clean(body.contactEmail, 180).toLowerCase();
      const clinicCount = parseInt(body.clinicCount, 10);
      if (!organizationName || !contactName || !validEmail(contactEmail) || !clinicCount || clinicCount < 1 || clinicCount > 500) {
        return json(400, { ok: false, error: "Please provide the organization, contact name, valid work email, and clinic count." }, origin, env);
      }
      result = await callAppsScript("create_inquiry", {
        organizationName,
        website: clean(body.website, 250),
        headquarters: clean(body.headquarters, 250),
        state: clean(body.state, 80),
        contactName,
        contactTitle: clean(body.contactTitle, 120),
        contactEmail,
        contactPhone: clean(body.contactPhone, 50),
        clinicCount,
        clinicLocations: clean(body.clinicLocations, 5000),
        appOrigin: appOrigin(env)
      }, env);
    } else if (action === "get_loi") {
      result = await callAppsScript("get_loi", { organizationId: clean(body.organizationId, 80) }, env);
    } else if (action === "sign_loi") {
      if (body.authorized !== true || body.consent !== true) {
        return json(400, { ok: false, error: "Please confirm authority and electronic-signature consent." }, origin, env);
      }
      if (!clean(body.signatureName, 120) || !clean(body.signatureTitle, 120) || !validEmail(body.signatureEmail)) {
        return json(400, { ok: false, error: "Signer name, title, and valid email are required." }, origin, env);
      }
      result = await callAppsScript("sign_loi", {
        organizationId: clean(body.organizationId, 80),
        signatureName: clean(body.signatureName, 120),
        signatureTitle: clean(body.signatureTitle, 120),
        signatureEmail: clean(body.signatureEmail, 180).toLowerCase(),
        authorized: true,
        consent: true
      }, env);
    } else if (action === "list_records") {
      result = await callAppsScript("list_records", {}, env);
    } else if (action === "start_evaluation") {
      result = await callAppsScript("start_evaluation", { organizationId: clean(body.organizationId, 80) }, env);
    } else if (action === "create_checkout") {
      result = await createStripeCheckout(body, env);
    } else if (action === "get_customer_portal") {
      result = await callAppsScript("get_customer_portal", { token: clean(body.token, 200) }, env);
    } else if (action === "customer_checkout") {
      const prepared = await callAppsScript("prepare_customer_checkout", {
        token: clean(body.token, 200),
        clinicIds: body.clinicIds
      }, env);
      result = await createStripeCheckoutFromPrepared(prepared, body.token, env);
    } else {
      return json(400, { ok: false, error: "Unknown action." }, origin, env);
    }
    return json(200, result, origin, env);
  } catch (error) {
    return json(400, { ok: false, error: error?.message || "Request failed." }, origin, env);
  }
}
