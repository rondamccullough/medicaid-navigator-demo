const crypto = require("crypto");

const APP_ORIGIN = (process.env.APP_ORIGIN || "https://app.radiantmotivenavigator.com").replace(/\/+$/, "");

function json(statusCode, payload, origin) {
  const allowed = isAllowedOrigin(origin) ? origin : APP_ORIGIN;
  return {
    statusCode: statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": allowed,
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin"
    },
    body: JSON.stringify(payload)
  };
}

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (origin === APP_ORIGIN) return true;
  return /^https:\/\/[a-z0-9-]+--[a-z0-9-]+\.netlify\.app$/i.test(origin);
}

function safeEqual(a, b) {
  if (!a || !b) return false;
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

function clean(value, max) {
  return String(value === undefined || value === null ? "" : value).replace(/[<>]/g, "").trim().slice(0, max || 500);
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ""));
}

async function callAppsScript(action, fields) {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SHARED_SECRET;
  if (!url || !secret) throw new Error("The free Google Apps Script backend has not been connected yet.");
  const response = await fetch(url, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ action: action, secret: secret }, fields || {}))
  });
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch (e) {
    throw new Error("The Google Apps Script backend returned an unreadable response. Confirm its Web App deployment URL.");
  }
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || "The Google Apps Script request failed.");
  }
  return data;
}

async function createStripeCheckout(body) {
  const organizationId = clean(body.organizationId, 80);
  const clinicIds = Array.isArray(body.clinicIds) ? body.clinicIds.map(function(id) { return clean(id, 80); }).filter(Boolean) : [];
  if (!organizationId || clinicIds.length < 1 || clinicIds.length > 500) throw new Error("Organization and at least one selected clinic are required.");
  const prepared = await callAppsScript("prepare_checkout", { organizationId: organizationId, clinicIds: clinicIds });
  return createStripeCheckoutFromPrepared(prepared, "");
}

async function createStripeCheckoutFromPrepared(prepared, customerToken) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_PRICE_ID) throw new Error("Stripe is not configured yet. Add STRIPE_SECRET_KEY and STRIPE_PRICE_ID in Netlify environment variables.");
  const organizationId = clean(prepared.organizationId, 80);
  const clinicIds = Array.isArray(prepared.clinicIds) ? prepared.clinicIds : [];
  const clinicCount = Number(prepared.clinicCount || clinicIds.length);
  if (!organizationId || clinicCount < 1 || clinicCount > 500) throw new Error("The selected clinic list is invalid.");
  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("line_items[0][price]", process.env.STRIPE_PRICE_ID);
  params.set("line_items[0][quantity]", String(clinicCount));
  const cancelUrl = customerToken ? APP_ORIGIN + "/fqhconboarding/continue/?token=" + encodeURIComponent(customerToken) : APP_ORIGIN + "/fqhconboarding/admin/";
  params.set("success_url", APP_ORIGIN + "/fqhconboarding/success/?session_id={CHECKOUT_SESSION_ID}");
  params.set("cancel_url", cancelUrl);
  params.set("client_reference_id", organizationId);
  params.set("customer_email", clean(prepared.contactEmail, 180));
  params.set("metadata[organization_id]", organizationId);
  params.set("metadata[clinic_count]", String(clinicCount));
  params.set("subscription_data[metadata][organization_id]", organizationId);
  params.set("subscription_data[metadata][clinic_count]", String(clinicCount));
  params.set("subscription_data[metadata][product]", "Radiant Motive Navigator FQHC");
  const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST", headers: { "Authorization": "Bearer " + process.env.STRIPE_SECRET_KEY, "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString()
  });
  const stripeText = await stripeResponse.text();
  let session;
  try { session = JSON.parse(stripeText); } catch (e) { throw new Error("Stripe returned an unreadable response."); }
  if (!stripeResponse.ok) throw new Error(session.error && session.error.message ? session.error.message : "Stripe could not create the checkout session.");
  await callAppsScript("record_checkout", { organizationId: organizationId, clinicIds: clinicIds, checkoutSessionId: session.id, checkoutUrl: session.url, monthlyTotal: prepared.monthlyTotal });
  return { ok: true, checkoutUrl: session.url, clinicCount: clinicCount, monthlyTotal: prepared.monthlyTotal };
}

