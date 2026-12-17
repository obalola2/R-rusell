import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The share image for every route (/, /confirmed, /thank-you inherit it from
// the root segment; metadataBase in app/layout.tsx makes its URL absolute).
// Black, the CL mark and lockup, the headline in Archivo with the second line
// in gold, one small line. No figures. Fonts and the mark are read once at
// module scope, so the image is generated at build.
export const alt = "Channel Launch: We'll build and launch your YouTube channel.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const LINE_1 = "We'll Build & Launch";
const LINE_2 = "Your YouTube Channel.";
const SMALL = "Free application · Takes about 45 seconds";

const font = (file: string) => readFile(join(process.cwd(), "assets", "fonts", file));
const [archivo, interMedium, mark] = await Promise.all([
  font("archivo-latin-800-normal.woff"),
  font("inter-latin-500-normal.woff"),
  readFile(join(process.cwd(), "public", "brand", "logo-mark-512.png")),
]);
const markSrc = `data:image/png;base64,${mark.toString("base64")}`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 84px",
          background: "radial-gradient(ellipse 80% 70% at 50% 0%, #2a1f08 0%, #000000 70%)",
          color: "#FFFFFF",
          borderBottom: "12px solid #F2B33D",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <img src={markSrc} width={76} height={76} alt="" />
          <div style={{ display: "flex", marginLeft: 22, fontFamily: "Archivo", fontWeight: 800, fontSize: 30, letterSpacing: "0.28em" }}>
            CHANNEL<span style={{ marginLeft: 14, color: "#F2B33D" }}>LAUNCH</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Archivo", fontWeight: 800, fontSize: 88, lineHeight: 1.02, letterSpacing: "-0.03em" }}>
          <div style={{ display: "flex" }}>{LINE_1}</div>
          <div style={{ display: "flex", color: "#F6C453" }}>{LINE_2}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontFamily: "Inter", fontWeight: 500, fontSize: 26, letterSpacing: "0.02em", color: "#A3A3A3" }}>
          <div style={{ width: 44, height: 3, marginRight: 20, background: "#F2B33D" }} />
          {SMALL}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Archivo", data: archivo, style: "normal", weight: 800 },
        { name: "Inter", data: interMedium, style: "normal", weight: 500 },
      ],
    }
  );
}
