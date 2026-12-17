/**
 * LEGAL CONTENT, the one file to edit for /legal/privacy, /legal/terms and
 * /legal/earnings-disclaimer (the three links in the footer, at the same paths
 * as on channellaunch.co).
 *
 * The full documents are Channel Launch's own and have to come from them (or
 * their lawyer): paste each one in as its sections. A page whose `sections` is
 * null prints its `pending` paragraph and the support address instead, never
 * invented legal text. `intro` is printed above the sections when set.
 *
 * Same rules as data/home.ts: no em dashes, no brackets. Plain data only.
 */

export type LegalSection = { heading: string; paragraphs: string[] };

export type LegalDoc = {
  title: string;
  /** "Last updated <updated>". Null: the line is not printed. */
  updated: string | null;
  intro: string | null;
  /** CONFIRM: the client's full text. Null: the pending paragraph is printed instead. */
  sections: LegalSection[] | null;
  pending: string;
};

const PENDING = "The full text of this page is being updated. For a copy, or with any question about it, email us at";

export const LEGAL = {
  privacy: {
    title: "Privacy Policy",
    updated: null,
    intro: null,
    sections: null,
    pending: PENDING,
  },
  terms: {
    title: "Terms of Service",
    updated: null,
    intro: null,
    sections: null,
    pending: PENDING,
  },
  earnings: {
    title: "Earnings Disclaimer",
    updated: null,
    /** LIVE: the disclaimer printed in the footer of channellaunch.co, until the full text is pasted in. */
    intro:
      "Results referenced on this site and in our videos are from channels operated by our team. They are not typical and are not a promise, projection, or guarantee of earnings. Building and operating a YouTube channel requires work, time, and carries risk, and many factors outside our control affect results.",
    sections: null,
    pending: PENDING,
  },
} satisfies Record<string, LegalDoc>;
