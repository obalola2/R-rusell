/**
 * CONFIRMED CONTENT, the one file to edit for /confirmed (also served at
 * /demo/confirmed): the pre-call page iClosed sends an applicant to right
 * after they book.
 *
 * Only the copy that is /confirmed's own lives here. Everything the page
 * shares with / is read from data/home.ts by the page and is NOT repeated in
 * this file: the four call bullets (step2), the founder block, the team, the
 * included list, the student cards and the FAQ.
 *
 * Same rule as data/home.ts: a null is pending copy, and whatever depends on
 * it is not rendered. No em dashes, no brackets, no earnings figures. Plain
 * data only: no imports, no env reads.
 */

export type ConfirmedFaq = { q: string; a: string | null };
export type ConfirmedStep = { number: string; title: string; body: string };
export type ConfirmedCard = { title: string; body: string };
/** The guarantee block. The whole block is hidden while this is null. */
export type ConfirmedGuarantee = { label: string; heading: string; body: string };

export const CONFIRMED = {
  /* ── header (dark band) ──────────────────────────────────────────────── */

  header: {
    label: "YOUR CALL",
    heading: "Your call is booked.",
    sub: "Before you go, two minutes on what happens next.",
    /**
     * The video under the sub renders only when
     * NEXT_PUBLIC_VIDALYTICS_CONFIRMED_ID and the Vidalytics account id are
     * set. Unset: no slot at all, not a placeholder.
     */
    callout: "Your slot is held once you accept the calendar invite. Unaccepted slots may be released to the next applicant.",
  },

  /* ── 01 · confirm your seat ────────────────────────────────────────────── */

  seat: {
    number: "01",
    label: "CONFIRM YOUR SEAT",
    steps: [
      {
        number: "1",
        title: "Check your email",
        body: "The invite comes from Channel Launch. If it isn't in your inbox, check spam and promotions.",
      },
      {
        number: "2",
        title: "Accept the invite",
        body: "Click Yes so the time is blocked and reminders are set.",
      },
      {
        number: "3",
        title: "Be ready at the time",
        body: "A member of the team calls the number you gave us. Quiet room, phone on, questions written down.",
      },
    ] as ConfirmedStep[],
    /**
     * The title of iClosed's own call-details widget, shown under the steps
     * only when NEXT_PUBLIC_ICLOSED_CONFIRMATION_EMBED is "true".
     */
    embedTitle: "Your call details",
  },

  /* ── 02 · what we'll cover (intro and bullets: data/home.ts step2) ─────── */

  cover: {
    number: "02",
    label: "WHAT WE'LL COVER",
  },

  /**
   * The template's 03 (a factsheet download) and 04 (account control) are not
   * used for Channel Launch. The numbers below keep the template's order, so
   * the page renumbers nothing: 01, 02, 05...
   */

  /* ── 05 · who you'll learn from (the block itself: data/home.ts mentor, team) */

  mentor: {
    number: "05",
    label: "WHO YOU'LL WORK WITH",
  },

  /* ── 06 · what's included (label, heading, list: data/home.ts included) ── */

  included: {
    number: "06",
  },

  /* ── guarantee ─────────────────────────────────────────────────────────── */

  /** CONFIRM with Channel Launch: the guarantee and refund terms. Do not invent one. Hidden until then. */
  guarantee: null as ConfirmedGuarantee | null,

  /* ── 07 · students (label, heading, cards: data/home.ts students) ──────── */

  students: {
    number: "07",
  },

  /* ── 08 · questions before the call ────────────────────────────────────── */

  faq: {
    number: "08",
    label: "QUESTIONS BEFORE THE CALL",
    /**
     * These come first; the answered items of data/home.ts faq follow. An
     * item with no answer is dropped.
     */
    items: [
      {
        q: "Who will call me?",
        a: "A member of the Channel Launch team, at the time you booked.",
      },
      {
        q: "Is there a cost for the call?",
        /** CONFIRM. The live page says the application is free. */
        a: "No. The call is free and there's no obligation.",
      },
      {
        q: "What if I need to reschedule?",
        a: "Use the link in your confirmation email.",
      },
    ] as ConfirmedFaq[],
  },

  /* ── closer (dark band) ────────────────────────────────────────────────── */

  closer: {
    heading: "See you on the call.",
    body: "An honest look at where you're starting from, how we'd build and launch your channel, and whether it's a fit. No pressure. Results are not guaranteed.",
    line: "Looking forward to it.",
  },
};
