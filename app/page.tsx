import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import Analytics from "@/components/Analytics";
import VideoPlayer from "@/components/VideoPlayer";
import ApplicationForm from "@/components/cream/ApplicationForm";
import ApplyCta from "@/components/cream/ApplyCta";
import CreamTheme from "@/components/cream/CreamTheme";
import CreamWordmark from "@/components/cream/CreamWordmark";
import { Arrow } from "@/components/cream/HomeBlocks";
import SiteFooter from "@/components/cream/SiteFooter";
import { APPLY_ID, STEP1_ID } from "@/components/cream/ids";
import { APPLICATION_PROVIDER, BRAND, type HomeCtaSource } from "@/config/tracking";
import { HOME } from "@/data/home";
import { currentOffer } from "@/lib/offer-state";

// /: the Channel Launch apply page (components/cream/ holds the theme). ALL
// copy comes from data/home.ts; the line under each Apply button and the
// closer come from data/offer.ts through currentOffer(), evaluated on the
// server (the evergreen copy while no offer runs).
//
// Top to bottom: logo · social proof row · headline · stat tiles · Step 1 bar
// + video + CTA · Step 2 bar + application card (what the call covers | the
// application form, INLINE) · 01 the problem · 02 who builds it · 03 how it
// works (dark band) · 04 what's included · 05 clients · 06 the founder · the
// team · 07 is this for you · FAQ · closer (dark band) · footer, plus a sticky
// bar below 1024px. There, the section CTAs are hidden (showOn="desktop"):
// Step 1, the sticky bar and the closer carry the page.
//
// The founder block, team grid, client cards and FAQ list are shared with
// /confirmed (components/cream/HomeBlocks.tsx).
//
// PENDING COPY: anything null in data/home.ts is not rendered (a block
// without its required copy, a list item without its text, a section with
// nothing left). See the header of that file.
//
// Every Apply button only scrolls to the Step 2 form (#apply) and fires
// cta_click with its cta_source. Tracking spine: docs/TRACKING.md.
export const metadata: Metadata = {
  title: `${BRAND} | ${HOME.meta.title}`,
  description: HOME.meta.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${BRAND} | ${HOME.meta.title}`,
    description: HOME.meta.description,
    url: "/",
    siteName: BRAND,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

/**
 * A CTA with the offer line under it, centered. Used by Step 1 and every
 * section CTA. `showOn="desktop"` hides the whole block (button and line)
 * below 1024px, where the sticky bar is the one call to action between
 * Step 1 and the closer (cream.css).
 */
function CtaBlock({
  source,
  label,
  line,
  showOn = "all",
}: {
  source: HomeCtaSource;
  label: string;
  line: string;
  showOn?: "all" | "desktop";
}) {
  return (
    <div className="d-cta" data-show-on={showOn}>
      <ApplyCta source={source}>
        {label}
        <Arrow />
      </ApplyCta>
      <p data-offer-line="" className="d-cta-line">
        {line}
      </p>
    </div>
  );
}

export default async function HomePage() {
  const offer = await currentOffer();
  const { social, hero, stats, step1, step2 } = HOME;

  return (
    <CreamTheme>
      <Analytics content="vsl" />

      <main className="d-home">
        <div className="d-hero">
          <header className="d-topbar">
            <CreamWordmark />
          </header>
          <div className="d-wrap d-wrap--hero">
            {/* Social proof row. Hidden while its count is pending. */}
            {social.count ? (
            <div data-section="social" className="d-social">
              <div className="d-avatars" aria-hidden="true">
                {social.avatars.length > 0
                  ? social.avatars.map((a) => (
                      <Image key={a.src} src={a.src} alt="" width={96} height={96} sizes="26px" />
                    ))
                  : Array.from({ length: social.placeholderAvatars }, (_, i) => <span key={i} />)}
              </div>
              <div>
                <p className="d-social-count">{social.count}</p>
                {social.sub ? <p className="d-social-sub">{social.sub}</p> : null}
              </div>
            </div>
            ) : null}

            {/* Hero */}
            <h1 className="d-h1">
              {`${hero.lead} `}
              <em>{hero.em}</em>
            </h1>
            {hero.sub ? <p className="d-hero-sub">{hero.sub}</p> : null}

            {/* Stat tiles. Hidden while there are none. */}
            {stats.length > 0 ? (
              <dl data-section="stats" className="d-stats">
                {stats.map((s) => (
                  <div key={s.label}>
                    <dd className="d-stat-value">{s.value}</dd>
                    <dt className="d-stat-label">{s.label}</dt>
                  </div>
                ))}
              </dl>
            ) : null}

            {/* Step 1: the video */}
            <section id={STEP1_ID} data-section="step-1" className="d-step" aria-labelledby="step-1-title">
              <div className="d-stepbar">
                <span className="d-steppill">{step1.pill}</span>
                <h2 id="step-1-title" className="d-steptitle">
                  {step1.title}
                </h2>
              </div>
              <div className="d-video">
                <VideoPlayer video="vsl" />
              </div>
              <CtaBlock source="step1" label={HOME.cta} line={offer.line} />
            </section>

            {/* Step 2: the application, inline */}
            <section id={APPLY_ID} data-section="step-2" className="d-step d-step--apply" aria-labelledby="step-2-title">
              <div className="d-stepbar">
                <span className="d-steppill">{step2.pill}</span>
                <h2 id="step-2-title" className="d-steptitle">
                  {step2.title}
                </h2>
              </div>
              <p data-note="" className="d-step-note">
                {step2.note}
              </p>
              <div className="d-apply">
                <ol className="d-apply-progress">
                  {step2.progress.map((label, i) => (
                    <li key={label} aria-current={i === 0 ? "step" : undefined}>
                      {label}
                    </li>
                  ))}
                </ol>
                <div className="d-apply-body">
                  <div className="d-apply-info">
                    <h3>{step2.heading}</h3>
                    <p>{step2.intro}</p>
                    <ul>
                      {step2.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="d-apply-formcol">
                    <ApplicationForm provider={APPLICATION_PROVIDER} unsetNotice={step2.unsetNotice} />
                    <p data-consent="" className="d-consent">
                      {`${step2.consentLead} `}
                      <Link href="/legal/terms">Terms of Service</Link>
                      {" and "}
                      <Link href="/legal/privacy">Privacy Policy</Link>.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter compact />
    </CreamTheme>
  );
}
