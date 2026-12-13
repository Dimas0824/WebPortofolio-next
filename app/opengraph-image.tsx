import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { HeroWordmarkDimas, HeroWordmarkIrsyad } from "@/components/v2/HeroWordmark";
import { SITE_URL } from "@/lib/site-url";

// Dibuat statis saat build (tanpa data dinamis) -> 1 PNG ter-cache, dipakai og:image & (fallback) twitter:image.
export const alt = "Irsyad Dimas — Full-Stack Developer untuk Web, Data & AIoT";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = { canvas: "#14303B", deep: "#1B3D4A", ink: "#ECEFDC", muted: "#9DB6BC", coral: "#FF6036", sun: "#FBC02D" };

export default async function Image() {
  const maskot = await readFile(join(process.cwd(), "public", "images", "v2", "maskot.png"));
  const maskotSrc = `data:image/png;base64,${maskot.toString("base64")}`;
  const host = SITE_URL.replace(/^https?:\/\//, "");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: `radial-gradient(70% 90% at 78% 40%, #2A5C6D 0%, ${C.canvas} 62%)`,
          color: C.ink,
          overflow: "hidden",
        }}
      >
        {/* kiri: identitas */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 0 0 72px", width: 760 }}>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              border: `2px solid rgba(236,239,220,0.18)`,
              borderRadius: 999,
              padding: "8px 22px",
              color: C.sun,
              fontSize: 22,
              letterSpacing: 6,
            }}
          >
            HALO — SAYA
          </div>
          <div style={{ display: "flex", marginTop: 34 }}>
            <HeroWordmarkIrsyad height={150} color={C.ink} />
          </div>
          <div style={{ display: "flex", marginTop: 22 }}>
            <HeroWordmarkDimas height={150} color={C.ink} />
          </div>
          <div style={{ display: "flex", marginTop: 34, fontSize: 30, color: C.muted }}>
            Full-Stack Developer · Web, Data &amp; AIoT
          </div>
        </div>

        {/* kanan: maskot */}
        <img
          src={maskotSrc}
          width={372}
          height={666}
          style={{ position: "absolute", right: 70, top: 24 }}
          alt=""
        />

        {/* pita coral bawah, gema marquee di situs */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 64,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 72px",
            background: C.coral,
            color: C.canvas,
            fontSize: 24,
            letterSpacing: 3,
          }}
        >
          <span>LARAVEL  /  NEXT.JS  /  IoT ESP32  /  MACHINE LEARNING</span>
          <span>{host}</span>
        </div>
      </div>
    ),
    size,
  );
}
