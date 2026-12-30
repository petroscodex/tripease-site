# Updates newsletter subscribe proxy (Cloudflare Turnstile)

Protects the weekly newsletter sign-up on https://tripveller.com/updates/ with Cloudflare Turnstile.
The browser sends the email address and the Turnstile token here; the Worker checks the token with
Cloudflare and only then forwards the address to the Kit form (id 10308095). Kit's double opt-in is unchanged.
Push-notification sign-up does not use this Worker.

## Page configuration (updates/index.html)

The form has:

```html
<div class="nsb-turnstile" id="nsb-turnstile"
     data-sitekey="TURNSTILE_SITE_KEY"
     data-endpoint="UPDATES_SUBSCRIBE_ENDPOINT"></div>
```

* `data-sitekey`: the **public** Turnstile site key. While it is the placeholder `TURNSTILE_SITE_KEY`,
  the page shows a small "verification loads here" placeholder and the newsletter keeps posting straight
  to Kit, exactly as before, so nothing breaks before deployment.
* `data-endpoint`: the deployed Worker URL plus `/subscribe`, for example
  `https://tripveller-updates-subscribe.<account>.workers.dev/subscribe`.

Once both are real values, the page loads the Turnstile script, requires a token for newsletter sign-ups,
and posts to the Worker instead of Kit.

## Deployment steps

1. Cloudflare dashboard → Turnstile → Add widget. Hostnames: `tripveller.com`, `www.tripveller.com`.
   Widget mode: Managed. Copy the **site key** (public) and the **secret key**.
2. From this folder: `npx wrangler deploy`
3. `npx wrangler secret put TURNSTILE_SECRET_KEY` and paste the secret key.
4. Optional: `KIT_FORM_ID` (default `10308095`), `ALLOWED_ORIGINS`
   (default `https://tripveller.com,https://www.tripveller.com`).
5. Put the site key in `data-sitekey` and the Worker URL + `/subscribe` in `data-endpoint` in
   `updates/index.html`, then publish the site.
6. Test: subscribe with a real address; Kit should send the confirmation email. A request without a
   valid token gets HTTP 403 `turnstile_failed`.

## Environment summary

| Name | Where | Secret? |
| --- | --- | --- |
| Turnstile site key | `data-sitekey` in `updates/index.html` | No (public) |
| `TURNSTILE_SECRET_KEY` | Worker secret | Yes |
| `KIT_FORM_ID` | Worker var, optional (default 10308095) | No |
| `ALLOWED_ORIGINS` | Worker var, optional | No |

The Kit form endpoint needs no Kit API key.
