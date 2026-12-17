import type { Metadata, Viewport } from "next";
import LegalPage from "@/components/LegalPage";
import { BRAND } from "@/config/tracking";
import { LEGAL } from "@/data/legal";

// /legal/earnings-disclaimer: copy in data/legal.ts. PageView only, noindex.
export const metadata: Metadata = {
  title: `${LEGAL.earnings.title} | ${BRAND}`,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function EarningsPage() {
  return <LegalPage doc={LEGAL.earnings} />;
}
