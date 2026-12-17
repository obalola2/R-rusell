import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // /demo was the private-walkthrough page; / replaced it. /webinar and its
  // thank-you page are retired too. Permanent (308), and Next passes the query
  // string through, so UTMs and fbclid survive.
  async redirects() {
    return [
      { source: "/demo", destination: "/", permanent: true },
      { source: "/demo/thank-you", destination: "/thank-you", permanent: true },
      { source: "/webinar", destination: "/", permanent: true },
      { source: "/webinar/thank-you", destination: "/", permanent: true },
      // The template's legal pages moved to /legal/*, the paths channellaunch.co uses.
      { source: "/terms", destination: "/legal/terms", permanent: true },
      { source: "/privacy", destination: "/legal/privacy", permanent: true },
      { source: "/disclosures", destination: "/legal/earnings-disclaimer", permanent: true },
      { source: "/legal", destination: "/legal/terms", permanent: false },
    ];
  },
  // /demo/confirmed is an alias of /confirmed: same page, served in place.
  async rewrites() {
    return [{ source: "/demo/confirmed", destination: "/confirmed" }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
