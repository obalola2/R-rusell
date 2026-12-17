import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND } from "@/config/tracking";
import { HOME } from "@/data/home";
import { display, sans } from "@/lib/fonts";
import { siteUrl } from "@/lib/site-url";

// Site-wide defaults, taken from the home page. Every other route sets its own
// title; / also sets its canonical (app/page.tsx).
const TITLE = `${BRAND} | ${HOME.meta.title}`;
const DESCRIPTION = HOME.meta.description;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: BRAND,
    type: "website",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID ?? "";
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        {gtmId ? (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        ) : null}
        {children}
      </body>
    </html>
  );
}
