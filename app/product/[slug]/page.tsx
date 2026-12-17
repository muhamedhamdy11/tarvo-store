import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getCatalogProducts } from "@/lib/catalog/store";
import { stockOf } from "@/lib/data";
import { ProductDetail } from "@/components/product/ProductDetail";

export async function generateStaticParams() {
  const products = (await getCatalogProducts()).filter((p) => !p.hidden);
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  const product = (await getCatalogProducts()).find((p) => p.slug === slug && !p.hidden);
  if (!product) return { title: "Not found" };
  const pick = (bi: { ar: string; en: string }) =>
    ar ? bi.ar || bi.en : bi.en || bi.ar;
  const name = pick(product.name);
  const story = pick(product.story);
  const fabric = pick(product.fabric);
  const clip = (s: string, max = 180) => {
    if (s.length <= max) return s;
    const cut = s.slice(0, max);
    const lastSpace = cut.lastIndexOf(" ");
    return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}…`;
  };
  return {
    title: name,
    description: clip(story + (fabric ? ` ${fabric}` : "")),
    openGraph: {
      title: `${name} — TARVO`,
      description: clip(story),
      type: "website",
      images: [product.image],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = (await getCatalogProducts()).find((p) => p.slug === slug && !p.hidden);
  if (!product) notFound();

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://tarvo-store.vercel.app";

  const inStock = product.sizes.some(
    (s) =>
      !product.soldOutSizes?.includes(s) &&
      !product.colors.every((c) => stockOf(c, s) === 0)
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name.en,
    description: product.story.en,
    sku: product.id,
    category: product.category,
    image: `${siteUrl}${product.image}`,
    brand: { "@type": "Brand", name: "TARVO" },
    material: product.fabric.en,
    offers: {
      "@type": "Offer",
      priceCurrency: "EGP",
      price: product.price,
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${siteUrl}/product/${product.slug}`,
    },
  };

  return (
    <>
      <ProductDetail product={product} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
