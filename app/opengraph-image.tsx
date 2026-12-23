import { ImageResponse } from "next/og";

// The preview picture when someone shares motormind.nz in a chat or group.
// Shared checks (/c/<id>) have their own.
export const alt = "Motormind: is this car worth your money?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Brand tokens, restated because the OG renderer has no Tailwind
const CARBON = "#0b151b";
const INK = "#e6f1f4";
const INK_MUTED = "#a4bac3";
const GLOW = "#a9d8ff";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: CARBON,
          padding: 64,
          borderTop: `6px solid ${GLOW}`,
        }}
      >
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>
          <span style={{ color: INK }}>MOTOR</span>
          <span style={{ color: GLOW }}>MIND</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ fontSize: 92, fontWeight: 800, color: INK, lineHeight: 1.05 }}>
            Is this car worth your money?
          </div>
          <div style={{ fontSize: 36, color: INK_MUTED, lineHeight: 1.35 }}>
            Paste a Trade Me or Facebook listing. Get the red flags, a price check and what to ask the seller.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34 }}>
          <span style={{ color: GLOW }}>Free, no sign-up</span>
          <span style={{ color: INK_MUTED }}>motormind.nz</span>
        </div>
      </div>
    ),
    size
  );
}
