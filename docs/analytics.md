# Website analytics (Plausible, Umami, and Petros Codex collector)

tripveller.com currently runs **three** analytics tools side by side: [Plausible Analytics](https://plausible.io), [Umami](https://umami.is) (Cloud) and a small first-party Petros Codex collector on Cloudflare. All three count visits and show which links and campaigns (UTM tags) brought them. The vendors of Plausible and Umami describe those tools as cookieless and not used for cross-site advertising. That is not a finding that no personal data is processed: a visit can still involve technical data such as an IP address or browser type. Privacy policy section 5.4a names Plausible and Umami and points to their notices; it does not yet name the Petros Codex collector (a draft wording change is kept with the collector source, pending Peter's decision).

## The tags

### Plausible

```html
<!-- Privacy-friendly analytics by Plausible -->
<script async src="https://plausible.io/js/pa-yEmekLdA3Vcj9GWeRgyBh.js"></script>
<script>
  window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
  plausible.init()
</script>
```

This is the site-specific snippet from the tripveller.com site in the Petros Codex Plausible account (script id `pa-yEmekLdA3Vcj9GWeRgyBh`). It replaces the earlier snippet from the old tripeaseapp.com Plausible site and the still older generic tag (`<script defer data-domain="tripeaseapp.com" src="https://plausible.io/js/script.outbound-links.js">`). Both older tags are gone from every page. Do not add them back.

It sits at the end of `<head>` on **every** HTML page (all 616: the English pages and every generated `/<lang>/` page). Outbound link tracking and the other features are switched on or off in the Plausible site settings (Site settings > Tracking), not in the script, so changing them needs no code change. Outbound link clicks (Travelpayouts, SafetyWing and so on) show up as the `Outbound Link: Click` goal once that setting is on.

* **English pages** carry the block in their own source files. This includes `privacy.html`, `terms.html`, `press.html` and `404.html`, which do not load `/site.js`, so the block is inline in their head and not injected by JavaScript.
* **Translated pages** get the block from `python3 tools/i18n/build.py build`, which copies the English head. The build re-serialises the HTML, so on those pages `async` is written as `async=""`. That is the same thing. After changing an English page, run the build and commit the result.
* **New pages** need the same block in their `<head>`. Check with `git ls-files '*.html' | xargs grep -L pa-yEmekLdA3Vcj9GWeRgyBh` (it should print nothing).
* The `impact-site-verification` meta tag and any other verification tags are separate and untouched.

### Umami (Cloud)

```html
<script defer src="https://cloud.umami.is/script.js" data-website-id="6e3b5dc3-0353-4ecc-9f30-58a6b7cd4384"></script>
```

This is the Umami Cloud script from Peter's Umami account, with website id `6e3b5dc3-0353-4ecc-9f30-58a6b7cd4384`. It sits directly after the Plausible block at the end of `<head>` on every page (616). On the generated language pages `defer` is written as `defer=""`, which is the same thing. Umami records UTM parameters (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`) automatically from the landing URL; see the UTM insight in the Umami dashboard ([docs](https://umami.is/docs/utm)). Check a new page with `git ls-files '*.html' | xargs grep -L 6e3b5dc3-0353-4ecc-9f30-58a6b7cd4384` (it should print nothing).

### Petros Codex collector (trial)

```html
<script defer src="https://tripveller-analytics-trial.apptripease.workers.dev/tv.js"></script>
```

This is our own free Cloudflare Worker + D1 collector (`tripveller-analytics-trial` on the TripEase account, workers.dev URL above). It sits directly after the Umami tag at the end of `<head>` on every page. On the generated language pages `defer` is written as `defer=""`, which is the same thing. It filters bot User-Agents (isbot) and hosting/datacenter ASNs, does not store raw IPs, and keeps a daily-rotating salted visitor hash. Source and README: the `own-analytics-trial-2026-12-10` workspace folder. Check a new page with `git ls-files '*.html' | xargs grep -L tripveller-analytics-trial.apptripease.workers.dev/tv.js` (it should print nothing).

### Unexplained inline loader

An inline script with no `src` of its own, assigning `script.src` to `https://emrldco.com/NTk4NDc0.js?t=598474`, used to sit after the Umami tag. It is not Plausible or Umami, it was not described in the privacy policy, and this repository does not identify what that URL returns. It has been removed from the HTML. Do not add it back, and do not add another inline script loader whose host is not one of the tools named above (Plausible, Umami, or the Petros Codex collector). This note does not describe that URL as malicious and it does not record a runtime trace, because the script was not executed here.

### Dropping one tool later

Removing a tool = delete its one block (Plausible: the comment plus two `<script>` elements; Umami: the one `<script>` line; Petros Codex collector: the one `<script>` line) from the English pages, then run `python3 tools/i18n/build.py build` and commit the result. If any tool is dropped, also update `docs/analytics.md` and privacy section 5.4a to say so.

## Setup

The Petros Codex Plausible account already has the site **`tripveller.com`** (no `www.`, no `https://`). The snippet above came from that site. After this change is live:

1. Turn "Outbound links" on under Site settings > Tracking if it is not already.
2. Open the site once and use Plausible's "Verify installation" check.

## UTM campaigns

Plausible (and Umami, see above) records `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` and `utm_term` from the landing URL with no extra setup (also `ref` and `source`). They appear in the **Campaigns** tab. Notes:

* Attribution applies to the first pageview of a session (30 minutes). To test, use a device that has not visited the site in the last 30 minutes.
* Redirects must keep the query string. On this site nothing strips it: no page redirects with JavaScript or a meta refresh, and GitHub Pages keeps the query string when it redirects `www.` to the bare domain and when it adds a trailing slash. Unknown paths return `404.html` at the same address, so tagged links to them still get counted.
* Links in posts should point at real pages, for example `https://tripveller.com/?utm_source=tiktok&utm_medium=social&utm_campaign=teaser&utm_content=v1`.

## Why Plausible (and Umami as the alternative)

* UTM and campaign reports are built in.
* The vendors describe the tools as cookieless. Do not claim that these tools process no personal data.
* Simplest setup: one script tag, no server to run.
* Plausible’s hosted service is in the EU. That sentence is about Plausible’s hosting, not a promise about every request this site makes.

[Umami](https://umami.is) is the alternative if a free option is wanted: it is open source and can be self-hosted (or used in its cloud), and it also reads UTM tags. Self-hosting means you run and update it yourself; the Cloud version used here has a free tier. All three are installed for now while Peter compares them.
