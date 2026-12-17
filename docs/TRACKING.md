# Tracking: Channel Launch apply site

Two landing pages, one spine. `/` is the Channel Launch apply page on
the black-and-gold theme: the VSL in Step 1 and the **iClosed** scheduler widget
(application + booking) embedded in Step 2 (`NEXT_PUBLIC_ICLOSED_URL`, see
§6); `/bio` is the Instagram-bio page (no video) and opens a Typeform popup
(`NEXT_PUBLIC_TYPEFORM_ID_BIO`, `cta_source: ig_bio`, `landing_path: /bio`);
`/demo` and `/webinar` are retired: both 308-redirect to `/` with their query
string (`/demo/thank-you` → `/thank-you`, `/webinar/thank-you` → `/`, see §5).

Attribution is captured at module scope → `track()` fans out to Meta pixel +
GA4 + dataLayer with a shared `event_id` → the application carries the 16
attribution params (iClosed: on the widget URL; Typeform: hidden fields) →
a webhook relays the server-side events via CAPI, deduped by Meta on
`(event_name, event_id)`:

- **`/` (iClosed):** there is NO browser Lead, the widget tells the page
  nothing. iClosed's webhook sends `Lead`, `QualifiedLead` / `Disqualified`
  and `Schedule`; `/confirmed` fires the browser `Schedule` with the same id.
  An applicant who completes the form without booking lands on `/thank-you`
  (PageView + ViewContent only).
- **`/bio` (Typeform):** browser `Lead` from the popup's
  `onSubmit`, server `Lead` from the signed Typeform webhook, same `event_id`.

Application → Close is owned by **Make** for both providers; a Close webhook
relays lead status changes back to CAPI (§4).

Config lives in `config/tracking.ts`. Nothing else reads env for tracking
(the server-only tokens are read where they are used).

## 1. Environment keys

| Key | Where | Scope |
|---|---|---|
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta Events Manager → Data Sources | public + server (CAPI) |
| `META_CAPI_TOKEN` | Events Manager → Settings → Conversions API | **server only** |
| `META_TEST_EVENT_CODE` | Events Manager → Test Events | server, temporary |
| `NEXT_PUBLIC_GA4_ID` | GA4 Admin → Data Streams (G-…) | public |
| `NEXT_PUBLIC_GTM_ID` | Google Tag Manager container (GTM-…), optional. Shares the page's dataLayer, so every `track()` event is a GTM trigger. **Never** add a GA4 config tag or a Meta pixel tag inside it: the page fires both directly with event_ids and a copy would double-count and break CAPI dedupe. | public |
| `NEXT_PUBLIC_ICLOSED_URL` | the iClosed event URL embedded in Step 2 on `/`; unset → "Applications open soon." in the form column | public |
| `ICLOSED_WEBHOOK_TOKEN` | a long random string you choose; goes on the iClosed webhook URL as `?token=` (§6). Unset → the route answers 401 | **server only** |
| `NEXT_PUBLIC_ICLOSED_CONFIRMATION_EMBED` | `true` → `/confirmed` shows iClosed's call-details widget under the three steps of section 01 (nothing is shown there otherwise) | public |
| `NEXT_PUBLIC_TYPEFORM_ID` | only while `APPLICATION_PROVIDER` is `"typeform"`: the inline application Typeform. Still accepted by the Typeform webhook when set | public + server (webhook gate) |
| `NEXT_PUBLIC_TYPEFORM_ENDING_QUALIFIED_REF` | only with the Typeform provider: the `ref` of that form's QUALIFIED ending | public + server (webhook) |
| `NEXT_PUBLIC_TYPEFORM_ID_BIO` | the separate bio form opened from `/bio` | public + server (webhook gate) |
| `TYPEFORM_WEBHOOK_SECRET` | Typeform → Connect → Webhooks, ONE value typed on every Typeform's webhook | **server only** |
| `CLOSE_API_KEY` | Close → Settings → Developer → API Keys | **server only** |
| `CLOSE_WEBHOOK_SIGNATURE_KEY` | printed once by `npm run close:register` | **server only** |
| `NEXT_PUBLIC_VIDALYTICS_ID` | the Step 1 video on `/`: embed snippet `vidalytics_embed_{ID}` | public |
| `NEXT_PUBLIC_VIDALYTICS_ACCOUNT_ID` | same snippet, `/embeds/{ACCOUNT}/{ID}/`; both or neither | public |
| `NEXT_PUBLIC_VIDALYTICS_CONFIRMED_ID` | the pre-call video in the header of `/confirmed`. Unset → no video slot at all | public |
| `NEXT_PUBLIC_VIDALYTICS_CONFIRMED_ACCOUNT_ID` | its account id; optional, falls back to `NEXT_PUBLIC_VIDALYTICS_ACCOUNT_ID` | public |
| `META_GRAPH_API_URL` | tests only: points the CAPI sender at a local mock. Never set it in Vercel | server, tests |
| `NEXT_PUBLIC_SITE_URL` | `https://channellaunch.co` | public + server |
| `NEXT_PUBLIC_TIKTOK_PIXEL_ID` | TikTok Events Manager, **OFF** | public |
| `NEXT_PUBLIC_GOOGLE_ADS_ID` / `_LEAD_LABEL` | Google Ads conversion, **OFF** | public |
| `NEXT_PUBLIC_TRACK_DEBUG` | `true` locally only | public |

