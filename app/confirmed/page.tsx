import type { Metadata, Viewport } from "next";
import VideoPlayer from "@/components/VideoPlayer";
import ConfirmedTracking from "@/components/cream/ConfirmedTracking";
import CreamTheme from "@/components/cream/CreamTheme";
import CreamWordmark from "@/components/cream/CreamWordmark";
import { FaqList, MentorBlock, StudentCards, TeamGrid, answeredFaq, completeStudentCards, filled, shownTeamMembers } from "@/components/cream/HomeBlocks";
import SiteFooter from "@/components/cream/SiteFooter";
import { BRAND, VENDORS } from "@/config/tracking";
import { CONFIRMED } from "@/data/confirmed";
import { HOME } from "@/data/home";

// /confirmed (also served at /demo/confirmed, a rewrite in next.config.ts):
// the pre-call page iClosed redirects an applicant to right after they book.
// Same shell and footer as /. The page's own copy is data/confirmed.ts;
// everything it shares with / (the four call bullets, the founder block, the
// team, the included list, the client cards, the FAQ) is read from
// data/home.ts through components/cream/HomeBlocks.tsx, never copied.
//
// Top to bottom: header band (label, h1, sub, video, callout) · 01 confirm
// your seat · 02 what we'll cover · 05 who you'll work with · 06 what's
// included · guarantee · 07 clients · 08 questions before the call · closer
// (dark band) · footer.
//
// GATED, each absent (never a placeholder) until its switch is on:
//   the header video   NEXT_PUBLIC_VIDALYTICS_CONFIRMED_ID + an account id
//   05 who you'll ...  data/home.ts mentor.name, or a team member with a photo
//   06 what's included data/home.ts included has an item
//   guarantee          data/confirmed.ts `guarantee` is non-null
//   07 clients         data/home.ts students has a complete card
// Sections are numbered in the order shown, so a hidden one leaves no gap.
//
// No Apply CTA and no sticky bar: the visitor has already booked.
//
// The redirect's query string carries the invitee's name, email and phone
// next to our own params. components/cream/ConfirmedTracking.tsx reads
// lead_id / event_id / fbc / fbp, strips the query from the URL and only then
// loads any tag: PageView + ViewContent (content_name "confirmed"), the
// browser Schedule (`<lead_id>-Schedule`) and GA4 `confirmed_view`. NO Lead.
// It also renders iClosed's own call-details widget under the three steps
// when NEXT_PUBLIC_ICLOSED_CONFIRMATION_EMBED is "true". The header video is
// mounted untracked: no vsl_play / vsl_watch_* from this page. Never indexed;
// the canonical is /confirmed, so the /demo/confirmed alias is never treated
// as a second page.
export const metadata: Metadata = {
  title: `Your call is booked | ${BRAND}`,
  robots: { index: false, follow: false },
  alternates: { canonical: "/confirmed" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

type SectionKey = "seat" | "cover" | "mentor" | "included" | "students" | "faq";

export default function ConfirmedPage() {
  const { header, seat, cover, mentor, guarantee, faq, closer } = CONFIRMED;

  const hasVideo = Boolean(VENDORS.vidalyticsConfirmedEmbedId && VENDORS.vidalyticsConfirmedAccountId);
  const hasMentor = HOME.mentor.name !== null;
  const includedItems = filled(HOME.included.items);
  const studentCards = completeStudentCards();
  const teamMembers = shownTeamMembers();
  const faqItems = [...faq.items.filter((i): i is { q: string; a: string } => i.a !== null), ...answeredFaq()];

  // Cream and panel alternate down the sections that are actually on the page.
  const shown: SectionKey[] = (
    [
      ["seat", true],
      ["cover", true],
      ["mentor", hasMentor || teamMembers.length > 0],
      ["included", includedItems.length > 0],
      ["students", studentCards.length > 0],
      ["faq", faqItems.length > 0],
    ] as [SectionKey, boolean][]
  )
    .filter(([, on]) => on)
    .map(([key]) => key);
  // Numbered in the order shown, so a hidden section leaves no gap.
  const num = (key: SectionKey) => String(shown.indexOf(key) + 1).padStart(2, "0");
  const tone = (key: SectionKey) => {
    const i = shown.indexOf(key);
    return `d-section${i % 2 === 1 ? " d-section--band" : ""}${i === 0 ? " d-section--flush" : ""}`;
  };

  return (
    <CreamTheme>
      <header className="d-confirm-head d-prep-head">
        <div className="d-wrap">
          <CreamWordmark />
          <p className="d-label">{header.label}</p>
          <h1 className="d-h1">{header.heading}</h1>
          <p className="d-confirm-sub">{header.sub}</p>
          {hasVideo ? (
            <div data-video-slot="" className="d-prep-video">
              <VideoPlayer video="confirmed" tracked={false} />
            </div>
          ) : null}
          <p data-callout="" className="d-prep-callout">
            {header.callout}
          </p>
        </div>
      </header>

      <main className="d-home d-prep">
        {/* 01 · Confirm your seat */}
        <section data-section="seat" className={tone("seat")} aria-labelledby="seat-title">
          <div className="d-wrap">
            <h2 id="seat-title" className="d-label">{`${num("seat")} · ${seat.label}`}</h2>
            <ol className="d-cards d-cards--3 d-prep-steps">
              {seat.steps.map((s) => (
                <li key={s.number} className="d-card">
                  <span className="d-prep-number" aria-hidden="true">
                    {s.number}
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
            <ConfirmedTracking embedTitle={seat.embedTitle} />
          </div>
        </section>

        {/* 02 · What we'll cover: the four Step 2 bullets from / */}
        <section data-section="cover" className={tone("cover")} aria-labelledby="cover-title">
          <div className="d-wrap">
            <h2 id="cover-title" className="d-label">{`${num("cover")} · ${cover.label}`}</h2>
            <p className="d-lede">{HOME.step2.intro}</p>
            <ul className="d-dashlist">
              {HOME.step2.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* 05 · Who you'll work with: the founder block from /, then the team. Hidden while both are pending. */}
        {shown.includes("mentor") ? (
        <section data-section="mentor" className={tone("mentor")}>
          <div className="d-wrap">
            <p className="d-label">{`${num("mentor")} · ${mentor.label}`}</p>
            {hasMentor ? <MentorBlock /> : null}
            {teamMembers.length > 0 ? (
              <div data-team="" className="d-prep-team">
                <p className="d-label">{HOME.team.label}</p>
                <h3 className="d-h2">{HOME.team.heading}</h3>
                {HOME.team.body ? <p className="d-lede">{HOME.team.body}</p> : null}
                <TeamGrid members={teamMembers} />
              </div>
            ) : null}
          </div>
        </section>
        ) : null}

        {/* 06 · What's included */}
        {includedItems.length > 0 ? (
          <section data-section="included" className={tone("included")}>
            <div className="d-wrap">
              <p className="d-label">{`${num("included")} · ${HOME.included.label}`}</p>
              <h2 className="d-h2">{HOME.included.heading}</h2>
              <ul className="d-dashlist">
                {includedItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {/* Guarantee. Hidden until data/confirmed.ts has the terms. */}
        {guarantee ? (
          <section data-section="guarantee" className="d-guarantee-wrap">
            <div className="d-wrap">
              <div className="d-guarantee d-guarantee--plain">
                <div className="d-guarantee-body">
                  <p className="d-label">{guarantee.label}</p>
                  <h2>{guarantee.heading}</h2>
                  <p>{guarantee.body}</p>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {/* 07 · Students. Hidden until at least one card is complete. */}
        {studentCards.length > 0 ? (
          <section data-section="students" className={tone("students")}>
            <div className="d-wrap">
              <p className="d-label">{`${num("students")} · ${HOME.students.label}`}</p>
              <h2 className="d-h2">
                {`${HOME.students.heading} `}
                <em>{HOME.students.headingEm}</em>
              </h2>
              <StudentCards cards={studentCards} />
            </div>
          </section>
        ) : null}

        {/* 08 · Questions before the call: ours first, then the answered ones from / */}
        {faqItems.length > 0 ? (
          <section data-section="faq" className={tone("faq")} aria-labelledby="faq-title">
            <div className="d-wrap">
              <h2 id="faq-title" className="d-label">{`${num("faq")} · ${faq.label}`}</h2>
              <FaqList items={faqItems} />
            </div>
          </section>
        ) : null}

        {/* Closer (dark band). No button: the call is already booked. */}
        <section data-section="closer" className="d-band">
          <div className="d-wrap">
            <h2 className="d-h2">{closer.heading}</h2>
            <p className="d-band-body">{closer.body}</p>
            <p data-closing="" className="d-prep-signoff">
              {closer.line}
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </CreamTheme>
  );
}
