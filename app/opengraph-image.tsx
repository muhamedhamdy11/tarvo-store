import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PRODUCTS } from "@/lib/data";

export const alt = "TARVO — Wear Your Everyday. Drop 001.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const file = await readFile(
    path.join(process.cwd(), "app/fonts/BodoniModa-700.woff")
  );
  const bodoni = new Uint8Array(file).buffer;
  const hoodieFile = await readFile(
    path.join(process.cwd(), "public/media/p-hoodie.jpg")
  );
  const hoodieSrc = `data:image/jpeg;base64,${hoodieFile.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#08080a",
          padding: "64px 72px",
          position: "relative",
          overflow: "hidden",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -180,
            right: -120,
            width: 640,
            height: 640,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 50% 45%, rgba(201,173,139,0.55), rgba(201,173,139,0.12) 55%, rgba(8,8,10,0) 72%)",
            display: "flex",
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={hoodieSrc}
          alt=""
          width={340}
          height={430}
          style={{
            position: "absolute",
            right: 96,
            bottom: 0,
            width: 340,
            height: 430,
            objectFit: "cover",
            objectPosition: "50% 35%",
            borderTopLeftRadius: 170,
            borderTopRightRadius: 170,
            border: "1px solid rgba(246,242,234,0.35)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 96,
            bottom: 0,
            width: 340,
            height: 150,
            background:
              "linear-gradient(180deg, rgba(8,8,10,0) 0%, rgba(8,8,10,0.85) 100%)",
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
            display: "flex",
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            color: "rgba(246,242,234,0.55)",
            fontSize: 16,
            letterSpacing: 5,
            textTransform: "uppercase",
            zIndex: 2,
          }}
        >
          <span>Tarvo — Drop 001</span>
          <span>Egypt</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", zIndex: 2 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              marginBottom: 18,
            }}
          >
            <div style={{ width: 52, height: 2, background: "#c9ad8b", display: "flex" }} />
            <span
              style={{
                color: "#c9ad8b",
                fontSize: 15,
                letterSpacing: 6,
                textTransform: "uppercase",
              }}
            >
              Wear your everyday
            </span>
          </div>
          <div
            style={{
              color: "#f6f2ea",
              fontFamily: "Bodoni",
              fontSize: 150,
              lineHeight: 0.95,
              letterSpacing: 10,
              fontWeight: 700,
              display: "flex",
            }}
          >
            TARVO
          </div>
          <div
            style={{
              marginTop: 26,
              color: "rgba(246,242,234,0.62)",
              fontSize: 26,
              letterSpacing: 1,
              maxWidth: 620,
              display: "flex",
            }}
          >
            Modern essentials, made in small deliberate runs.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            borderTop: "1px solid rgba(246,242,234,0.14)",
            paddingTop: 24,
            color: "rgba(246,242,234,0.45)",
            fontSize: 14,
            letterSpacing: 4,
            textTransform: "uppercase",
            zIndex: 2,
          }}
        >
          <span>{PRODUCTS.length} pieces · 01 drop · EG</span>
          <span style={{ color: "#c9ad8b" }}>TARVO · EGYPT</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "Bodoni",
          data: bodoni,
          weight: 700,
          style: "normal",
        },
      ],
    }
  );
}
