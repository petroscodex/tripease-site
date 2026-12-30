/**
 * Tripveller updates newsletter subscribe proxy with Cloudflare Turnstile.
 *
 * POST /subscribe
 *   body: application/json { "email": "...", "token": "<cf-turnstile-response>" }
 *     or: application/x-www-form-urlencoded email=...&cf-turnstile-response=...
 *
 * The Worker verifies the Turnstile token with Cloudflare (server-side) and only then
 * forwards the email to the Kit form "Tripveller weekly newsletter" (form id 10308095),
 * so Kit's double opt-in still applies.
 *
 * Bindings (set with `wrangler secret put` or in the dashboard; never commit secrets):
 *   TURNSTILE_SECRET_KEY  Turnstile widget secret key
 *   KIT_FORM_ID           optional, defaults to 10308095
 *   ALLOWED_ORIGINS       optional comma-separated list, defaults to https://tripveller.com,https://www.tripveller.com
 */

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const DEFAULT_KIT_FORM_ID = "10308095";
const DEFAULT_ORIGINS = "https://tripveller.com,https://www.tripveller.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function allowedOrigins(env) {
  return (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(",").map((s) => s.trim()).filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const headers = { "Vary": "Origin" };
  if (allowedOrigins(env).includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

function json(body, status, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

async function readBody(request) {
  const type = request.headers.get("Content-Type") || "";
  if (type.includes("application/json")) {
    const data = await request.json();
    return { email: String(data.email || "").trim(), token: String(data.token || "") };
  }
  const form = await request.formData();
  return {
    email: String(form.get("email") || form.get("email_address") || "").trim(),
    token: String(form.get("cf-turnstile-response") || form.get("token") || ""),
  };
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname !== "/subscribe") return json({ ok: false, error: "not_found" }, 404, cors);
    if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405, cors);

    const origin = request.headers.get("Origin");
    if (origin && !allowedOrigins(env).includes(origin)) return json({ ok: false, error: "origin_not_allowed" }, 403, cors);
    if (!env.TURNSTILE_SECRET_KEY) return json({ ok: false, error: "not_configured" }, 503, cors);

    let body;
    try {
      body = await readBody(request);
    } catch {
      return json({ ok: false, error: "bad_request" }, 400, cors);
    }
    if (!body.email || body.email.length > 254 || !EMAIL_RE.test(body.email)) {
      return json({ ok: false, error: "invalid_email" }, 400, cors);
    }
    if (!body.token || body.token.length > 2048) return json({ ok: false, error: "turnstile_required" }, 400, cors);

    const verify = new FormData();
    verify.append("secret", env.TURNSTILE_SECRET_KEY);
    verify.append("response", body.token);
    const ip = request.headers.get("CF-Connecting-IP");
    if (ip) verify.append("remoteip", ip);

    let outcome;
    try {
      const res = await fetch(SITEVERIFY, { method: "POST", body: verify });
      outcome = await res.json();
    } catch {
      return json({ ok: false, error: "turnstile_unavailable" }, 502, cors);
    }
    if (!outcome || outcome.success !== true) {
      return json({ ok: false, error: "turnstile_failed" }, 403, cors);
    }

    const formId = env.KIT_FORM_ID || DEFAULT_KIT_FORM_ID;
    const kit = new URLSearchParams({ email_address: body.email });
    let kitRes;
    try {
      kitRes = await fetch(`https://app.kit.com/forms/${encodeURIComponent(formId)}/subscriptions`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" },
        body: kit.toString(),
      });
    } catch {
      return json({ ok: false, error: "kit_unavailable" }, 502, cors);
    }
    if (!kitRes.ok) return json({ ok: false, error: "kit_rejected" }, 502, cors);
    return json({ ok: true }, 200, cors);
  },
};
