import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogProducts } from "@/lib/catalog/store";
import { stockOf } from "@/lib/data";
import { ProductDetail } from "@/components/product/ProductDetail";
import { DEFAULT_OG, SITE_URL, breadcrumbLd, jsonLdHtml } from "@/lib/seo";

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
  const product = (await getCatalogProducts()).find((p) => p.slug === slug && !p.hidden);
  if (!product) return { title: "الصفحة غير موجودة" };
  const name = product.name.ar || product.name.en;
  const story = product.story.ar || product.story.en;
  const fabric = product.fabric.ar || product.fabric.en;
  const clip = (s: string, max = 180) => {
    if (s.length <= max) return s;
    const cut = s.slice(0, max);
    const lastSpace = cut.lastIndexOf(" ");
    return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim()}…`;
  };
  const colors = product.colors.map((c) => c.name.ar || c.name.en).join(" / ");
  const genderAr =
    product.gender === "men" ? "رجالي" : product.gender === "women" ? "نسائي" : "للجنسين";
  const genderEn =
    product.gender === "men" ? "Men" : product.gender === "women" ? "Women" : "Unisex";
  const keywords = [
    product.name.en,
    product.name.ar,
    `${product.name.en} for ${genderEn}`,
    "TARVO",
    "TARVO Egypt",
    colors,
    ...(product.category === "bottoms"
      ? ["Wide-Leg Sweatpants", "Baggy Sweatpants", "بنطلون سويت واسع", "بنطلون رياضي واسع"]
      : ["Fleece Sweatshirt", "Streetwear Egypt", "سويتشيرت فليس", "ملابس رجالي وحريمي"]),
  ];
  const description = clip(
    `${story} ${fabric} — دفع عند الاستلام، توصيل ١–٣ أيام عمل في القاهرة والجيزة و٣–٥ في باقي مصر، واستبدال خلال ١٤ يوم.`,
    300
  );
  const url = `/product/${product.slug}`;
  return {
    title: {
      absolute: `${name} | TARVO Egypt`,
    },
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      ...DEFAULT_OG,
      title: `${name} — TARVO`,
      description: clip(story),
      type: "website",
      url,
      images: [{ url: product.image, alt: product.imageAlt.ar || product.imageAlt.en || name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} — TARVO`,
      description: clip(story),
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
    name,
    description: product.story.ar || product.story.en,
    sku: product.id,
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
