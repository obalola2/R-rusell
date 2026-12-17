/**
 * THE OFFER CLOCK, the one file to edit for a time-limited offer.
 *
 * Every offer line on / (the line under each Apply button, the FAQ CTA line
 * and the closer) is DERIVED from here. While no offer runs (`offer` is
 * null), the page shows the `evergreen` copy. To run one, set `offer`: the
 * page swaps to the offer copy, and back to evergreen at `endsAt`, with no
 * deploy (evaluated on the server, lib/offer-state.ts, a one-minute cache).
 *
 * `endsAt` carries its own UTC offset. Austin is on Central time: -06:00 in
 * winter, -05:00 while daylight saving time is on.
 *
 * Plain data and pure functions only: no imports, no env reads (the tests and
 * scripts/copy-check.mjs import this file directly). No em dashes.
 */

export type Offer = {
  name: string;
  /** Whole US dollars off. A price, never an earnings figure. */
  discount: number;
  endsAt: string;
  /** Used only to print the deadline in the timezone it was set in. */
  timeZone: string;
  timeZoneLabel: string;
  /** Optional extra sentence after the closer's deadline line. */
  bonus: string | null;
};

/** The copy shown whenever no offer is running. LIVE lines from channellaunch.co. */
export const EVERGREEN = {
  label: "APPLY",
  heading: "Let's See If",
  headingEm: "This Is a Fit.",
  /** LIVE. */
  line: "Takes about 45 seconds · Free application",
  /** LIVE. */
  button: "Apply Now",
};

/**
 * No offer is running. CONFIRM with Channel Launch before setting one, e.g.
 * { name: "Launch Week", discount: 500, endsAt: "2027-01-31T23:59:00-06:00",
 *   timeZone: "America/Chicago", timeZoneLabel: "Central time", bonus: null }
 */
export const OFFER: Offer | null = null;

/** A sample offer, used by the tests and copy:check to check the offer wording. */
export const SAMPLE_OFFER: Offer = {
  name: "Launch Week",
  discount: 500,
  endsAt: "2027-01-31T23:59:00-06:00",
  timeZone: "America/Chicago",
  timeZoneLabel: "Central time",
  bonus: null,
};

export type OfferState = {
  /** True while an offer runs. */
  active: boolean;
  /** The line under every CTA. */
  line: string;
  /** The line under the FAQ CTA: the offer line plus the risk line. */
  faqLine: string;
  closer: {
    label: string;
    heading: string;
    headingEm: string;
    /** The paragraph under the heading. */
    body: string;
    button: string;
  };
};

const ORDINAL_RULES = new Intl.PluralRules("en-US", { type: "ordinal" });
const ORDINAL_SUFFIX: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };

function parts(date: Date, timeZone: string): Record<string, string> {
  const out: Record<string, string> = {};
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  for (const p of fmt.formatToParts(date)) out[p.type] = p.value;
  return out;
}

/** "Jan. 31st". May is the one month whose short form is the whole name. */
export function offerEndDate(offer: Offer): string {
  const p = parts(new Date(offer.endsAt), offer.timeZone);
  const day = Number(p.day);
  const month = p.month === "May" ? p.month : `${p.month}.`;
  return `${month} ${day}${ORDINAL_SUFFIX[ORDINAL_RULES.select(day)] ?? "th"}`;
}

/** "11:59 PM". */
export function offerEndTime(offer: Offer): string {
  const p = parts(new Date(offer.endsAt), offer.timeZone);
  return `${p.hour}:${p.minute} ${p.dayPeriod}`;
}

/** "$500". */
export function offerDiscount(offer: Offer): string {
  return `$${offer.discount.toLocaleString("en-US")}`;
}

const RISK = "Results are not guaranteed.";

/** Every offer-dependent string on /, for the moment `now`. */
export function offerState(now: Date, offer: Offer | null = OFFER): OfferState {
  const active = offer !== null && now.getTime() < new Date(offer.endsAt).getTime();

  if (!offer || !active) {
    const e = EVERGREEN;
    return {
      active: false,
      line: e.line,
      faqLine: `${e.line}. ${RISK}`,
      closer: { label: e.label, heading: e.heading, headingEm: e.headingEm, body: e.line, button: e.button },
    };
  }

  const date = offerEndDate(offer);
  const amount = offerDiscount(offer);
  const line = `${offer.name} pricing ends ${date}.`;
  const deadline = `Apply by ${date}, ${offerEndTime(offer)} ${offer.timeZoneLabel} to lock in ${amount} off.`;
  return {
    active,
    line,
    faqLine: `${line} ${RISK}`,
    closer: {
      label: `${offer.name.toUpperCase()} · APPLY`,
      heading: EVERGREEN.heading,
      headingEm: `${EVERGREEN.headingEm.replace(/\.$/, "")}, for ${amount} Less.`,
      body: offer.bonus ? `${deadline} ${offer.bonus}` : deadline,
      button: `Apply Before ${offer.name} Pricing Ends`,
    },
  };
}
