import localFont from "next/font/local";

// Channel Launch type, self-hosted (assets/fonts, SIL Open Font License):
// Archivo for the heavy display headings, Inter for body copy. Local files,
// so the build never has to reach Google Fonts.

/** Display: headlines, section headings, stat values, the wordmark. */
export const display = localFont({
  src: [
    { path: "../assets/fonts/archivo-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../assets/fonts/archivo-latin-800-normal.woff2", weight: "800", style: "normal" },
    { path: "../assets/fonts/archivo-latin-900-normal.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-archivo",
  display: "swap",
  fallback: ["Arial Black", "Helvetica Neue", "Arial", "sans-serif"],
});

/** Body copy. */
export const sans = localFont({
  src: [
    { path: "../assets/fonts/inter-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/inter-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../assets/fonts/inter-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../assets/fonts/inter-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});
