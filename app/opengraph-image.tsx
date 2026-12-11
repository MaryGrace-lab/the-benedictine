import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SCHOOL_INFO } from "@/lib/school-info";

export const alt = `${SCHOOL_INFO.name} — ${SCHOOL_INFO.tagline}, ${SCHOOL_INFO.address.city}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const logoBuffer = await readFile(join(process.cwd(), "public/logo.png"));
  const logoDataUri = `data:image/png;base64,${logoBuffer.toString("base64")}`;
  const locationLine = `${SCHOOL_INFO.address.city}, ${SCHOOL_INFO.address.state}, ${SCHOOL_INFO.address.country}`;
  const mottoLine = `Motto: ${SCHOOL_INFO.motto}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background:
            "linear-gradient(135deg, #270F01 0%, #3D1902 58%, #5A280A 100%)",
          color: "#FAF7F2",
          fontFamily: "Georgia, serif",
          position: "relative",
        }}
      >
        {/* Subtle gold accent border */}
        <div
          style={{
            position: "absolute",
            inset: "22px",
            border: "2px solid rgba(212, 175, 55, 0.45)",
            borderRadius: "20px",
            display: "flex",
          }}
        />

        {/* Top Bar: Crest + Tagline */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "24px",
          }}
        >
          <div
            style={{
              width: "96px",
              height: "96px",
              borderRadius: "20px",
              background: "#FAF7F2",
              padding: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid #D4AF37",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoDataUri}
              alt={SCHOOL_INFO.name}
              width={80}
              height={80}
              style={{ objectFit: "contain" }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div
              style={{
                display: "flex",
                fontSize: "20px",
                letterSpacing: "4px",
                textTransform: "uppercase",
                color: "#D4AF37",
                fontFamily: "sans-serif",
                fontWeight: 700,
              }}
            >
              {SCHOOL_INFO.tagline}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "20px",
                color: "rgba(250, 247, 242, 0.8)",
                fontFamily: "sans-serif",
              }}
            >
              {locationLine}
            </div>
          </div>
        </div>

        {/* Main Title */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "68px",
              fontWeight: 700,
              lineHeight: 1.08,
              color: "#FAF7F2",
            }}
          >
            {SCHOOL_INFO.name}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              lineHeight: 1.35,
              color: "rgba(250, 247, 242, 0.88)",
              fontFamily: "sans-serif",
              maxWidth: "960px",
            }}
          >
            Pre-Nursery, Nursery, Primary &amp; Secondary Education — Academic
            Excellence, Moral Values &amp; Online Result Portal
          </div>
        </div>

        {/* Footer Strip */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(212, 175, 55, 0.35)",
            paddingTop: "20px",
            fontFamily: "sans-serif",
            fontSize: "22px",
          }}
        >
          <div style={{ display: "flex", color: "#D4AF37", fontWeight: 600 }}>
            {mottoLine}
          </div>
          <div style={{ display: "flex", color: "rgba(250, 247, 242, 0.85)" }}>
            thebenedictineacademyportal.com
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
