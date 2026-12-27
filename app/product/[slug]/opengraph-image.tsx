import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCatalogProducts } from "@/lib/catalog/store";
import { OG_AR } from "@/lib/og-ar";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "TARVO — قطعة من تشكيلة 001";

// Arabic copy is pre-shaped into PNGs (OG_AR): next/og does not shape Arabic.
const ar = (key: keyof typeof OG_AR, scale = 0.5) => ({
  src: OG_AR[key].uri,
  width: Math.round(OG_AR[key].w * scale),
  height: Math.round(OG_AR[key].h * scale),
});

async function loadImage(src: string | undefined): Promise<string> {
  const fallback = path.join(process.cwd(), "public/media/og-hoodie.jpg");
  try {
    if (src && /^https?:\/\//.test(src)) {
      const res = await fetch(src);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        return `data:image/jpeg;base64,${buf.toString("base64")}`;
      }
    } else if (src && src.startsWith("/")) {
      const buf = await readFile(path.join(process.cwd(), "public", src));
      return `data:image/jpeg;base64,${buf.toString("base64")}`;
    }
  } catch {
    /* fall through to the bundled shot */
  }
  const buf = await readFile(fallback);
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

const formatPriceNumber = (n: number) => new Intl.NumberFormat("en-US").format(n);

export default async function ProductOpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = (await getCatalogProducts()).find((p) => p.slug === slug && !p.hidden);

  const bodoni = new Uint8Array(
    await readFile(path.join(process.cwd(), "app/fonts/BodoniModa-700.woff"))
  ).buffer;

  const name = product ? product.name.en || product.name.ar : "TARVO";
  const priceNumber = product ? formatPriceNumber(product.price) : "";
  const src = await loadImage(product?.image);

  const ship = ar("arShip");
  const egp = ar("arEgp");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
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
            top: -200,
            right: 120,
            width: 360,
            height: 360,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 50% 45%, rgba(201,173,139,0.45), rgba(201,173,139,0.08) 55%, rgba(8,8,10,0) 72%)",
            display: "flex",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            maxWidth: 660,
            zIndex: 2,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ color: "rgba(246,242,234,0.55)", fontSize: 20, letterSpacing: 3 }}>
              TARVO · COLLECTION 001
            </span>
            <div
              style={{
                marginTop: 28,
                color: "#f6f2ea",
                fontFamily: "Bodoni",
                fontSize: 64,
                lineHeight: 1.2,
                display: "flex",
              }}
            >
              {name}
            </div>
            {priceNumber ? (
              <div style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ color: "#c9ad8b", fontSize: 44, letterSpacing: 1 }}>
                  {priceNumber}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={egp.src} alt="" width={egp.width} height={egp.height} />
              </div>
            ) : null}
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ship.src} alt="" width={ship.width} height={ship.height} style={{ opacity: 0.6 }} />
            <div
              style={{
                marginTop: 18,
                color: "#c9ad8b",
                fontFamily: "Bodoni",
                fontSize: 30,
                letterSpacing: 6,
                display: "flex",
              }}
            >
              TARVO
            </div>
          </div>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          width={220}
          height={280}
          style={{
            width: 220,
            height: 280,
            objectFit: "cover",
            objectPosition: "50% 40%",
            borderTopLeftRadius: 110,
            borderTopRightRadius: 110,
            border: "1px solid rgba(246,242,234,0.35)",
            alignSelf: "center",
            zIndex: 2,
          }}
        />
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Bodoni", data: bodoni, weight: 700, style: "normal" }],
    }
  );
}