Every `NEXT_PUBLIC_*` value is inlined at build, and `/` and `/confirmed` are
prerendered, so **any change to a key in this table needs a redeploy**, the
server-only ones included (a redeploy is how Vercel hands a function its new
env). `NEXT_PUBLIC_TYPEFORM_ID_DEMO` and `NEXT_PUBLIC_VIDALYTICS_DEMO_*` are no
longer read by anything and can be deleted from Vercel.

TikTok and Google Ads are scaffolded in `lib/pixels.ts` behind
`VENDORS.tiktok.enabled` / `VENDORS.googleAds.enabled` (both `false`). Flip the
flag **and** set the id to go live.

## 2. Attribution (captured on load, persisted 90 days)

`lib/attribution.ts` runs at module scope on first client load, before the
pixel inits. Stored in `localStorage` + cookie `qf_attr`.

| Field | Source | Rule |
|---|---|---|
| `utm_source/medium/campaign/content/term` | URL | new value wins over stored |
| `fbclid` | URL | new value wins |
| `campaign_id`, `adset_id`, `ad_id` | URL (`{{campaign.id}}` `{{adset.id}}` `{{ad.id}}`) | new value wins |
| `fbp` | `_fbp` cookie | re-read on every `getAttribution()` |
| `fbc` | `_fbc` cookie, else **rebuilt** `fb.1.<ts>.<fbclid>` and written to `_fbc` | rebuilt before `fbq('init')` |
| `landing_path` | first pathname + query | first touch wins |
| `referrer` | `document.referrer` | first touch wins |
| `lead_id` | generated UUID | once per visitor |

## 3. The 16 application params (Typeform hidden fields; iClosed URL params)

```
lead_id  event_id  cta_source
utm_source  utm_medium  utm_campaign  utm_content  utm_term
fbclid  campaign_id  adset_id  ad_id  fbc  fbp
landing_path  referrer
```

`HIDDEN_FIELDS` / `APPLICATION_PARAM_KEYS` in `config/tracking.ts`. On a
Typeform, create all 16 as hidden fields with exactly these names: Typeform
silently drops hidden fields that don't exist on the form. On iClosed nothing
has to be created: they ride on the widget URL, iClosed stores them and
returns them in its webhooks (as named keys and as `utmKey_#` / `utmValue_#`
pairs) and on the `/confirmed` redirect. Make maps them from there.
`event_id` is the dedup key. Without it every Lead counts twice.
`gclid` and `ttclid` are not carried: this is a Meta-only stack.

`cta_source` and `landing_path` per form (`APPLICATION_FORMS` in
`config/tracking.ts`):

| Form | Page | `cta_source` | `landing_path` | After submit |
|---|---|---|---|---|
| iClosed widget (`NEXT_PUBLIC_ICLOSED_URL`) | `/` | the FIRST CTA clicked (`step1`, `room`, `included`, `selective`, `faq`, `closer`, `sticky`), else `direct` | captured first touch | iClosed redirects to `/confirmed` once the call is booked (§6) |
| `bio` (`NEXT_PUBLIC_TYPEFORM_ID_BIO`, popup) | `/bio` | `ig_bio` (forced) | `/bio` (forced) | `/bio/thank-you` |

So a `/bio` applicant is attributed to `/bio` (and `event_source_url` ends in
`/bio`) even if the visitor first landed on `/` weeks earlier. Everything else
(`lead_id`, UTMs, Meta ids, `referrer`) is the stored attribution on both.

Meta ad URL template (Ads Manager → ad → Website URL / URL parameters):

```
?utm_source=meta&utm_medium=paid&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}&campaign_id={{campaign.id}}&adset_id={{adset.id}}&ad_id={{ad.id}}
```

Webhook URL: `https://channellaunch.co/api/webhooks/typeform`,
secret = `TYPEFORM_WEBHOOK_SECRET`, configured on **every** Typeform with the
**same** secret. The route matches `form_response.form_id` against the three
configured ids and answers `200 {skipped: "unknown_form"}` for anything else
(a form this app never opened carries no hidden fields and would relay a Lead
nobody saw); an unset id never matches. Every accepted Lead is logged
(`[webhook] Lead received` / `Lead relayed to CAPI`) and answered with
`form: "vsl" | "bio"`. Partial responses are refused in code.

