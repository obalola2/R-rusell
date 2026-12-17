/**
 * HOME CONTENT, the one file to edit for / (the Channel Launch apply page).
 *
 * Every line of copy on / comes from here, except the closer and the line
 * under each Apply button, which come from data/offer.ts.
 *
 * PENDING COPY IS `null`. The rule the page follows, everywhere:
 *   · a block whose required copy is null is NOT rendered
 *   · a list item whose text is null is dropped
 *   · a section with nothing left to show is not rendered at all
 * So filling a null is all it takes to switch a block on, and nothing in
 * [BRACKETS] can reach the page: `npm run copy:check` (run before every build)
 * fails on any bracket or em dash in this file.
 *
 * What is still null is marked CONFIRM: Channel Launch has to supply or
 * approve a fact (or an asset) before the line can be written. Lines quoted
 * from channellaunch.co are marked LIVE. Everything else is a DRAFT written
 * from the live page and the VSL: it states no result, figure or deliverable,
 * but it still needs the client's sign-off before launch.
 *
 * Earnings rule: no income, view, subscriber or revenue figures, and no
 * promise of results, anywhere on the page. Results "are not typical and are
 * not a promise, projection, or guarantee of earnings" (the live disclaimer,
 * in the footer). The tests enforce no $ and no % in the copy.
 *
 * Section numbers: the `number` fields are the template's slot order. The
 * page prints its own 01, 02, 03... over the sections actually shown, so a
 * hidden section never leaves a gap.
 *
 * Plain data only: no imports, no env reads (the tests and
 * scripts/copy-check.mjs import this file directly).
 */

/**
 * A slide in the media carousel (components/cream/RoomCarousel.tsx). `src`
 * and `poster` are paths under /public/room.
 */
export type RoomMedia = {
  type: "image" | "video";
  src: string;
  /** Video only: the still shown before it plays. A clip without one shows a blank tile. */
  poster?: string;
  caption: string;
  alt: string;
  /** Image only: the file's own pixel size. */
  width?: number;
  height?: number;
  /** Optional: where the crop sits on a taller photo, 0 (top) to 100 (bottom). Default 50. */
  focusY?: number;
};

/** A student card renders only when quote, name, started, now AND video are all set. */
export type StudentCard = {
  quote: string | null;
  name: string | null;
  /** "Started: ..." */
  started: string | null;
  /** "Now: ..." Where they are with their channel. Never an earnings figure. */
  now: string | null;
  /** A path under /public/students, e.g. "/students/name.mp4". */
  video: string | null;
  poster: string | null;
};

/** A team card renders only when name AND photo are set. */
export type TeamMember = { role: string; name: string | null; photo: string | null; bio: string };

/**
 * `lead` is an optional first sentence that is still pending: the answer
 * prints "<lead> <a>" once it is set and just <a> until then.
 */
export type FaqItem = { q: string; a: string | null; lead?: string | null };

/** A stat tile. CONFIRM every figure with the client before adding one. */
export type StatTile = { value: string; label: string };

