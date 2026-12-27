import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PRODUCTS } from "@/lib/data";
import { OG_AR } from "@/lib/og-ar";

export const alt = "TARVO — أساسيات عصرية، بدفعات صغيرة. تشكيلة 001.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Arabic copy is pre-shaped into PNGs (OG_AR) because next/og does not apply
// Arabic bidi/shaping to text runs.
const ar = (key: keyof typeof OG_AR, scale = 0.5) => ({
  src: OG_AR[key].uri,
  width: Math.round(OG_AR[key].w * scale),
  height: Math.round(OG_AR[key].h * scale),
});

export default async function OpengraphImage() {
  const bodoni = new Uint8Array(
    await readFile(path.join(process.cwd(), "app/fonts/BodoniModa-700.woff"))
  ).buffer;
  const hoodieFile = await readFile(
    path.join(process.cwd(), "public/media/og-hoodie.jpg")
  );
  const hoodieSrc = `data:image/jpeg;base64,${hoodieFile.toString("base64")}`;

  const egypt = ar("arEgypt");
  const eyebrow = ar("arEyebrow");
  const tag1 = ar("arTag1");
  const tag2 = ar("arTag2");
  const foot = ar("arFoot");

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
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -180,
            right: -120,
            width: 340,
            height: 340,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 50% 45%, rgba(201,173,139,0.5), rgba(201,173,139,0.1) 55%, rgba(8,8,10,0) 72%)",
            display: "flex",
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={hoodieSrc}
          alt=""
          width={200}
          height={240}
          style={{
            position: "absolute",
            right: 170,
            bottom: 110,
            width: 200,
            height: 230,
            objectFit: "cover",
            objectPosition: "50% 35%",
            borderTopLeftRadius: 100,
            borderTopRightRadius: 100,
            border: "1px solid rgba(246,242,234,0.35)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 170,
            bottom: 110,
            width: 200,
            height: 90,
            background:
              "linear-gradient(180deg, rgba(8,8,10,0) 0%, rgba(8,8,10,0.85) 100%)",
            display: "flex",
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            color: "rgba(246,242,234,0.6)",
            fontSize: 22,
            letterSpacing: 3,
            zIndex: 2,
          }}
        >
          <span>TARVO · COLLECTION 001</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={egypt.src} alt="" width={egypt.width} height={egypt.height} style={{ opacity: 0.6 }} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", zIndex: 2 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 16 }}>
            <div style={{ width: 52, height: 2, background: "#c9ad8b", display: "flex" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={eyebrow.src} alt="" width={eyebrow.width} height={eyebrow.height} />
          </div>
          <div
            style={{
              color: "#f6f2ea",
              fontFamily: "Bodoni",
              fontSize: 132,
              lineHeight: 0.95,
              letterSpacing: 10,
              fontWeight: 700,
              display: "flex",
            }}
          >
            TARVO
          </div>
          <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 6, opacity: 0.75 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tag1.src} alt="" width={tag1.width} height={tag1.height} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tag2.src} alt="" width={tag2.width} height={tag2.height} />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            borderTop: "1px solid rgba(246,242,234,0.14)",
            paddingTop: 22,
            zIndex: 2,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foot.src} alt="" width={foot.width} height={foot.height} style={{ opacity: 0.55 }} />
          <span style={{ color: "#c9ad8b", fontFamily: "Bodoni", fontSize: 20, letterSpacing: 4 }}>
            TARVO · EGYPT
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Bodoni", data: bodoni, weight: 700, style: "normal" }],
    }
  );
}
