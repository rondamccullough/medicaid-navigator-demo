const crypto = require("crypto");

function json(statusCode, payload) {
  return {
    statusCode: statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    body: JSON.stringify(payload)
  };
}

function verifyStripeSignature(rawBody, signatureHeader, secret) {
  if (!signatureHeader || !secret) return false;
  const parts = signatureHeader.split(",").map(function(x) { return x.trim(); });
  const timestampPart = parts.find(function(x) { return x.indexOf("t=") === 0; });
  const signatures = parts.filter(function(x) { return x.indexOf("v1=") === 0; }).map(function(x) { return x.slice(3); });
  if (!timestampPart || !signatures.length) return false;
  const timestamp = Number(timestampPart.slice(2));
  if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(timestamp + "." + rawBody, "utf8").digest("hex");
  const expectedBuffer = Buffer.from(expected, "hex");
  return signatures.some(function(signature) {
    try {
      const actualBuffer = Buffer.from(signature, "hex");
      return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
    } catch (e) {
      return false;
    }
  });
}

async function callAppsScript(action, fields) {
  if (!process.env.APPS_SCRIPT_URL || !process.env.APPS_SCRIPT_SHARED_SECRET) {
    throw new Error("Apps Script backend is not configured.");
  }
  const response = await fetch(process.env.APPS_SCRIPT_URL, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({
      action: action,
      secret: process.env.APPS_SCRIPT_SHARED_SECRET
    }, fields || {}))
  });
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error("Apps Script returned an unreadable response."); }
  if (!response.ok || data.ok === false) throw new Error(data.error || "Apps Script request failed.");
  return data;
}

exports.handler = async function(event) {
  if (event.httpMethod !== "POST") return json(405, { received: false, error: "POST only." });
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return json(503, { received: false, error: "Stripe webhook secret is not configured." });

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body || "", "base64").toString("utf8")
    : (event.body || "");
  const signature = event.headers && (event.headers["stripe-signature"] || event.headers["Stripe-Signature"]);
  if (!verifyStripeSignature(rawBody, signature, secret)) {
    return json(400, { received: false, error: "Invalid Stripe signature." });
  }

  let stripeEvent;
  try { stripeEvent = JSON.parse(rawBody); } catch (e) {
    return json(400, { received: false, error: "Invalid Stripe event body." });
  }

  try {
    const type = stripeEvent.type;
    const object = stripeEvent.data && stripeEvent.data.object ? stripeEvent.data.object : {};
    if ((type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") &&
        object.mode === "subscription" && object.subscription &&
        (object.payment_status === "paid" || object.payment_status === "no_payment_required")) {
      await callAppsScript("payment_confirmed", {
        organizationId: object.metadata && object.metadata.organization_id,
        clinicCount: object.metadata && object.metadata.clinic_count,
        stripeCustomerId: object.customer,
        stripeSubscriptionId: object.subscription,
        checkoutSessionId: object.id,
        eventId: stripeEvent.id
      });
    } else if (type === "customer.subscription.updated" || type === "customer.subscription.deleted") {
      await callAppsScript("subscription_updated", {
        organizationId: object.metadata && object.metadata.organization_id,
        stripeSubscriptionId: object.id,
        subscriptionStatus: object.status || (type === "customer.subscription.deleted" ? "canceled" : "unknown"),
        eventId: stripeEvent.id
      });
    }
    return json(200, { received: true });
  } catch (err) {
    return json(500, { received: false, error: err && err.message ? err.message : "Webhook processing failed." });
  }
};