export const HOME = {
  /* ── <head> ────────────────────────────────────────────────────────────── */

  meta: {
    /** Printed after "Channel Launch | ". */
    title: "We'll build and launch your YouTube channel",
    description: "We'll build and launch your YouTube channel. Free application, takes about 45 seconds.",
  },

  /* ── hero ──────────────────────────────────────────────────────────────── */

  /** The row above the headline. The whole row is hidden while `count` is null. */
  social: {
    /** CONFIRM: a true count, e.g. how many channels launched. */
    count: null as string | null,
    sub: null as string | null,
    /** Square face crops under /public/avatars. Empty: tinted placeholder circles. */
    avatars: [] as { src: string; alt: string }[],
    placeholderAvatars: 5,
  },

  /** LIVE: the headline on channellaunch.co, the second line in gold. */
  hero: {
    lead: "We'll Build & Launch",
    em: "Your YouTube Channel.",
    /** The line under the headline. The live page has none. */
    sub: null as string | null,
  },

  /**
   * The tile strip under the headline. Hidden while empty. CONFIRM: only
   * facts the client can stand behind (never earnings, views or subscribers
   * as a promise).
   */
  stats: [] as StatTile[],

  /* ── step 1, the video ─────────────────────────────────────────────────── */

  step1: {
    pill: "STEP 1",
    /** DRAFT, from the VSL's opening line. */
    title: "Watch: If You Have a Good Job and Still Feel Stuck, This Video Is for You",
  },

  /** LIVE: the label on every Apply button except the closer's (data/offer.ts). */
  cta: "Apply Now",

  /* ── step 2, the application ───────────────────────────────────────────── */

  step2: {
    pill: "STEP 2",
    /** LIVE: "Let's see if this is a fit." */
    title: "Let's See If This Is a Fit.",
    /** LIVE: the line under the live page's Apply heading. */
    note: "Takes about 45 seconds · Free application",
    /** The two progress labels across the top of the card. The first is the active one. */
    progress: ["Fill out the form", "Book your call"],
    heading: "Channel Launch · Application",
    intro: "On your call, we'll cover:",
    /** DRAFT. CONFIRM what the call actually covers. */
    bullets: [
      "Where you're starting from, and what you want a YouTube channel to do for you",
      "How we'd build and launch your channel",
      "What it takes from you: the time, the work and the risks",
      "Whether you're a fit. We only take on channels we believe we can help.",
    ],
    /** Shown in the form column while the provider's env value is unset. */
    unsetNotice: "Applications open soon.",
    /** "<consentLead> Terms of Service and Privacy Policy." with both linked. */
    consentLead: "By entering your information, you consent to your data being saved under our",
  },

  /* ── 01 · the problem ──────────────────────────────────────────────────── */

  problem: {
    number: "01",
    label: "THE PROBLEM",
    /** DRAFT. */
    heading: "A Good Job and Still Stuck.",
    body: "You're doing well at work, and it still doesn't feel like enough. YouTube looks like a way to build something of your own, but starting a channel alone means months of guessing." as string | null,
    /** A card with no body is dropped. DRAFT. */
    cards: [
      {
        title: "Too many moving parts",
        body: "The niche, the scripts, filming, editing, thumbnails, titles, uploads. Each one is its own skill to learn." as string | null,
      },
      {
        title: "No time to figure it out",
        body: "You already have a full-time job. Learning all of it from scratch on nights and weekends is how most channels stall." as string | null,
      },
      {
        title: "Guessing what works",
        body: "A video flops and nobody tells you why. So you change everything, or nothing, and hope." as string | null,
      },
      {
        title: "Quitting before launch",
        body: "Most channels never get properly started. The plan stays a plan because there's nobody building it with you." as string | null,
      },
    ],
    /** The gold pull line. DRAFT. */
    pull: "The fix isn't another tutorial. It's a team that builds the channel and gets it launched.",
  },

  /* ── 02 · the team behind it (template slot: "the room") ───────────────── */

  room: {
    number: "02",
    label: "WHO BUILDS IT",
    /** DRAFT, from the live disclaimer: the results in the video come from channels the team operates. */
    heading: "Built by a Team That Runs",
    headingEm: "Its Own Channels.",
    /**
     * The token {cadence} prints `cadence` when that is set and disappears,
     * with the space before it, while it is null.
     */
    body: "The channels referenced on this page and in the video are operated by our team. The same team builds and launches yours. {cadence}" as string | null,
    /** CONFIRM: an optional extra sentence (how many channels, since when). */
    cadence: null as string | null,
    /**
     * Photos and short clips under /public/room. Empty: the media column is
     * not rendered and the copy spans the section. CONFIRM: screenshots or
     * clips the client approves (never earnings dashboards).
     */
    media: [] as RoomMedia[],
    captions: [] as (string | null)[],
    swipeLabel: "SWIPE FOR MORE",
    /** A null item is dropped. CONFIRM: what the team actually does for a client. */
    items: [null, null, null, null] as (string | null)[],
    /** The bold line under the list. Null: not rendered. DRAFT. */
    close: "You're not learning from people guessing. You're working with people who do this on their own channels." as string | null,
  },

  /* ── 03 · the process (dark band; template slot: "the Harvest Method") ── */

  harvest: {
    number: "03",
    label: "HOW IT WORKS",
    /** DRAFT, from the headline: build, then launch. */
    heading: "Plan. Build. Launch.",
    headingEm: "Your Channel, Done With You.",
    /** DRAFT. CONFIRM the detail of each stage (the three cards) with the client before launch. */
    body: "Three stages, from an idea to a live channel." as string | null,
    /** The three labels in the illustration. */
    seasons: ["PLAN", "BUILD", "LAUNCH"],
    /** The three cards are one set: they render only when ALL three bodies are filled. */
    cards: [
      {
        number: "01",
        title: "Plan",
        body: "We work out the channel with you: the niche, the angle, and who it's for." as string | null,
      },
      {
        number: "02",
        title: "Build",
        body: "We build the channel and its first videos, so it's ready before it goes live." as string | null,
      },
      {
        number: "03",
        title: "Launch",
        body: "We launch it and get it running. From there it takes your time and work to grow." as string | null,
      },
    ],
  },

  /* ── 04 · what's included ──────────────────────────────────────────────── */

  included: {
    number: "04",
    label: "WHAT'S INCLUDED",
    heading: "Everything It Takes to Launch.",
    body: null as string | null,
    /** A null item is dropped; the section is hidden while all are null. CONFIRM: the actual deliverables. */
    items: [null, null, null, null, null, null] as (string | null)[],
  },

  /* ── 05 · students (hidden until one card is complete) ─────────────────── */

  students: {
    number: "05",
    label: "CLIENTS",
    heading: "Real Clients.",
    headingEm: "Real Starting Points.",
    /** CONFIRM: quotes, names, starting points and videos, with the client's written approval. */
    cards: [
      { quote: null, name: null, started: null, now: null, video: null, poster: null },
      { quote: null, name: null, started: null, now: null, video: null, poster: null },
      { quote: null, name: null, started: null, now: null, video: null, poster: null },
    ] as StudentCard[],
    /** From the live earnings disclaimer. */
    disclaimer:
      "Results are not typical and are not a promise, projection, or guarantee of earnings. Building and operating a YouTube channel requires work, time, and carries risk.",
  },

  /* ── 06 · the founder (hidden while name is null) ──────────────────────── */

  mentor: {
    number: "06",
    label: "MEET THE FOUNDER",
    /**
     * A path under /public. The image is rendered only when that file exists
     * (checked at build); without it the quote block stands alone.
     */
    photo: null as string | null,
    photoAlt: "",
    /** The file's own pixel size. */
    photoWidth: 874,
    photoHeight: 1034,
    /** CONFIRM everything in this block: the founder's name, photo, quote and story. */
    quote: null as string | null,
    quoteBy: null as string | null,
    heading: null as string | null,
    headingEm: null as string | null,
    paragraphs: null as string[] | null,
    /** The bold paragraph. */
    strong: null as string | null,
    name: null as string | null,
    role: null as string | null,
  },

  /* ── the team (hidden until a member has a name and a photo) ───────────── */

  team: {
    label: "THE TEAM",
    heading: "Meet the Channel Launch Team.",
    body: null as string | null,
    /** CONFIRM: names, roles and photos under /public/team. */
    members: [] as TeamMember[],
  },

  /* ── 07 · is this for you? ─────────────────────────────────────────────── */

  selective: {
    number: "07",
    label: "IS THIS FOR YOU?",
    heading: "We're Selective.",
    headingEm: "Here's Why.",
    /** A card with no bullets is not rendered. DRAFT. */
    yes: {
      title: "This is for you if",
      items: [
        "You have a good job and still feel stuck",
        "You want a YouTube channel but don't have the time to figure it all out alone",
        "You'll put in the time and work it takes to run a channel",
      ] as (string | null)[],
    },
    no: {
      title: "This isn't for you if",
      items: [
        "You're looking for guaranteed income",
        "You want a get-rich-quick shortcut",
        "You're not willing to put in time and work",
      ] as (string | null)[],
    },
  },

  /* ── FAQ ───────────────────────────────────────────────────────────────── */

  faq: {
    heading: "Questions We Get Asked",
    /** An item with no answer is dropped. */
    items: [
      {
        q: "How long does the application take?",
        /** LIVE. */
        a: "About 45 seconds, and it's free.",
      },
      /** CONFIRM. */
      { q: "Do I need any YouTube experience?", a: null },
      /** CONFIRM. */
      { q: "Do I have to be on camera?", a: null },
      {
        q: "How much time does it take?",
        /** CONFIRM: the hours-per-week sentence. The answer prints without it until then. */
        lead: null,
        /** From the live earnings disclaimer. */
        a: "Building and operating a YouTube channel requires work and time from you.",
      },
      {
        q: "Will I make money?",
        /** From the live earnings disclaimer. */
        a: "There's no guarantee. Results are not typical and are not a promise, projection, or guarantee of earnings, and many factors outside our control affect them.",
      },
      {
        q: "What happens on the call?",
        /** DRAFT. */
        a: "We look at where you're starting from, walk through how we'd build and launch your channel, and give you an honest read on whether it's a fit.",
      },
      /** CONFIRM: guarantee and refund terms. Do not invent one. Hidden until then. */
      { q: "Is there a refund policy?", a: null },
    ] as FaqItem[],
  },

  /* ── closer (label, heading, body and button come from data/offer.ts) ──── */

  closer: {
    fine: "No pressure, no obligation. Results are not guaranteed.",
  },

  /* ── footer (every page but /bio) ──────────────────────────────────────── */

  /** LIVE: the footer of channellaunch.co, line for line. */
  footer: {
    links: [
      { label: "Privacy Policy", href: "/legal/privacy" },
      { label: "Terms of Service", href: "/legal/terms" },
      { label: "Earnings Disclaimer", href: "/legal/earnings-disclaimer" },
    ],
    /** Printed with "Earnings Disclaimer" linked at the end. */
    disclaimer:
      "Results referenced on this page and in the video are from channels operated by our team. They are not typical and are not a promise, projection, or guarantee of earnings. Building and operating a YouTube channel requires work, time, and carries risk, and many factors outside our control affect results. Read the full",
    disclaimerLink: { label: "Earnings Disclaimer", href: "/legal/earnings-disclaimer" },
    copyright: "© 2026 Channel Launch LLC. All rights reserved.",
    company: "Channel Launch LLC · 5900 Balcones Dr Ste 100, Austin, TX 78731 · (737) 677-5850",
    meta: "This site is not a part of the YouTube™, Google™, or Facebook™ websites, and is not endorsed by YouTube™, Google™, or Meta Platforms, Inc. YOUTUBE is a trademark of Google LLC.",
    supportLead: "Support:",
    supportEmail: "admin@channellaunch.co",
  },
};
