# Website analytics (Umami Cloud and Cairn)

tripveller.com runs **two** analytics tools side by side: [Umami](https://umami.is) (Cloud) and Cairn, the small first-party Petros Codex collector on Cloudflare. Both count visits and show which links and campaigns (UTM tags) brought them. Umami describes its tool as cookieless and not used for cross-site advertising. That is not a finding that no personal data is processed: a visit can still involve technical data such as an IP address or browser type. Privacy policy section 5.4a names Umami Cloud and Cairn and points to Umami’s and Cloudflare’s privacy policies.

The earlier third-party analytics script (a comment plus two `<script>` elements) was removed from every page for the Tripveller 1.0 launch. Do not add it back.

## The tags

### Umami (Cloud)

```html
<script defer src="https://cloud.umami.is/script.js" data-website-id="6e3b5dc3-0353-4ecc-9f30-58a6b7cd4384"></script>
```

This is the Umami Cloud script from Peter's Umami account, with website id `6e3b5dc3-0353-4ecc-9f30-58a6b7cd4384`. It sits at the end of `<head>` on **every** HTML page (the English pages and every generated `/<lang>/` page). On the generated language pages `defer` is written as `defer=""`, which is the same thing.

* **English pages** carry the tag in their own source files. This includes `privacy.html`, `terms.html`, `press.html` and `404.html`, which do not load `/site.js`, so the tag is inline in their head and not injected by JavaScript.
* **Translated pages** get the tag from `python3 tools/i18n/build.py build`, which copies the English head. After changing an English page, run the build and commit the result.
* **New pages** need the same tag in their `<head>`. Check with `git ls-files '*.html' | xargs grep -L 6e3b5dc3-0353-4ecc-9f30-58a6b7cd4384` (it should print nothing).
* The `impact-site-verification` meta tag and any other verification tags are separate and untouched.

Umami records UTM parameters (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`) automatically from the landing URL; see the UTM insight in the Umami dashboard ([docs](https://umami.is/docs/utm)).

### Cairn: Petros Codex collector

```html
<script defer src="https://tripveller-analytics-trial.apptripease.workers.dev/tv.js"></script>
```

This is our own free Cloudflare Worker + D1 collector (`tripveller-analytics-trial`, workers.dev URL above), named Cairn in the privacy policy. It sits directly after the Umami tag at the end of `<head>` on every page. On the generated language pages `defer` is written as `defer=""`, which is the same thing. It filters bot User-Agents (isbot) and hosting/datacenter ASNs, does not store raw IPs, and keeps a daily-rotating salted visitor hash. Source and README: the `own-analytics-trial-2026-12-10` workspace folder. Check a new page with `git ls-files '*.html' | xargs grep -L tripveller-analytics-trial.apptripease.workers.dev/tv.js` (it should print nothing).

### Unexplained inline loader

An inline script with no `src` of its own, assigning `script.src` to `https://emrldco.com/NTk4NDc0.js?t=598474`, used to sit after the Umami tag. It is not Umami or Cairn, it was not described in the privacy policy, and this repository does not identify what that URL returns. It has been removed from the HTML. Do not add it back, and do not add another inline script loader whose host is not one of the tools named above (Umami or the Petros Codex collector). This note does not describe that URL as malicious and it does not record a runtime trace, because the script was not executed here.

### Dropping one tool later

Removing a tool = delete its one `<script>` line (Umami, or the Petros Codex collector) from the English pages, then run `python3 tools/i18n/build.py build` and commit the result. If any tool is dropped, also update `docs/analytics.md` and privacy section 5.4a to say so.

## UTM campaigns

Umami records `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` and `utm_term` from the landing URL with no extra setup (also `ref` and `source`). Notes:

* Attribution applies to the first pageview of a session (30 minutes). To test, use a device that has not visited the site in the last 30 minutes.
* Redirects must keep the query string. On this site nothing strips it: no page redirects with JavaScript or a meta refresh, and GitHub Pages keeps the query string when it redirects `www.` to the bare domain and when it adds a trailing slash. Unknown paths return `404.html` at the same address, so tagged links to them still get counted.
* Links in posts should point at real pages, for example `https://tripveller.com/?utm_source=tiktok&utm_medium=social&utm_campaign=teaser&utm_content=v1`.

## Why Umami Cloud and Cairn

* UTM and campaign reports are built in to Umami.
* Umami describes its tool as cookieless. Do not claim that these tools process no personal data.
* Simple setup: one script tag each, and Cairn runs on Cloudflare, which Petros Codex already uses.
* [Umami](https://umami.is) is open source and can be self-hosted or used in its cloud; the Cloud version used here has a free tier.
