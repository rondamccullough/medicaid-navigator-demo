const crypto = require("crypto");

function parseStripeSignature(header) {
  const result = { timestamp: "", signatures: [] };
  String(header || "").split(",").forEach((part) => {
    const pieces = part.split("=");
    if (pieces.length !== 2) return;
    if (pieces[0] === "t") result.timestamp = pieces[1];
    if (pieces[0] === "v1") result.signatures.push(pieces[1]);
  });
  return result;
}

function verifyStripeSignature(rawBody, header, secret) {
  const parsed = parseStripeSignature(header);
  if (!parsed.timestamp || !parsed.signatures.length || !secret) return false;
  const timestamp = Number(parsed.timestamp);
  if (!Number.isFinite(timestamp)) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(parsed.timestamp + "." + rawBody, "utf8")
    .digest("hex");

  const expectedBuffer = Buffer.from(expected, "hex");
  return parsed.signatures.some((signature) => {
    try {
      const candidate = Buffer.from(signature, "hex");
      return candidate.length === expectedBuffer.length &&
        crypto.timingSafeEqual(candidate, expectedBuffer);
    } catch (_) {
      return false;
    }
  });
}

async function getSubscriptionDetails(subscriptionId, secretKey) {
  const url = "https://api.stripe.com/v1/subscriptions/" +
    encodeURIComponent(subscriptionId) + "?expand%5B%5D=items.data.price";
  const response = await fetch(url, {
    method: "GET",
    headers: { Authorization: "Bearer " + secretKey }
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error("Stripe subscription lookup failed (" + response.status + "): " + text.slice(0, 400));
  }
  return JSON.parse(text);
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: { Allow: "POST" }, body: "Method not allowed" };
  }

  const stripeSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeApiKey = process.env.STRIPE_SECRET_KEY;
  const appsScriptUrl = process.env.APPS_SCRIPT_WEBHOOK_URL;
  const sharedSecret = process.env.APPS_SCRIPT_SHARED_SECRET;

  if (!stripeSecret || !appsScriptUrl || !sharedSecret) {
    return { statusCode: 500, body: "FQHC automation environment is not configured." };
  }

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body || "", "base64").toString("utf8")
    : (event.body || "");
  const signatureHeader = event.headers && (event.headers["stripe-signature"] || event.headers["Stripe-Signature"]);

  if (!verifyStripeSignature(rawBody, signatureHeader, stripeSecret)) {
    return { statusCode: 400, body: "Invalid Stripe signature." };
  }

  let stripeEvent;
  try {
    stripeEvent = JSON.parse(rawBody);
  } catch (_) {
    return { statusCode: 400, body: "Invalid JSON payload." };
  }

  const supported = new Set([
    "checkout.session.completed",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "invoice.payment_failed"
  ]);

  if (!supported.has(stripeEvent.type)) {
    return { statusCode: 200, body: "Event ignored." };
  }

  if (stripeEvent.type === "checkout.session.completed") {
    const session = stripeEvent.data && stripeEvent.data.object;
    const subscriptionId = session && session.subscription;
    if (subscriptionId) {
      if (!stripeApiKey) {
        return { statusCode: 500, body: "STRIPE_SECRET_KEY is required to verify subscription details." };
      }
      try {
        stripeEvent.subscription_details = await getSubscriptionDetails(subscriptionId, stripeApiKey);
      } catch (error) {
        return { statusCode: 502, body: error.message };
      }
    }
  }

  try {
    const response = await fetch(appsScriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "stripe",
        secret: sharedSecret,
        event: stripeEvent
      })
    });
    const responseText = await response.text();
    if (!response.ok) {
      return { statusCode: 502, body: "Automation endpoint failed: " + responseText.slice(0, 300) };
    }
    let result = {};
    try { result = JSON.parse(responseText); } catch (_) {}
    if (result.ok === false) {
      return { statusCode: 502, body: "Automation endpoint rejected event: " + (result.error || "unknown error") };
    }
    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ received: true }) };
  } catch (error) {
    return { statusCode: 502, body: "Could not reach automation endpoint: " + error.message };
  }
};
