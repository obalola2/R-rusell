# channel-launch: the Channel Launch apply site

Next.js 16 (App Router, Cache Components) + Tailwind v4, built for Vercel.
Rebranded from the sawyer-vsl template: same tracking spine, Channel Launch
black-and-gold branding and copy after channellaunch.co.

`/` is the apply page: logo, the live headline, the VSL in Step 1, the iClosed
scheduler widget in Step 2, then the long-form sections (problem, who builds
it, how it works, is this for you, FAQ, closer) and the live footer. A booked
applicant lands on `/confirmed`, one who did not book on `/thank-you`. `/bio`
is a no-video Instagram-bio page with its own Typeform popup. Meta Pixel +
CAPI relay (iClosed and Typeform webhooks), Close → CAPI downstream relay,
GA4. Application → Close is owned by Make.

```bash
npm install
cp .env.example .env.local      # fill in ids, see docs/TRACKING.md
npm run dev                     # http://localhost:3000
npm run build && npm start      # production preview
npm run copy:check              # fails on placeholder copy or an em dash in data/*.ts (also runs before every build)
npm test                        # build + end-to-end tests: every page, both webhooks, the Close → CAPI relay against a mock Close API
npm run webhook:test            # signed POST to the local Typeform webhook (needs TYPEFORM_WEBHOOK_SECRET; --bio for the bio form)
npm run close:webhook:test      # signed POST to the local Close webhook (needs CLOSE_WEBHOOK_SIGNATURE_KEY)
npm run close:register          # create the Close status-change subscription, prints the signature key once (--list/--delete/--fields)
```

Run the tests with `NEXT_PUBLIC_SITE_URL` set (in `.env.local` or the shell):
the pages are prerendered, so the build bakes the origin into canonical and
og:image URLs.

## Where things live

- **Copy:** `data/home.ts` (`/` and the footer), `data/confirmed.ts`,
  `data/thankyou.ts`, `data/legal.ts`, `data/offer.ts`. Pending copy is `null`
  and is not rendered; each file marks lines as LIVE (quoted from
  channellaunch.co), DRAFT (needs the client's sign-off) or CONFIRM (pending).
- **Brand:** `components/cream/cream.css` (tokens at the top, the Channel
  Launch skin at the end), `components/cream/CreamWordmark.tsx` (the logo
  lockup), `public/brand/` (the CL mark), `app/icon.png`,
  `app/apple-icon.png`, `app/opengraph-image.tsx`, `lib/fonts.ts` and
  `assets/fonts/` (Archivo + Inter, self-hosted).
- **Tracking:** `config/tracking.ts` (every event name, hidden field, vendor
  id) and `docs/TRACKING.md` (keys, hidden fields, event map).

## Pages

- `app/page.tsx`: `/`, indexable, canonical `/`
- `app/confirmed`: where iClosed redirects after a booking (also served at
  `/demo/confirmed`); strips the redirect's query before any tag loads, then
  fires Schedule; noindex
- `app/thank-you`: iClosed's disqualified redirect; PageView + ViewContent
  only; noindex
- `app/bio`, `app/bio/thank-you`: the Instagram-bio page and its confirmation;
  noindex
- `app/legal/privacy`, `app/legal/terms`, `app/legal/earnings-disclaimer`:
  the footer's three links; noindex. `/terms`, `/privacy`, `/disclosures` →
  308 to them
- `app/api/webhooks/typeform`, `app/api/webhooks/iclosed`,
  `app/api/webhooks/close`: the CAPI relays (docs/TRACKING.md)
- `/demo` → 308 `/`, `/demo/thank-you` → 308 `/thank-you`, `/webinar` and
  `/webinar/thank-you` → 308 `/` (query strings kept)

Deploy: `vercel` (preview) · `vercel --prod`. Env vars are set in the Vercel
project (`vercel env add <KEY> production`).