Optional: a short-text question with ref `first_name` / `last_name` is hashed
into CAPI `fn` / `ln` for better match quality.

## 4. Event map

| Event | Where | Meta | GA4 | Notes |
|---|---|---|---|---|
| `PageView` | every route | standard | ✓ | `once()` per page load |
| `ViewContent` | `/`, `/bio`, `/confirmed`, `/thank-you` | standard | ✓ | `/`: Step 1 video frame ≥50% visible, `content_name: vsl`; `/bio`: hero CTA block ≥50% visible, `content_name: bio`; `/confirmed`: on load, `content_name: confirmed`; `/thank-you`: on load, `content_name: thank_you` |
| `vsl_play` | `/` | custom | ✓ | first `play` on the Vidalytics `<video>`; never on `/bio`, `/bio/thank-you` or `/thank-you` (no video), and never on `/confirmed` (its header video is mounted untracked). Vidalytics' own native pixel stays OFF |
| `vsl_watch_25/50/75/100` | `/` | custom | ✓ | `timeupdate` ratio; 100 at ≥95% or `ended` |
| `cta_click` | `/`, `/bio` | custom, sent as **`CtaClick`** | ✓ (`cta_click`) | Meta gets the custom event `CtaClick` (`META_EVENT_NAME`), browser only, no CAPI twin; GA4 and the dataLayer keep `cta_click`. On `/`: `cta_source` is the button itself, `step1 \| room \| included \| selective \| faq \| closer \| sticky`; `ig_bio` on `/bio` with `cta_button: nav \| hero` |
| `application_start` | `/bio` (and `/` with the Typeform provider) | custom | ✓ | popup `onReady`; inline Typeform `onStarted`. Not available with iClosed |
| **`Lead`** | `/bio` popup `onSubmit` | standard | ✓ (+ `generate_lead`) | browser half, immediate; `event_id` = hidden field. NOT on `/` (iClosed: server only) and never on `/confirmed` or `/thank-you` |
| **`Schedule`** | `/confirmed`, when the redirect carries `lead_id` | standard | ✓ | browser half; `event_id` = `<lead_id>-Schedule`, the id the iClosed webhook and the Close relay send |
| `confirmed_view` | `/confirmed` | not sent | ✓ | GA4 + dataLayer only, once, with the `lead_id` from the URL |
| **`Lead`** (server) | webhook → CAPI | standard | n/a | **source of truth**; same `event_id` → deduped |
| **`Lead`** (server) | iClosed webhook → CAPI | standard | n/a | Contact created at stage Potential; `event_id` = the widget's `event_id` param |
| `QualifiedLead` (server) | iClosed webhook → CAPI (Typeform webhook with that provider) | custom | n/a | Contact created at stage Qualified; `event_id` = `<lead_id>-QualifiedLead`; no browser twin |
| `Disqualified` (server) | iClosed webhook → CAPI | custom | n/a | Contact created at stage Disqualified; `<lead_id>-Disqualified`, same name and id as the Close relay's |
| **`Schedule`** (server) | iClosed webhook → CAPI | standard | n/a | Call booked; `<lead_id>-Schedule` |
| **`Schedule`** (server) | Close webhook → CAPI | standard | n/a | lead status → `Booked`; `content_name: sales_call` |
| **`DepositPaid`** (server) | Close webhook → CAPI | custom | n/a | lead status → `Deposit Paid`; no value |
| **`Purchase`** (server) | Close webhook → CAPI | standard | n/a | lead status → `Closed`; value from the opportunity |
| `NoShow` (server) | Close webhook → CAPI | custom | n/a | lead status → `No Show`; audience signal only, never an optimization event |
| `Disqualified` (server) | Close webhook → CAPI | custom | n/a | lead status → `NGMI` (`content_type: dq`) or `Opt-Out` (`content_type: opt_out`); audience signal only, never an optimization event |

Every browser event also lands in `window.dataLayer` with the full
attribution payload merged in.

### Lead: identical to julia-lp / raph-lp

The Typeform page (`/bio`). For `/` see §6: there the Lead is
server only, from the iClosed webhook.

1. One `event_id` is minted per page load and put in the form's hidden
   fields on the first CTA click (`openApplication()`). Reopening reuses it;
   the id is never re-minted.
2. Typeform `onSubmit` → browser `Lead` fires immediately, client-side, with
   that `event_id` (`once()`, so a double callback cannot double-fire).
3. What happens next is UX only, and no tracking depends on it. ~800ms later
   (so the pixel beacon is on the wire) the handler
   closes the popup and sends the window to `/bio/thank-you` (PageView only).
   Do NOT enable Typeform's "redirect on completion"
   setting on ANY form.
