import { ImageResponse } from "next/og";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Load a Google font as TTF for the image renderer (falls back to the built-in font if offline). */
async function googleFont(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

const CHIPS = [
  { label: "Milk · today", bg: "#FF6B57" },
  { label: "Spinach · 3 days", bg: "#FFC93C" },
  { label: "Eggs · 2 weeks", bg: "#5ED6A9" },
];

export default async function Image() {
  const [display, body] = await Promise.all([googleFont("Cormorant Garamond", 700), googleFont("Montserrat", 600)]);
  const fonts = [
    ...(display ? [{ name: "Cormorant", data: display, weight: 700 as const, style: "normal" as const }] : []),
    ...(body ? [{ name: "Montserrat", data: body, weight: 600 as const, style: "normal" as const }] : []),
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          overflow: "hidden",
          padding: 72,
          background: "#FFF6E5",
          color: "#2B2240",
          fontFamily: body ? "Montserrat" : undefined,
        }}
      >
        {/* soft color blobs */}
        <div style={{ position: "absolute", right: -120, top: -120, width: 520, height: 520, borderRadius: 9999, background: "#B48CFF", opacity: 0.35, display: "flex" }} />
        <div style={{ position: "absolute", right: 160, bottom: -200, width: 420, height: 420, borderRadius: 9999, background: "#4DB8FF", opacity: 0.25, display: "flex" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 84, height: 84, borderRadius: 26, background: "#5ED6A9", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#2B2240" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </div>
          <div style={{ fontSize: 52, fontWeight: 700, fontFamily: display ? "Cormorant" : undefined }}>{SITE_NAME}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 820 }}>
          <div style={{ fontSize: 104, lineHeight: 1, fontWeight: 700, fontFamily: display ? "Cormorant" : undefined }}>{SITE_TAGLINE}</div>
          <div style={{ fontSize: 30, lineHeight: 1.35, color: "#5A5070" }}>{SITE_DESCRIPTION}</div>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {CHIPS.map((c) => (
            <div key={c.label} style={{ display: "flex", padding: "14px 28px", borderRadius: 9999, background: c.bg, fontSize: 26, fontWeight: 600 }}>
              {c.label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
