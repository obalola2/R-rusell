// End-to-end tests for the Typeform webhook against the production build.
// Meta is left unconfigured on purpose: an accepted submission then answers
// 200 {ok:false, capi:false, reason:"missing config", form, event_id,
// event_source_url}, which is enough to prove the signature check, the
// two-form gate, the event_id / landing_path round trip and the
// QualifiedLead decision. The same server is also used to GET every page
// route: / (the Channel Launch apply page), /confirmed and its
// /demo/confirmed alias, /thank-you, /bio, the /legal pages, the redirects,
// and the icons and the share image. The iClosed webhook has
// its own file, iclosed-webhook.test.mjs, with a mock Meta.
//
//   npm test          (pretest runs `next build`)
//
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { CONFIRMED } from "../data/confirmed.ts";
import { HOME } from "../data/home.ts";
import { LEGAL } from "../data/legal.ts";
import { OFFER, SAMPLE_OFFER, offerState } from "../data/offer.ts";
import { THANKYOU } from "../data/thankyou.ts";

const PORT = 3136;
const SECRET = "typeform-test-secret";

// NEXT_PUBLIC_* ids present at `next build` are inlined into the server
// bundle and the runtime env is ignored for them, so if .env.local sets a
// form id the test must use THAT value; otherwise the ids below are read at
// runtime from the env passed to `next start`.
const envFile = resolve(process.cwd(), ".env.local");
if (existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch {
    /* unreadable .env.local */
  }
}
const VSL_ID = process.env.NEXT_PUBLIC_TYPEFORM_ID || "tfVslTestForm";
const BIO_ID = process.env.NEXT_PUBLIC_TYPEFORM_ID_BIO || "tfBioTestForm";
assert.notEqual(VSL_ID, BIO_ID, "the two form ids must differ");
// The qualified ending's ref and the iClosed token: same build-time rule.
const QUALIFIED_REF = process.env.NEXT_PUBLIC_TYPEFORM_ENDING_QUALIFIED_REF || "ending_qualified_test";
// Same rule for the origin behind event_source_url (lib/site-url.ts).
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://apply.example.test";
const ORIGIN = SITE_URL.replace(/\/$/, "");

/* ── app under test ──────────────────────────────────────────────────────── */