exports.handler = async function(event) {
  const origin = event.headers && (event.headers.origin || event.headers.Origin);
  if (event.httpMethod === "OPTIONS") return json(204, {}, origin);
  if (event.httpMethod !== "POST") return json(405, { ok: false, error: "POST only." }, origin);
  if (!isAllowedOrigin(origin)) return json(403, { ok: false, error: "Origin not allowed." }, origin);

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch (e) {
    return json(400, { ok: false, error: "Invalid request body." }, origin);
  }
  if (event.body && event.body.length > 12000) return json(413, { ok: false, error: "Request is too large." }, origin);

  const action = clean(body.action, 40);
  const adminActions = ["list_records", "start_evaluation", "create_checkout"];
  if (adminActions.indexOf(action) >= 0 && !process.env.ADMIN_TOKEN) {
    return json(503, { ok: false, error: "Set ADMIN_TOKEN in Netlify environment variables before using the admin dashboard." }, origin);
  }
  if (adminActions.indexOf(action) >= 0 && !safeEqual(body.adminToken, process.env.ADMIN_TOKEN)) {
    return json(401, { ok: false, error: "Admin access key is incorrect." }, origin);
  }

  try {
    let result;
    if (action === "create_inquiry") {
      if (clean(body.companyFax, 200)) return json(200, { ok: true, message: "Thank you. Your request has been received." }, origin);
      const organizationName = clean(body.organizationName, 180);
      const contactName = clean(body.contactName, 120);
      const contactEmail = clean(body.contactEmail, 180).toLowerCase();
      const clinicCount = parseInt(body.clinicCount, 10);
      if (!organizationName || !contactName || !validEmail(contactEmail) || !clinicCount || clinicCount < 1 || clinicCount > 500) {
        return json(400, { ok: false, error: "Please provide the organization, contact name, valid work email, and clinic count." }, origin);
      }
      result = await callAppsScript("create_inquiry", {
        organizationName: organizationName,
        website: clean(body.website, 250),
        headquarters: clean(body.headquarters, 250),
        state: clean(body.state, 80),
        contactName: contactName,
        contactTitle: clean(body.contactTitle, 120),
        contactEmail: contactEmail,
        contactPhone: clean(body.contactPhone, 50),
        clinicCount: clinicCount,
        clinicLocations: clean(body.clinicLocations, 5000),
        appOrigin: APP_ORIGIN
      });
    } else if (action === "get_loi") {
      result = await callAppsScript("get_loi", { organizationId: clean(body.organizationId, 80) });
    } else if (action === "sign_loi") {
      if (body.authorized !== true || body.consent !== true) {
        return json(400, { ok: false, error: "Please confirm authority and electronic-signature consent." }, origin);
      }
      if (!clean(body.signatureName, 120) || !clean(body.signatureTitle, 120) || !validEmail(body.signatureEmail)) {
        return json(400, { ok: false, error: "Signer name, title, and valid email are required." }, origin);
      }
      result = await callAppsScript("sign_loi", {
        organizationId: clean(body.organizationId, 80),
        signatureName: clean(body.signatureName, 120),
        signatureTitle: clean(body.signatureTitle, 120),
        signatureEmail: clean(body.signatureEmail, 180).toLowerCase(),
        authorized: true,
        consent: true
      });
    } else if (action === "list_records") {
      result = await callAppsScript("list_records", {});
    } else if (action === "start_evaluation") {
      result = await callAppsScript("start_evaluation", { organizationId: clean(body.organizationId, 80) });
    } else if (action === "create_checkout") {
      result = await createStripeCheckout(body);
    } else if (action === "get_customer_portal") {
      result = await callAppsScript("get_customer_portal", { token: clean(body.token, 200) });
    } else if (action === "customer_checkout") {
      const prepared = await callAppsScript("prepare_customer_checkout", { token: clean(body.token, 200), clinicIds: body.clinicIds });
      result = await createStripeCheckoutFromPrepared(prepared, body.token);
    } else {
      return json(400, { ok: false, error: "Unknown action." }, origin);
    }
    return json(200, result, origin);
  } catch (err) {
    return json(400, { ok: false, error: err && err.message ? err.message : "Request failed." }, origin);
  }
};
