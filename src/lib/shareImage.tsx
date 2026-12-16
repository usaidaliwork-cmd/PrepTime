import { ImageResponse } from "next/og";

/** Link-preview images (Facebook, WhatsApp, X): 1200 × 630, the size they all use. */
export const shareImageSize = { width: 1200, height: 630 };

/** A branded preview card. Plain shapes and the default font only, so it builds anywhere. */
export function shareImage({ kicker, headline, points }: { kicker: string; headline: string; points: string[] }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #064e3b 0%, #047857 55%, #059669 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 16,
              background: "white",
              color: "#065f46",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            PT
          </div>
          <div style={{ fontSize: 40, fontWeight: 700 }}>Preptime</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 28, fontWeight: 600, color: "#a7f3d0", textTransform: "uppercase", letterSpacing: 2 }}>{kicker}</div>
          <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.08, maxWidth: 1000 }}>{headline}</div>
          <div style={{ display: "flex", gap: 14, marginTop: 10 }}>
            {points.map((p) => (
              <div key={p} style={{ fontSize: 26, padding: "8px 20px", borderRadius: 999, background: "rgba(255,255,255,0.16)" }}>
                {p}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#d1fae5" }}>
          <div>preptime.pk</div>
          <div>Independent practice site · Free until Aug 2027</div>
        </div>
      </div>
    ),
    shareImageSize,
  );
}