function startApp(port, env) {
  return spawn("node_modules/.bin/next", ["start", "-p", String(port)], {
    env: { ...process.env, NEXT_PUBLIC_META_PIXEL_ID: "", META_CAPI_TOKEN: "", NEXT_PUBLIC_SITE_URL: SITE_URL, ...env },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
async function waitFor(url, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    try { const r = await fetch(url, { method: "POST" }); if (r.status === 401) return; } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`app did not start on ${url}`);
}

let app;
before(async () => {
  app = startApp(PORT, { TYPEFORM_WEBHOOK_SECRET: SECRET, NEXT_PUBLIC_TYPEFORM_ID: VSL_ID, NEXT_PUBLIC_TYPEFORM_ID_BIO: BIO_ID, NEXT_PUBLIC_TYPEFORM_ENDING_QUALIFIED_REF: QUALIFIED_REF });
  await waitFor(`http://localhost:${PORT}/api/webhooks/typeform`);
});
after(() => app?.kill());

/* ── helpers ─────────────────────────────────────────────────────────────── */

const fixture = JSON.parse(readFileSync(new URL("../__fixtures__/typeform-webhook.json", import.meta.url), "utf8"));
let n = 0;
function submission({ formId = VSL_ID, hidden = {}, mutate } = {}) {
  const d = structuredClone(fixture);
  d.form_response.form_id = formId;
  d.form_response.token = `tok_${++n}`;
  Object.assign(d.form_response.hidden, hidden);
  mutate?.(d);
  return JSON.stringify(d);
}
const bioSubmission = ({ hidden = {}, ...rest } = {}) =>
  submission({ formId: BIO_ID, hidden: { cta_source: "ig_bio", landing_path: "/bio", ...hidden }, ...rest });
function sign(body, secret = SECRET) {
  return { "typeform-signature": "sha256=" + createHmac("sha256", secret).update(body).digest("base64") };
}
async function post(body, { headers = sign(body) } = {}) {
  const r = await fetch(`http://localhost:${PORT}/api/webhooks/typeform`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text };
}

/* ── tests ───────────────────────────────────────────────────────────────── */

describe("signature (one secret for every form)", () => {
  it("401 unsigned", async () => assert.equal((await post(submission(), { headers: {} })).status, 401));
  it("401 signed with another secret, VSL form", async () => {
    const body = submission();
    assert.equal((await post(body, { headers: sign(body, "wrong") })).status, 401);
  });
  it("401 signed with another secret, bio form", async () => {
    const body = bioSubmission();
    assert.equal((await post(body, { headers: sign(body, "wrong") })).status, 401);
  });
  it("401 when the body was altered after signing", async () => {
    const body = submission();
    const h = sign(body);
    assert.equal((await post(body.replace("tok_", "tok-"), { headers: h })).status, 401);
  });
  it("400 on authenticated but unparseable JSON", async () => {
    assert.equal((await post("{not json")).status, 400);
  });
});

describe("form gate", () => {
  it("accepts the VSL form and says so", async () => {
    const r = await post(submission());
    assert.equal(r.status, 200);
    assert.equal(r.json.form, "vsl");
  });
  it("accepts the bio form and says so", async () => {
    const r = await post(bioSubmission());
    assert.equal(r.status, 200);
    assert.equal(r.json.form, "bio");
  });
  it("skips any other form id with 200", async () => {
    assert.deepEqual((await post(submission({ formId: "SOMEOTHERFORM" }))).json, { ok: true, skipped: "unknown_form" });
  });
  it("skips the fixture's placeholder form id", async () => {
    assert.deepEqual((await post(JSON.stringify(fixture))).json, { ok: true, skipped: "unknown_form" });
  });
  it("skips an empty form id (never matches an unset id)", async () => {
    assert.deepEqual((await post(submission({ formId: "" }))).json, { ok: true, skipped: "unknown_form" });
  });
  it("skips a body with no form_response", async () => {
    assert.deepEqual((await post(JSON.stringify({ event_type: "form_response" }))).json, { ok: true, skipped: "unknown_form" });
  });
  it("gates BEFORE the partial check: a partial from a foreign form is unknown_form", async () => {
    const body = submission({ formId: "SOMEOTHERFORM", mutate: (d) => { d.event_type = "form_response_partial"; } });
    assert.deepEqual((await post(body)).json, { ok: true, skipped: "unknown_form" });
  });
});

describe("routes (production build)", () => {
  const get = async (path) => {
    const r = await fetch(`http://localhost:${PORT}${path}`);
    return { status: r.status, html: (await r.text()).replaceAll("<!-- -->", "") };
  };
  const NOINDEX = /name="robots" content="noindex, nofollow"/;
  // React escapes text.
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
  const has = (h, t, msg) => assert.ok(h.includes(esc(t)), msg ?? `missing: ${t}`);
  const text = (h) => h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");
  const FOOTER = /<footer[\s\S]*?<\/footer>/;
  const LOCKUP = /class="d-wordmark[^"]*"[^>]*>[\s\S]*?src="[^"]*logo-mark-128[^"]*"[\s\S]*?<span class="d-wordmark-text">CHANNEL <span>LAUNCH<\/span><\/span>/;
  // Nothing from the template's previous client may reach any page.
  const OLD_BRAND = /QuantFarming|Quant Farming|Sawyer|Algo Trades|Arizona|Harvest Method|trading|traders?\b|US30|factsheet/i;
  // The clock decides which offer copy the server printed; the tests follow it.
  const offer = offerState(new Date());

  /* ── / ──────────────────────────────────────────────────────────────────── */

  describe("/ (the Channel Launch apply page)", () => {
    const section = (name) => html.match(new RegExp(`<section[^>]*data-section="${name}"[\\s\\S]*?</section>`))?.[0];
    let html;
    before(async () => {
      const r = await get("/");
      assert.equal(r.status, 200);
      html = r.html;
    });
    it("black theme, indexable, canonical /, the Channel Launch title", () => {
      assert.match(html, /<div class="[^"]*\bdemo\b[^"]*">/);
      assert.match(html, /name="theme-color" content="#000000"/);
      assert.match(html, new RegExp(`<link rel="canonical" href="${ORIGIN.replace(/[.]/g, "\\.")}/?"`));
      assert.doesNotMatch(html, NOINDEX);
      has(html, `<title>Channel Launch | ${HOME.meta.title}</title>`.replace(/<\/?title>/g, ""));
    });
    it("logo lockup at the top, then the live headline with the gold second line", () => {
      const top = html.match(/<header class="d-topbar">[\s\S]*?<\/header>/)?.[0];
      assert.ok(top, "the header logo");
      assert.match(top, LOCKUP);
      assert.ok(html.includes(`<h1 class="d-h1">${esc(HOME.hero.lead)} <em>${esc(HOME.hero.em)}</em></h1>`));
      assert.equal(HOME.hero.lead, "We'll Build & Launch");
      assert.equal(HOME.hero.em, "Your YouTube Channel.");
    });
    it("pending hero blocks stay off the page: no social row, no sub, no stat tiles", () => {
      assert.equal(HOME.social.count, null);
      assert.doesNotMatch(html, /data-section="social"/);
      assert.equal(HOME.hero.sub, null);
      assert.doesNotMatch(html, /class="d-hero-sub"/);
      assert.equal(HOME.stats.length, 0);
      assert.doesNotMatch(html, /data-section="stats"/);
    });
    it("Step 1: bar, the video frame, the CTA with the offer line", () => {
      const s = section("step-1");
      has(s, HOME.step1.title);
      assert.match(s, /id="vsl-frame"/);
      assert.ok(s.includes(`<a href="#apply" data-cta="step1" class="d-btn">${HOME.cta}`));
      has(s, offer.line);
    });
    it("Step 2 (#apply): the live title and note, the stepper, the call bullets, the form column, consent linked to /legal/*", () => {
      const s = section("step-2");
      assert.match(s, /id="apply"/);
      has(s, "Let's See If This Is a Fit.");
      has(s, "Takes about 45 seconds · Free application");
      for (const p of HOME.step2.progress) has(s, p);
      for (const b of HOME.step2.bullets) has(s, b);
      has(s, "Channel Launch · Application");
      assert.match(s, /<a href="\/legal\/terms">Terms of Service<\/a> and <a href="\/legal\/privacy">Privacy Policy<\/a>/);
    });
    it("sections are numbered in the order shown, with no gap for a hidden one", () => {
      const labels = [...html.matchAll(/<p class="d-label">(\d\d) · ([^<]*)<\/p>/g)].map((m) => m[1]);
      assert.ok(labels.length >= 4);
      assert.deepEqual(labels, labels.map((_, i) => String(i + 1).padStart(2, "0")));
    });
    it("the problem, who builds it and how it works render from data/home.ts; the three stage cards and the illustration", () => {
      has(section("problem"), HOME.problem.heading);
      for (const c of HOME.problem.cards) has(section("problem"), c.title);
      has(section("problem"), HOME.problem.pull);
      has(section("room"), HOME.room.headingEm);
      const how = section("harvest");
      assert.match(how, /<svg class="d-harvest-art"/);
      for (const label of ["PLAN", "BUILD", "LAUNCH"]) assert.match(how, new RegExp(`>${label}</text>`));
      for (const c of HOME.harvest.cards) has(how, c.body);
    });
    it("PENDING copy is not rendered: included, clients, founder, team, the unanswered FAQ items", () => {
      assert.doesNotMatch(html, /data-section="included"/);
      assert.doesNotMatch(html, /data-section="students"/);
      assert.doesNotMatch(html, /data-section="mentor"/);
      assert.doesNotMatch(html, /data-section="team"/);
      const faq = section("faq");
      for (const item of HOME.faq.items) {
        if (item.a === null) assert.ok(!faq.includes(esc(item.q)), `unanswered: ${item.q}`);
        else has(faq, item.q);
      }
    });
    it("every Apply button is a link to #apply with its own cta_source; the sticky bar is hidden and inert", () => {
      const ctas = [...html.matchAll(/<a href="([^"]*)" data-cta="([^"]*)"/g)].map((m) => [m[1], m[2]]);
      assert.ok(ctas.every(([href]) => href === "#apply"));
      assert.deepEqual(ctas.map(([, src]) => src), ["step1", "room", "selective", "faq", "closer", "sticky"]);
      const bar = html.match(/<div data-sticky-cta=""[\s\S]*?<\/div>/)[0];
      assert.match(bar, /data-shown="false"/);
      assert.match(bar, /\binert\b/);
      assert.match(bar, /<a href="#apply" data-cta="sticky" class="d-btn">Apply Now<\/a>/);
    });
    it("closer: label, heading, line and button from data/offer.ts", () => {
      const c = section("closer");
      has(c, offer.closer.label);
      has(c, offer.closer.heading);
      has(c, offer.closer.headingEm);
      has(c, offer.closer.button);
    });
    it("footer: the lockup, the three legal links, the live disclaimer, company, platform and support lines", () => {
      const footer = html.match(FOOTER)[0];
      assert.match(footer, LOCKUP);
      assert.match(footer, /<a href="\/legal\/privacy">Privacy Policy<\/a><a href="\/legal\/terms">Terms of Service<\/a><a href="\/legal\/earnings-disclaimer">Earnings Disclaimer<\/a>/);
      has(footer, "They are not typical and are not a promise, projection, or guarantee of earnings.");
      has(footer, "© 2026 Channel Launch LLC. All rights reserved.");
      has(footer, "Channel Launch LLC · 5900 Balcones Dr Ste 100, Austin, TX 78731 · (737) 677-5850");
      has(footer, "YOUTUBE is a trademark of Google LLC.");
      assert.match(footer, /<a href="mailto:admin@channellaunch\.co">admin@channellaunch\.co<\/a>/);
    });
    it("earnings guard: no $ or % on the page outside an offer price, no income or growth figures", () => {
      const body = text(html.replace(FOOTER, ""));
      const dollars = body.match(/\$[\d,.]*[kKmM]?/g) ?? [];
      if (!offer.active) assert.deepEqual(dollars, [], "dollar figure while no offer runs");
      assert.doesNotMatch(body, /%/);
      assert.doesNotMatch(body, /\b(\d[\d,.]*\s*(subscribers|views|per month|a month|\/mo)|six figures|7 figures|passive income)\b/i);
      assert.doesNotMatch(JSON.stringify(HOME), /[$%]/, "no $ or % anywhere in data/home.ts");
    });
    it("no placeholder and nothing from the previous client reaches the page", () => {
      assert.doesNotMatch(text(html), /[[\]]/);
      assert.doesNotMatch(html, /—/);
      assert.doesNotMatch(text(html), OLD_BRAND);
      assert.doesNotMatch(JSON.stringify(HOME), OLD_BRAND);
    });
  });

  /* ── offer clock ────────────────────────────────────────────────────────── */

  describe("offer clock (data/offer.ts)", () => {
    it("no offer runs: the evergreen copy, the live lines", () => {
      assert.equal(OFFER, null);
      const s = offerState(new Date());
      assert.equal(s.active, false);
      assert.equal(s.line, "Takes about 45 seconds · Free application");
      assert.equal(s.closer.button, "Apply Now");
      assert.doesNotMatch(JSON.stringify(s), /\$/);
    });
    it("a sample offer: every line derived from endsAt and the discount, then evergreen at the deadline", () => {
      const end = new Date(SAMPLE_OFFER.endsAt).getTime();
      const on = offerState(new Date(end - 1), SAMPLE_OFFER);
      assert.equal(on.active, true);
      assert.equal(on.line, "Launch Week pricing ends Jan. 31st.");
      assert.equal(on.closer.body, "Apply by Jan. 31st, 11:59 PM Central time to lock in $500 off.");
      assert.equal(on.closer.headingEm, "This Is a Fit, for $500 Less.");
      const off = offerState(new Date(end), SAMPLE_OFFER);
      assert.equal(off.active, false);
      assert.equal(off.line, "Takes about 45 seconds · Free application");
    });
  });

  /* ── /confirmed ─────────────────────────────────────────────────────────── */

  describe("/confirmed (the pre-call page, and its /demo/confirmed alias)", () => {
    let html, main;
    before(async () => {
      const r = await get("/confirmed?lead_id=11111111-2222-4333-8444-555555555555&Invitee_email=someone%40example.com");
      assert.equal(r.status, 200);
      html = r.html;
      main = html.match(/<main[\s\S]*?<\/main>/)[0];
    });
    it("header band: the lockup, YOUR CALL, Your call is booked, the callout", () => {
      const head = html.match(/<header class="d-confirm-head[^"]*"[\s\S]*?<\/header>/)[0];
      assert.match(head, LOCKUP);
      assert.ok(head.includes(`<p class="d-label">YOUR CALL</p><h1 class="d-h1">Your call is booked.</h1>`));
      has(head, CONFIRMED.header.callout);
      assert.doesNotMatch(html, /data-video-slot/);
    });
    it("sections: seat, cover, faq, closer; the pending ones absent; numbered 01, 02, 03", () => {
      assert.deepEqual([...main.matchAll(/<section data-section="([^"]*)"/g)].map((m) => m[1]), ["seat", "cover", "faq", "closer"]);
      assert.deepEqual([...main.matchAll(/class="d-label">(\d\d) · /g)].map((m) => m[1]), ["01", "02", "03"]);
      has(main, "The invite comes from Channel Launch. If it isn't in your inbox, check spam and promotions.");
      for (const b of HOME.step2.bullets) has(main, b);
      has(main, "A member of the Channel Launch team, at the time you booked.");
    });
    it("no Apply CTA, no sticky bar, no form", () => {
      assert.doesNotMatch(html, /data-cta=|data-sticky-cta|iclosed-widget|<form/);
    });
    it("same footer as /, the query's personal data is not echoed, nothing from the previous client, noindex", async () => {
      const home = (await get("/")).html;
      assert.equal(html.match(FOOTER)[0], home.match(FOOTER)[0]);
      assert.doesNotMatch(html, /someone(@|%40)example\.com/);
      assert.doesNotMatch(text(html), OLD_BRAND);
      assert.doesNotMatch(JSON.stringify(CONFIRMED), OLD_BRAND);
      assert.doesNotMatch(text(html.replace(FOOTER, "")), /[$%[\]—]/);
      assert.match(html, NOINDEX);
    });
    it("tracking: the query is stripped before any tag loads, then PageView, ViewContent, Schedule as <lead_id>-Schedule, confirmed_view; never a Lead", () => {
      const src = readFileSync(new URL("../components/cream/ConfirmedTracking.tsx", import.meta.url), "utf8");
      const body = src.slice(src.indexOf("useEffect(() => {"));
      const at = (s) => { const i = body.indexOf(s); assert.ok(i >= 0, s); return i; };
      assert.ok(at("replaceState") < at("initPixels()"));
      assert.ok(at("initPixels()") < at("once(EVENTS.pageView)") && at("once(EVENTS.pageView)") < at("once(EVENTS.viewContent") && at("once(EVENTS.viewContent") < at("EVENTS.schedule,") && at("EVENTS.schedule,") < at("EVENTS.confirmedView,"));
      assert.ok(body.includes("{ eventId: `${leadId}-${EVENTS.schedule}` }"));
      assert.doesNotMatch(body, /EVENTS\.(lead|qualifiedLead)\b/);
    });
    it("/demo/confirmed serves the same page in place", async () => {
      const r = await fetch(`http://localhost:${PORT}/demo/confirmed`, { redirect: "manual" });
      assert.equal(r.status, 200);
      const alias = (await r.text()).replaceAll("<!-- -->", "");
      assert.equal(alias.match(/<main[\s\S]*?<\/main>/)[0], main);
    });
  });

  /* ── /thank-you ─────────────────────────────────────────────────────────── */

  describe("/thank-you (completed the iClosed form, did not book)", () => {
    let html;
    before(async () => {
      const r = await get("/thank-you?Invitee_email=someone%40example.com");
      assert.equal(r.status, 200);
      html = r.html;
    });
    it("header band and the While you wait card from data/thankyou.ts", () => {
      const head = html.match(/<header class="d-confirm-head[^"]*"[\s\S]*?<\/header>/)[0];
      assert.match(head, LOCKUP);
      has(head, THANKYOU.header.heading);
      has(head, THANKYOU.header.sub);
      has(html, THANKYOU.wait.phoneOn);
      assert.match(html, /<a href="\/#step1">Watch it again<\/a>/);
    });
    it("same footer as /, no form, no CTA, no personal data, nothing from the previous client, noindex", async () => {
      const home = (await get("/")).html;
      assert.equal(html.match(FOOTER)[0], home.match(FOOTER)[0]);
      assert.doesNotMatch(html, /data-cta=|iclosed-widget|someone(@|%40)example\.com/);
      assert.doesNotMatch(text(html), OLD_BRAND);
      assert.match(html, NOINDEX);
    });
    it("tracking: PageView + ViewContent only, after the query is stripped", () => {
      const src = readFileSync(new URL("../components/cream/ThankYouTracking.tsx", import.meta.url), "utf8");
      const body = src.slice(src.indexOf("useEffect(() => {"));
      const at = (s) => { const i = body.indexOf(s); assert.ok(i >= 0, s); return i; };
      assert.ok(at("replaceState") < at("initPixels()"));
      assert.equal((body.match(/once\(/g) ?? []).length, 2);
      assert.doesNotMatch(body, /EVENTS\.(lead|schedule|qualifiedLead|confirmedView)/);
    });
  });

  /* ── /bio ───────────────────────────────────────────────────────────────── */

  describe("/bio", () => {
    let html;
    before(async () => {
      const r = await get("/bio");
      assert.equal(r.status, 200);
      html = r.html;
    });
    it("nav lockup, the live headline, two Apply now buttons wired to the bio form", () => {
      assert.match(html, LOCKUP);
      assert.match(html, /We’ll Build &amp; Launch <span class="text-accent">Your YouTube Channel\.<\/span>/);
      assert.match(html, /id="bio-cta"/);
      assert.equal((html.match(/<button[^>]*>Apply now/g) ?? []).length, 2);
      for (const t of ["Plan", "Build", "Launch"]) assert.match(html, new RegExp(`<h3[^>]*>${t}</h3>`));
    });
    it("the Channel Launch footer, no video, nothing from the previous client, noindex", () => {
      assert.match(html, /href="\/legal\/privacy"/);
      assert.match(html, /href="\/legal\/earnings-disclaimer"/);
      has(html, "© 2026 Channel Launch LLC. All rights reserved.");
      assert.doesNotMatch(html, /vsl-frame|vidalytics|<video/i);
      assert.doesNotMatch(text(html), OLD_BRAND);
      assert.match(html, NOINDEX);
    });
  });

  it("/bio/thank-you: the lockup, no video, noindex", async () => {
    const { status, html } = await get("/bio/thank-you");
    assert.equal(status, 200);
    assert.match(html, LOCKUP);
    assert.doesNotMatch(text(html), OLD_BRAND);
    assert.match(html, NOINDEX);
  });

  /* ── legal ──────────────────────────────────────────────────────────────── */

  it("/legal/privacy, /legal/terms, /legal/earnings-disclaimer: the lockup, the title, the pending line (no invented text), the same footer, noindex", async () => {
    const home = (await get("/")).html;
    for (const [path, doc] of [["/legal/privacy", LEGAL.privacy], ["/legal/terms", LEGAL.terms], ["/legal/earnings-disclaimer", LEGAL.earnings]]) {
      const { status, html } = await get(path);
      assert.equal(status, 200, path);
      assert.match(html, LOCKUP, path);
      assert.ok(html.includes(`<h1 class="d-h1">${esc(doc.title)}</h1>`), path);
      if (doc.sections === null) assert.match(html, /<p data-pending="">/, path);
      assert.equal(html.match(FOOTER)[0], home.match(FOOTER)[0], path);
      assert.doesNotMatch(text(html), OLD_BRAND, path);
      assert.match(html, NOINDEX, path);
    }
  });

  it("the template's legal paths redirect to /legal/*", async () => {
    for (const [from, to] of [["/terms", "/legal/terms"], ["/privacy", "/legal/privacy"], ["/disclosures", "/legal/earnings-disclaimer"]]) {
      const r = await fetch(`http://localhost:${PORT}${from}`, { redirect: "manual" });
      assert.equal(r.status, 308, from);
      assert.equal(new URL(r.headers.get("location"), "http://x").pathname, to, from);
    }
  });

  it("retired routes: /demo and /webinar → 308 / with the query; the factsheet route is gone", async () => {
    for (const path of ["/demo", "/webinar", "/webinar/thank-you"]) {
      const r = await fetch(`http://localhost:${PORT}${path}?utm_source=meta&x=1`, { redirect: "manual" });
      assert.equal(r.status, 308, path);
      const to = new URL(r.headers.get("location"), "http://x");
      assert.equal(to.pathname, "/", path);
      assert.equal(to.search, "?utm_source=meta&x=1", path);
    }
    assert.equal((await fetch(`http://localhost:${PORT}/api/factsheet`)).status, 404);
    for (const gone of ["../private", "../app/api/factsheet", "../public/sawyer.jpg", "../public/team", "../public/room", "../public/avatars"]) {
      assert.equal(existsSync(new URL(gone, import.meta.url)), false, gone);
    }
  });

  it("/sitemap.xml lists only /; /robots.txt allows the site, closes /api/ and points at the sitemap", async () => {
    const sm = await get("/sitemap.xml");
    assert.deepEqual([...sm.html.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]), [`${ORIGIN}/`]);
    const rb = await get("/robots.txt");
    assert.match(rb.html, /Disallow: \/api\//);
    assert.ok(rb.html.includes(`Sitemap: ${ORIGIN}/sitemap.xml`));
  });

  /* ── icons and the share image ──────────────────────────────────────────── */

  describe("icons and the share image", () => {
    const abs = (p) => `${ORIGIN}${p}`.replace(/[.?]/g, "\\$&");
    it("/icon.png, /apple-icon.png and /opengraph-image are PNGs of the right size", async () => {
      for (const [path, w, h] of [["/icon.png", 256, 256], ["/apple-icon.png", 180, 180], ["/opengraph-image", 1200, 630]]) {
        const r = await fetch(`http://localhost:${PORT}${path}`);
        assert.equal(r.status, 200, path);
        assert.equal(r.headers.get("content-type"), "image/png", path);
        const png = Buffer.from(await r.arrayBuffer());
        assert.equal(png.subarray(1, 4).toString("latin1"), "PNG", path);
        assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w, h], path);
      }
    });
    it("/, /confirmed and /thank-you: icon, apple-touch-icon, og:image and twitter:image, absolute on NEXT_PUBLIC_SITE_URL", async () => {
      for (const path of ["/", "/confirmed", "/thank-you"]) {
        const { html } = await get(path);
        assert.match(html, /<link rel="icon" href="\/icon\.png[^"]*"/, `${path}: icon`);
        assert.match(html, /<link rel="apple-touch-icon" href="\/apple-icon\.png[^"]*"/, `${path}: apple icon`);
        assert.match(html, new RegExp(`<meta property="og:image" content="${abs("/opengraph-image")}[^"]*"`), `${path}: og:image`);
        assert.match(html, new RegExp(`<meta name="twitter:image" content="${abs("/opengraph-image")}[^"]*"`), `${path}: twitter:image`);
      }
    });
  });
});

describe("QualifiedLead (ending ref)", () => {
  const withEnding = (ref, extra = {}) =>
    submission({ ...extra, mutate: (d) => { d.form_response.ending = { id: "end1", ref }; extra.mutate?.(d); } });
  it("the qualified ending: QualifiedLead is decided, event_id <lead_id>-QualifiedLead", async () => {
    const r = await post(withEnding(QUALIFIED_REF));
    assert.equal(r.status, 200);
    assert.equal(r.json.form, "vsl");
    assert.equal(r.json.qualified_event_id, `${fixture.form_response.hidden.lead_id}-QualifiedLead`);
    assert.equal(r.json.event_id, fixture.form_response.hidden.event_id, "the Lead keeps its own id");
  });
  it("any other ending, or none: no QualifiedLead", async () => {
    assert.equal((await post(withEnding("ending_disqualified"))).json.qualified_event_id, null);
    assert.equal((await post(submission())).json.qualified_event_id, null);
  });
  it("no lead_id: falls back to tf_<token>-QualifiedLead", async () => {
    const r = await post(withEnding(QUALIFIED_REF, { hidden: { lead_id: "" }, mutate: (d) => { d.form_response.token = "tok_q"; } }));
    assert.equal(r.json.qualified_event_id, "tf_tok_q-QualifiedLead");
  });
  it("a partial that names the qualified ending is still a partial", async () => {
    const body = withEnding(QUALIFIED_REF, { mutate: (d) => { d.form_response.response_type = "partial"; } });
    assert.deepEqual((await post(body)).json, { ok: true, skipped: "partial", form: "vsl" });
  });
});

describe("partials, per form", () => {
  it("VSL partial is skipped with the form named", async () => {
    const body = submission({ mutate: (d) => { d.form_response.response_type = "partial"; } });
    assert.deepEqual((await post(body)).json, { ok: true, skipped: "partial", form: "vsl" });
  });
  it("bio partial is skipped with the form named", async () => {
    const body = bioSubmission({ mutate: (d) => { delete d.form_response.submitted_at; } });
    assert.deepEqual((await post(body)).json, { ok: true, skipped: "partial", form: "bio" });
  });
});

describe("Lead relay (Meta unconfigured: decided, not sent)", () => {
  it("VSL: 200, capi false with reason, hidden event_id carried, event_source_url from landing_path", async () => {
    const r = await post(submission());
    assert.equal(r.status, 200);
    assert.equal(r.json.ok, false);
    assert.equal(r.json.capi, false);
    assert.equal(r.json.reason, "missing config");
    assert.equal(r.json.form, "vsl");
    assert.equal(r.json.event_id, fixture.form_response.hidden.event_id);
    assert.equal(r.json.event_source_url, ORIGIN + fixture.form_response.hidden.landing_path);
  });
  it("bio: event_source_url is the forced /bio landing_path", async () => {
    const r = await post(bioSubmission({ hidden: { event_id: "bio-event-id-0001" } }));
    assert.equal(r.json.form, "bio");
    assert.equal(r.json.event_id, "bio-event-id-0001");
    assert.equal(r.json.event_source_url, `${ORIGIN}/bio`);
  });
  it("falls back to tf_<token> when the hidden event_id is missing", async () => {
    const r = await post(submission({ hidden: { event_id: "" }, mutate: (d) => { d.form_response.token = "tok_fallback"; } }));
    assert.equal(r.json.event_id, "tf_tok_fallback");
  });
  it("a landing_path that is not a path falls back to /", async () => {
    const r = await post(submission({ hidden: { landing_path: "javascript:alert(1)" } }));
    assert.equal(r.json.event_source_url, `${ORIGIN}/`);
  });
});
