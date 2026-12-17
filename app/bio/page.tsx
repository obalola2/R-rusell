import type { Metadata } from "next";
import Analytics, { BIO_CTA_ID } from "@/components/Analytics";
import ApplyButton from "@/components/ApplyButton";
import Footer from "@/components/Footer";
import Wordmark from "@/components/Wordmark";
import { BRAND } from "@/config/tracking";

// /bio: the Instagram-bio landing. No video. Top to bottom: sticky nav ·
// hero · three stage cards (#how-it-works) · team strip (#team) · footer.
// The copy is a DRAFT from channellaunch.co and the VSL (no figures, no
// promises): confirm it with Channel Launch before the bio link goes live.
// Both "Apply now" buttons open the SEPARATE bio Typeform
// (NEXT_PUBLIC_TYPEFORM_ID_BIO) with cta_source forced to ig_bio and
// landing_path forced to /bio; cta_click says which button (cta_button:
// nav | hero) in its params only. Same tracking spine as /, minus every
// vsl_* event. ViewContent observes the hero CTA block. Never indexed.
export const metadata: Metadata = {
  title: `${BRAND} | Apply`,
  robots: { index: false, follow: false },
};

const FEATURES = [
  {
    title: "Plan",
    body: "We work out the channel with you: the niche, the angle, and who it's for.",
    icon: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </>
    ),
  },
  {
    title: "Build",
    body: "We build the channel and its first videos, so it's ready before it goes live.",
    icon: (
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="3" />
        <path d="m10 9 5 3-5 3Z" />
      </>
    ),
  },
  {
    title: "Launch",
    body: "We launch it and get it running. From there it takes your time and work to grow.",
    icon: (
      <>
        <path d="M7 17 17 7" />
        <path d="M9 7h8v8" />
        <path d="M4 20h16" />
      </>
    ),
  },
] as const;

export default function BioPage() {
  return (
    <>
      <Analytics content="bio" />

      <header className="site-nav">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between gap-4 px-4 sm:grid sm:grid-cols-[1fr_auto_1fr]">
          <Wordmark />
          <nav aria-label="Sections" className="hidden items-center gap-7 sm:flex">
            <a href="#how-it-works" className="nav-link focus-ring rounded-md">
              How it works
            </a>
            <a href="#team" className="nav-link focus-ring rounded-md">
              The team
            </a>
          </nav>
          <div className="flex justify-end">
            <ApplyButton form="bio" variant="outline" button="nav" />
          </div>
        </div>
      </header>

      <main className="relative flex-1">
        {/* 2. Hero */}
        <section className="relative overflow-hidden">
          <div className="hero-glow" aria-hidden="true" />
          <div className="relative mx-auto w-full max-w-[1120px] px-4 pt-14 pb-16 sm:pt-20 sm:pb-24">
            <div className="flex flex-col items-center text-center">
              <h1 className="font-display max-w-[20ch] text-[2.25rem] font-extrabold leading-[1.04] tracking-[-0.03em] text-text sm:text-[3rem] md:text-[3.75rem]">
                We&rsquo;ll Build &amp; Launch <span className="text-accent">Your YouTube Channel.</span>
              </h1>

              <p className="mt-6 max-w-[46ch] text-[1.0625rem] leading-relaxed text-muted sm:text-lg">
                Have a good job and still feel stuck? Apply below.
                <br />
                Takes about 45 seconds &middot; Free application
              </p>

              <div id={BIO_CTA_ID} className="mt-7 flex flex-col items-center">
                <ApplyButton form="bio" variant="pill" button="hero">
                  Apply now
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </ApplyButton>
              </div>
            </div>
          </div>
        </section>

        {/* 3. How it works */}
        <section id="how-it-works" className="anchor-section mx-auto w-full max-w-[1120px] px-4 pb-16 sm:pb-24">
          <h2 className="sr-only">How it works</h2>
          <div className="grid gap-4 md:grid-cols-3 md:gap-5">
            {FEATURES.map((f) => (
              <article key={f.title} className="feature-card">
                <div aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--accent-soft)] text-accent">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    {f.icon}
                  </svg>
                </div>
                <h3 className="font-display mt-5 text-lg font-bold leading-snug tracking-[-0.01em] text-text">{f.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{f.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 4. Team strip */}
        <section id="team" className="anchor-section hq-strip border-y border-line">
          <div className="mx-auto flex w-full max-w-[720px] flex-col items-center gap-4 px-4 py-14 text-center sm:py-20">
            <p className="flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-accent">
                <path d="M12 22s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              Channel Launch &middot; Austin, Texas
            </p>
            <p className="font-display max-w-[30ch] text-2xl font-bold leading-snug tracking-[-0.015em] text-text sm:text-[2rem]">
              Built by a team that runs its own channels.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
