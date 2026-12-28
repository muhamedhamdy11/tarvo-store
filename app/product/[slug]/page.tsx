import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogProducts } from "@/lib/catalog/store";
import { stockOf } from "@/lib/data";
import { ProductDetail } from "@/components/product/ProductDetail";
import { serverLang } from "@/lib/lang-server";
import { DEFAULT_OG, SITE_URL, breadcrumbLd, jsonLdHtml } from "@/lib/seo";

/** Unknown slugs must answer 404, not a 200 that renders the not-found page. */
export const dynamicParams = false;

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
  const en = (await serverLang()) === "en";
  const product = (await getCatalogProducts()).find((p) => p.slug === slug && !p.hidden);
  if (!product) return { title: en ? "Page not found" : "الصفحة غير موجودة" };
  const name = (en ? product.name.en : product.name.ar) || product.name.en || product.name.ar;
  const story = (en ? product.story.en : product.story.ar) || product.story.en || product.story.ar;
  const fabric = (en ? product.fabric.en : product.fabric.ar) || product.fabric.en || product.fabric.ar;
  const clip = (s: string, max = 180) => {
    if (s.length <= max) return s;
    const cut = s.slice(0, max);
    const lastSpace = cut.lastIndexOf(" ");
    return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}…`;
  };
  const colors = product.colors
    .map((c) => (en ? c.name.en : c.name.ar) || c.name.en || c.name.ar)
    .join(" / ");
  const description = en
    ? clip(`${name} from TARVO — ${story} Colours: ${colors}. Cash on delivery and 14-day exchanges.`, 155)
    : clip(`${name} من TARVO (تارفو) — ${story} بألوان ${colors}. دفع عند الاستلام واستبدال خلال 14 يوم.`, 155);
  const url = `/product/${product.slug}`;
  return {
    title: {
      absolute: en ? `${name} | TARVO Egypt` : `${name} | TARVO Egypt — تارفو`,
    },
    description,
    alternates: { canonical: url },
    keywords: [
      name,
      `${name} تارفو`,
      `${name} TARVO`,
      product.name.en,
      `${product.name.en} TARVO`,
      "TARVO",
      "تارفو",
    ],
    openGraph: {
      ...DEFAULT_OG,
      title: en ? `${name} — TARVO` : `${name} — TARVO تارفو`,
      description: en ? clip(`${story} — TARVO.`) : clip(`${story} — TARVO (تارفو).`),
      type: "website",
      url,
    },
    twitter: {
      card: "summary_large_image",
      title: en ? `${name} — TARVO` : `${name} — TARVO تارفو`,
      description: en ? clip(`${story} — TARVO.`) : clip(`${story} — TARVO (تارفو).`),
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

  const siteUrl = SITE_URL;

  const inStock = product.sizes.some(
    (s) =>
      !product.soldOutSizes?.includes(s) &&
      !product.colors.every((c) => stockOf(c, s) === 0)
  );

  const name = product.name.ar || product.name.en;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${name} — ${product.name.en}`,
    alternateName: [`${name} تارفو`, `${product.name.en} TARVO`, `TARVO ${product.name.en}`],
    description: `${product.story.ar || product.story.en} — TARVO (تارفو).`,
    sku: product.sku || product.id,
    category: product.category,
    image: /^https?:\/\//.test(product.image) ? product.image : `${siteUrl}${product.image}`,
    brand: { "@type": "Brand", name: "TARVO" },
    material: product.fabric.ar || product.fabric.en,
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
  const breadcrumb = breadcrumbLd([
    { name: "الرئيسية", path: "/" },
    { name: "المتجر", path: "/shop" },
    { name, path: `/product/${product.slug}` },
  ]);

  return (
    <>
      <ProductDetail product={product} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumb) }}
      />
    </>
  );
}