4. Typeform webhook → CAPI `Lead` (server-side, the source of truth) with the
   same `event_id`, hashed email / phone / `external_id` (= `lead_id`), `fbp`,
   `fbc`, UA. Meta merges the pair on `(Lead, event_id)`.

GA4 receives every event under its Meta name **and**, for the three that have
a standard counterpart, a twin with the GA4 standard name so built-in reports
populate: `PageView` also sends `page_view`, `ViewContent` also sends
`view_item`, and `Lead` also sends `generate_lead`.
Same payload and `event_id` on both.

Set the Meta **AEM** priority on the dataset: Lead › vsl_watch_50 › vsl_play ›
ViewContent › PageView (adjust once traffic runs).

### Typeform → Close: owned by Make, not this repo

Nothing in this codebase writes to Close. For `/`, Make's iClosed scenario
creates the lead with **Funnel = iClosed** and writes `fbc`, `fbp`, `fbclid`,
`lead_id` and `event_id` to the same custom fields (`CLOSE_FIELDS`), and sets
status Booked on Call booked. For the Typeform pages, Make creates the lead and contact
from the Typeform submission and fills the attribution fields (Source, Medium,
Campaign, Ad Set, Ad Name, Campaign ID, Adset ID, Ad ID, Funnel = Typeform)
from the same hidden fields listed in §3. `CLOSE_API_KEY` here is read-only:
`lib/close.ts` only GETs the lead and its opportunities for the relay below.

### Close → CAPI: Schedule, DepositPaid, Purchase, NoShow, Disqualified

`app/api/webhooks/close/route.ts` + `lib/close.ts` (pure decision + read-only
Close fetches). Same shape as caleb-lp's relay, with one deliberate difference:
the purchase value is read from the opportunity, never a constant.

**Subscription.** `CLOSE_WEBHOOK_EVENTS` in `config/tracking.ts`:
`activity.lead_status_change:created` and
`activity.opportunity_status_change:created`. A status change is its own object
type in Close, created once per transition with `old_status_label` →
`new_status_label`; `lead:updated` would deliver every edit. The register
script imports the same constant, so the subscription and the route cannot
drift. Create it with `npm run close:register` (loads `.env.local`, needs
`CLOSE_API_KEY` and an https `SITE_URL`; `--list`, `--delete <id>`,
`--fields`; refuses a duplicate URL unless `--force`). It prints the
`signature_key` once.

**Signature.** `close-sig-hash` = hex HMAC-SHA256 of `close-sig-timestamp +
body`, keyed with the hex-DECODED `signature_key`. Missing key, missing
header, non-hex or odd-length key → 401 for everything.

**Decision, in order** (`preflight()` then `planRelay()`, both pure):

1. Subscribed `(object_type, action)`? else `unsubscribed_event`.
2. A lead id? else `no_lead_id`. A `new_status_label`? else `no_status_label`.
3. Label in `CLOSE_LEAD_STATUS_EVENTS` (or the opportunity table, empty today)?
   else `unmapped_status`. Nothing above costs an API call.
4. Fetch the lead (`GET /lead/{id}/`).
5. Funnel is `Typeform` or `iClosed` (`RELAY_FUNNELS`), trimmed, case-insensitive? else `wrong_lead_type`
   (DM and YouTube leads never saw the pixel).
6. `event_time` = the activity's `date_updated` / `date_created`, naive
   timestamps parsed as UTC. Unparseable → `no_event_time`. Older than 7 days →
   `stale`. Never rewritten to now.
7. Build the event.

| Close status | CAPI event | custom_data |
|---|---|---|
| `Booked` | `Schedule` (standard) | `content_name: sales_call` |
| `Deposit Paid` | `DepositPaid` (custom) | `content_name: channel_launch`, `content_category: high_ticket`, no value |
| `Closed` | `Purchase` (standard) | offer labels + `value`, `currency` from the opportunity |
| `No Show` | `NoShow` (custom) | `content_name: channel_launch`, `content_category: high_ticket`, no value |
| `NGMI` | `Disqualified` (custom) | offer labels + `content_type: dq` (setter/closer disqualified the lead), no value |
| `Opt-Out` | `Disqualified` (custom) | offer labels + `content_type: opt_out` (lead asked to stop contact), no value |

`NGMI` and `Opt-Out` are two reasons for the same outcome and share one event
name on purpose: one audience, one `event_id` per lead (`<lead_id>-Disqualified`);
`content_type` keeps the reason. The Funnel gate (step 5) runs before every row,
including these.

