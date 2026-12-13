import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogProducts } from "@/lib/catalog/store";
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
  const product = (await getCatalogProducts()).find((p) => p.slug === slug && !p.hidden);
  if (!product) return { title: "Not found" };
  return {
    title: product.name.en,
    description: `${product.story.en} ${product.fabric.en}`.slice(0, 180),
    openGraph: {
      title: `${product.name.en} — TARVO`,
      description: product.story.en.slice(0, 180),
      type: "website",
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
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://tarvo.store";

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
      availability: "https://schema.org/InStock",
      url: `${siteUrl}/product/${product.slug}`,
    },
  };

  return (
    <>
      <ProductDetail product={product} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  );
}