Every event also carries `close_lead_id`, `close_status`, `lead_id` and the
attribution read back off the lead (Source, Medium, Campaign, Ad Set, Ad Name,
Campaign ID, Adset ID, Ad ID).

**event_id** = `<stored Typeform lead_id, else Close lead id>-<EventName>` for
every event, so a status set, unset and set again, or a re-delivered webhook,
is ONE conversion. `action_source: system_generated`, no `event_source_url`.

**Match keys** from the lead: hashed email and phone, first and last name
(split from the primary contact's name), `fbp` and `fbc` from the Close custom
fields Make writes. `fbc` is rebuilt as `fb.1.<event ms>.<fbclid>` when only
`fbclid` is stored. Primary contact = the first contact WITH an email, else the
first contact.

**Purchase value.** `GET /opportunity/?lead_id=`: the won opportunity
(latest `date_won`), else the most recently updated one; cents → units;
`value_currency` upper-cased. No opportunity, or value 0 / empty → skipped at
info level with `no_opportunity_value`. A purchase with value 0 is never sent.

**HTTP status is a retry instruction.** Close retries non-2xx with backoff for
72h and pauses the subscription after 3 days of total failure.

| Status | When |
|---|---|
| 401 | bad or missing signature, or the key is unset |
| 400 | authenticated but unparseable JSON |
| 503 | the Close lead or opportunity read was 5xx / 429 / network. The Close event id is forgotten so the retry is processed. |
| 200 | everything decided: every skip above, a sent event, a Meta failure (`capi.ok: false`), Close 4xx (`lead_fetch_failed`, `opportunity_fetch_failed`), `no_api_key`, unhandled error |

The duplicate ledger (Close event id, per instance) is written BEFORE the lead
fetch so a fast re-delivery is a `duplicate`; it is cleared on a transient
fetch failure.

### Audiences

Four relayed events are the sources for exclusion audiences: `NoShow`,
`Disqualified`, `Schedule` and `Purchase`. Build each in Ads Manager →
Audiences → Create → Website → the pixel → the event name → 180 days, then
exclude them from prospecting so people who already booked, bought, no-showed
or were disqualified stop being served the ad.

`NoShow` and `Disqualified` exist ONLY for this. They must never be selected as
a campaign's optimization event: the algorithm would learn to find people who
do not show up or do not qualify.

## 5. Webinar (retired)

`/webinar` and `/webinar/thank-you` were removed on 2026-11-26. Both
308-redirect to `/` with the query string kept (`next.config.ts`), so old
links and ads still land on the page with their UTMs. The webinar Typeform,
its `WebinarRegistration` event, the webinar Vidalytics embed and
`data/webinar.ts` are gone from the code; the `NEXT_PUBLIC_TYPEFORM_ID_WEBINAR`
and `NEXT_PUBLIC_VIDALYTICS_WEBINAR_*` keys are no longer read and can be
deleted from the Vercel project.

## 6. Home (`/`), `/confirmed`, `/thank-you` and the theme

**The theme.** Every page but `/bio` uses the theme in `components/cream/`
(`CreamTheme.tsx` + `cream.css`; the "cream" names are the template's).
Channel Launch black and gold, after channellaunch.co: black `#000000`, panel
`#0C0C0C`, hairline `#262626`, white headings, muted `#A3A3A3`, gold
`#EDAD2A` / light gold `#F6C453`, a gold gradient button with dark text,
Archivo 800 for display and Inter for body (self-hosted, `lib/fonts.ts` and
`assets/fonts/`). The `--d-*` tokens keep their template names (`--d-green`
is the gold accent). The Channel Launch skin sits at the end of `cream.css`.
`/bio` and `/bio/thank-you` use the same colours through the tokens in
`app/globals.css`. The logo lockup is `components/cream/CreamWordmark.tsx`
(the mark is `public/brand/logo-mark-128.png`).

**Content lives in data files.** `data/home.ts` holds every line on `/` and
the shared footer; `data/confirmed.ts` holds `/confirmed`; `data/thankyou.ts`
holds `/thank-you`; `data/legal.ts` holds the three `/legal/*` pages;
`data/offer.ts` holds the (optional) offer and everything derived from it.

**Pending copy is `null`, and null is not rendered.** A block whose required
copy is null is left out, a list item whose text is null is dropped, and a
section with nothing left is not rendered at all. Filling the null turns it
on. Nothing in `[BRACKETS]` can reach the page: `npm run copy:check` imports
the data files and fails on any square bracket in `home.ts`, `confirmed.ts`,
`thankyou.ts`, `legal.ts` or `offer.ts`, on placeholder markers and on an em
dash in any data file. It runs before every `npm run build` (`prebuild`).
Every section on `/` and `/confirmed` is numbered in the order shown, so a
hidden section leaves no gap. The footer always prints the live earnings
disclaimer.

**The offer clock.** `data/offer.ts` holds `OFFER` (null: no offer runs)
and `offerState(now)`, which returns every offer-dependent string: the line
under each CTA, the FAQ line and the closer's label, heading, body and button.
With no offer it is the evergreen copy (the live lines "Takes about 45 seconds
· Free application" and "Apply Now"). To run an offer, set `OFFER` (name,
discount, `endsAt` with its UTC offset, timezone); every line is derived from
it and swaps back to evergreen at `endsAt`. `lib/offer-state.ts` evaluates it
on the SERVER inside a `"use cache"` function with the `minutes` profile, so
`/` regenerates at most a minute after it goes stale, with no deploy.

**Page order.** Logo · social proof row · headline · stat tiles · Step 1
bar + video + CTA · Step 2 bar + note + application card · the problem · who
builds it · how it works (dark band, inline SVG) · what's included · clients ·
the founder · the team · is this for you · FAQ · closer (dark band) · footer,
plus a sticky bar below 1024px. Pending today (null, not rendered): the social
row, the hero sub, the stat tiles, what's included, clients, the founder, the
team and three FAQ answers. Earnings rule: no `$` while no offer runs, no `%`,
no income, view or subscriber figures; the tests enforce it.

**CTAs scroll, they do not open.** Every Apply button
(`components/cream/ApplyCta.tsx`) is a link to `#apply` (smooth scroll is
CSS) that fires `cta_click` (Meta: `CtaClick`) with its own `cta_source` and
records it (`lib/cta-source.ts`: the FIRST click is the one that sticks). Below
1024px the room, included, selective and FAQ CTAs are hidden
(`showOn="desktop"` on the section CTA in `app/page.tsx`), so those four
sources only fire on desktop; Step 1 and the closer show at every width. The
sticky bar (`StickyBar.tsx`, below 1024px only, `cta_source: sticky`) carries
the offer line above its button, appears once the Step 1 CTA has scrolled
away, and hides whenever `#apply` or the closer is at least 30% in view or
the footer is on screen; `inert` while hidden.

**The application and the provider switch.** Step 2 renders
`<ApplicationForm provider={APPLICATION_PROVIDER} />`
(`config/tracking.ts`, `"iclosed" | "typeform"`). Each provider is its own
chunk, so the page downloads only the one in use.

### iClosed (live)

**Widget.** `IClosedApplication.tsx` loads
`https://app.iclosed.io/assets/widget.js` once (`next/script`,
`afterInteractive`) and renders
`<div class="iclosed-widget" data-url="…" title="Channel Launch application">`.
`data-url` is `NEXT_PUBLIC_ICLOSED_URL` plus the 16 params (empty ones
omitted, percent-encoded). It is built in the browser once the card is within
800px of the viewport AND the Meta `_fbp` cookie exists (or 2.5s have
passed); until then the box shows a skeleton of the same height.

What iClosed's script does with it (read from the script itself): it turns
the node into an iframe, watches the DOM for new `.iclosed-widget` nodes,
resizes the node to its content, and builds the iframe URL from, in rising
priority, the `utm_*` / `_fbp` / `_fbc` cookies, the `data-url` query, and
**the page's own query string**, plus `embedType` and `referrerUrl` (the full
page URL). So a param present on the landing URL beats ours of the same name
(same value in practice), and iClosed also receives `_fbp` / `_fbc` under
those names.

**`cta_source` and the remount.** The param is the first CTA clicked, else
`direct`. The widget usually mounts before any click, so on the first CTA
click the node is replaced (new key → new node → new iframe) with the
updated URL, PROVIDED the visitor has not touched the widget. Once the iframe
has had focus (window `blur` with the iframe as `document.activeElement`) it
is left alone, so answers in progress are never lost; `cta_click` fires
either way. `lead_id` and `event_id` do not change across a remount.

**No browser Lead.** The widget emits nothing about a submission, and
iClosed's native Meta pixel connection stays OFF. Everything comes from the
webhook.

**Webhook.** `app/api/webhooks/iclosed/route.ts`, one URL for every trigger:

```
https://channellaunch.co/api/webhooks/iclosed?token=<ICLOSED_WEBHOOK_TOKEN>
```

iClosed has no signing secret, so the token is the auth: compared in constant
time, 401 when wrong or when the env is unset. The delivery is matched on
`hookType` and, for contacts, `status` (`ICLOSED_WEBHOOK_EVENTS` in
`config/tracking.ts`):

| iClosed delivery | CAPI event | `event_id` |
|---|---|---|
| Contact created, stage Potential | `Lead` (standard) | the `event_id` param, else `<lead_id>-Lead` |
| Contact created, stage Qualified | `QualifiedLead` (custom) | `<lead_id>-QualifiedLead` |
| Contact created, stage Disqualified | `Disqualified` (custom) | `<lead_id>-Disqualified` (the Close relay's id) |
| Call booked | `Schedule` (standard) | `<lead_id>-Schedule` (the id `/confirmed` and the Close relay use) |
| Call cancelled / rescheduled / outcome added | none, logged | |
| anything else (Contact updated, other stages) | none, ignored | |

"Contact by status" is read as "Contact created". `user_data`: `em` and `ph`
normalized and SHA-256, `fbc`, `fbp`, `external_id` = hashed `lead_id`,
`client_ip_address` from the payload's `ipAddress`, and `client_user_agent`
if a payload ever carries one (iClosed documents none). `Lead` and
`QualifiedLead` go out as website events with `event_source_url`; `Schedule`
and `Disqualified` as `system_generated`, like the Close relay's.

The payload is read by field NAME wherever it sits (shallowest first),
because iClosed documents the fields but not the envelope. Our params are
read from both shapes it sends, named keys and `utmKey_#` / `utmValue_#`
pairs, into one object; a named key wins.

Once only: iClosed fires Potential twice per lead (email, then phone) and may
redeliver. Each `(event, event_id)` that was sent is remembered by the server
instance and a repeat is answered `200 {skipped: "duplicate"}`; across
instances Meta collapses it on the id. A failed send is not remembered.
HTTP: 401 token · 400 unparseable · 503 only on a retryable CAPI failure ·
200 otherwise. It never writes to Close.

**`/confirmed`** (also at `/demo/confirmed`, a rewrite): where iClosed
redirects after a booking. Its query carries our params AND the invitee's
name, email and phone, so `ConfirmedTracking.tsx` does this in order: read
`lead_id`, `event_id`, `fbc`, `fbp` → `history.replaceState` to the bare path
→ restore `_fbc` / `_fbp` from the query if the browser has neither → only
then load the tags: PageView, ViewContent (`content_name: confirmed`), the
browser `Schedule` with `<lead_id>-Schedule` when `lead_id` is present, and
GA4 `confirmed_view`. No Lead. `lib/attribution.ts` stores the path only as
`landing_path` on this page, never its query. With
`NEXT_PUBLIC_ICLOSED_CONFIRMATION_EMBED=true` and a booking in the query
(`invitee_uuid`), iClosed's `call-details-widget` is rendered under the three
steps of section 01 and handed the original query on its own `data-url`.
`noindex`, canonical `/confirmed`.

The page itself is the full pre-call page, on the same shell and footer as
`/`: header band (label, h1, sub, video, held-slot callout) · 01 confirm your
seat · 02 what we'll cover · who you'll work with · what's included ·
guarantee · clients · questions before the call · closer (dark band),
numbered in the order shown. No Apply CTA and no sticky
bar. Its own copy is `data/confirmed.ts`; the four call bullets, the mentor
block, the team grid, the included list, the student cards and the FAQ are
read from `data/home.ts` through `components/cream/HomeBlocks.tsx`, so `/`
and `/confirmed` cannot drift. These parts are gated and simply absent until
switched on:

| Part | Unlocked by |
|---|---|
| header video | `NEXT_PUBLIC_VIDALYTICS_CONFIRMED_ID` (+ an account id), then a redeploy. Mounted with `tracked={false}`: no `vsl_play` / `vsl_watch_*`. Keep Vidalytics' native pixel OFF on that embed |
| who you'll work with | `mentor.name` in `data/home.ts`, or a team member with a photo |
| what's included | an item in `data/home.ts` `included` |
| guarantee | `guarantee` in `data/confirmed.ts` set to `{ label, heading, body }` |
| clients | one complete card in `data/home.ts` `students` (the same switch as on `/`) |

**`/thank-you`**: where iClosed sends an applicant who completed the form
but did not book (set it as the disqualified redirect in iClosed). Same shell
as `/confirmed`: the header band, one "While you wait" card, the shared
footer. `ThankYouTracking.tsx` strips the query string
(`history.replaceState`) before any tag loads, then fires PageView and
ViewContent (`content_name: thank_you`). No Lead (the iClosed webhook sends
it) and no Schedule. `lib/attribution.ts` stores the path only as
`landing_path` here too. `noindex`, canonical `/thank-you`.

**Icons and the share image.** `app/icon.png` (the favicon, 256 × 256, the
round CL mark), `app/apple-icon.png` (180 × 180, the mark on black) and
`app/opengraph-image.tsx` (1200 × 630: the lockup and the headline, fonts
from `assets/fonts/`) apply to every route. Their URLs are made absolute by
`metadataBase`, which is `NEXT_PUBLIC_SITE_URL` (`lib/site-url.ts`).

**Photos.** None yet. The founder photo (`mentor.photo`), team photos
(`public/team/`), client videos (`public/students/`) and carousel items
(`public/room/`, `room.media`) switch their blocks on once added in
`data/home.ts`.

### Typeform (kept behind the switch)

`TypeformApplication.tsx` mounts `NEXT_PUBLIC_TYPEFORM_ID` inline
(`createWidget`, the 16 hidden fields, `hideHeaders`, `hideFooter`,
`opacity: 0`, no autofocus). `onSubmit` fires the browser `Lead` and does not
redirect; `onEndingButtonClick` sends the visitor to `/confirmed?lead_id=…`
for the ending whose ref is `NEXT_PUBLIC_TYPEFORM_ENDING_QUALIFIED_REF`; the
Typeform webhook sends `QualifiedLead` for that ending. Switching back also
means restoring the Step 2 stepper copy and the `/confirmed` copy, which are
written for a booking flow.

**Video.** Step 1 uses `NEXT_PUBLIC_VIDALYTICS_ID` +
`NEXT_PUBLIC_VIDALYTICS_ACCOUNT_ID` through `VideoPlayer`, loaded after
hydration, 16:9, reporting `vsl_play` / `vsl_watch_*`. The header of `/confirmed`
uses the same player for `NEXT_PUBLIC_VIDALYTICS_CONFIRMED_ID`, untracked.

**Retired.** `/demo` → 308 `/` (query string preserved); `/demo/thank-you` →
308 `/thank-you`; `/webinar` and `/webinar/thank-you` → 308 `/`
(`next.config.ts`).

**Legal pages.** `/legal/privacy`, `/legal/terms` and
`/legal/earnings-disclaimer` (the same paths as channellaunch.co) share
`components/LegalPage.tsx` and the footer; their copy is `data/legal.ts`.
Until Channel Launch's full text is pasted in, each prints a "being updated,
email us" line (the earnings page also prints the live short disclaimer), never
invented legal text. `/terms`, `/privacy` and `/disclosures` 308 to them.
PageView only, `noindex`.

**Indexing.** `/` is the only indexable page: canonical `/`, listed alone in
`/sitemap.xml`; `/robots.txt` allows the site and closes `/api/`.

## 7. Local check

```bash
cp .env.example .env.local   # fill ids; set NEXT_PUBLIC_TRACK_DEBUG=true
npm run dev
# console shows [attr] / [pixel] / [track] lines; window.__qfDebug.getAttribution()
TYPEFORM_WEBHOOK_SECRET=<same as .env.local> npm run webhook:test          # application form id
TYPEFORM_WEBHOOK_SECRET=<same as .env.local> npm run webhook:test -- --bio  # bio form id
# → 200 {"ok":true,"capi":true,"form":"vsl"}  (or capi:false "missing config" with no Meta token;
#   skipped:"unknown_form" when the matching NEXT_PUBLIC_TYPEFORM_ID* is unset)
npm run copy:check
# imports data/*.ts: no placeholder, no bracket, no em dash. Also runs before every build.
npm test
# builds (copy:check first), then runs tests/:
#  · typeform-webhook.test.mjs: signature with the one shared secret, the two-form gate,
#    partials, event_id round trip and fallback, forced landing_path, the QualifiedLead
#    decision per ending ref.
#    It also GETs every page from the production server. For /: theme, canonical, the
#    lockup, every section against data/home.ts, pending blocks OFF, numbering without gaps,
#    every CTA and its cta_source, the offer copy, the earnings guard, nothing from the
#    template's previous client. The offer clock with no offer and a sample one. For
#    /confirmed, /thank-you, /bio and the /legal pages: shell, copy, gated parts OFF,
#    tracking order. Plus every redirect, the icons and the share image, sitemap and robots.
#  · iclosed-webhook.test.mjs: the iClosed route against a MOCK Meta: token, every stage
#    mapping, both param shapes, match keys, duplicates sent once, 503 on a transient
#    failure.
#  · close-webhook.test.mjs: the production server + mock Close API (signature, skips, the
#    status map, event ids, match keys, opportunity value, the Funnel gate, the 7-day cutoff,
#    every HTTP status, and that the relay never writes to Close).
#  · close-config.test.mjs: the config contract (forms, CTA sources, the 16 params, the
#    iClosed map, CtaClick, the Close mapping, RELAY_FUNNELS).
CLOSE_WEBHOOK_SIGNATURE_KEY=<hex> npm run close:webhook:test -- https://channellaunch.co
# smoke test against a deployment (expects skipped:stale or lead_fetch_failed: signature + routing proven)
```

Pre-launch: Events Manager → Test Events with `META_TEST_EVENT_CODE`, submit a
real test application, confirm ONE Lead with both browser + server rows merged,
then remove the test code.
