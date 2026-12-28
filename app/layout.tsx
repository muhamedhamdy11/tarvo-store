import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { SkipLink } from "@/components/SkipLink";
import { resolveSocialLinks } from "@/lib/data";
import { getCatalogState, visibleProducts } from "@/lib/catalog/store";
import { paymobConfigured } from "@/lib/payments/paymob";
import { manualWallet } from "@/lib/manual-wallet";
import { listAllReviews } from "@/lib/reviews/store";
import { serverLang } from "@/lib/lang-server";
import {
  BRAND_AR,
  DEFAULT_OG,
  DEFAULT_OG_IMAGE,
  SITE_URL,
  jsonLdHtml,
} from "@/lib/seo";
import { SiteChrome } from "@/components/SiteChrome";
import { Grain } from "@/components/Grain";
import { MotionInit } from "@/components/MotionInit";
import { ScrollProgress } from "@/components/ScrollProgress";
import { ConsentAnalytics } from "@/components/ConsentAnalytics";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ScrollToTop } from "@/components/ScrollToTop";

const bodoni = localFont({
  src: [
    { path: "./fonts/BodoniModa-var.woff2", weight: "400 900", style: "normal" },
    { path: "./fonts/BodoniModa-italic-var.woff2", weight: "400 900", style: "italic" },
  ],
  variable: "--font-bodoni",
  display: "swap",
  fallback: ["Times New Roman", "serif"],
});

const inter = localFont({
  src: "./fonts/Inter-var.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const plex = localFont({
  src: [
    { path: "./fonts/IBMPlexSansArabic-Light.woff2", weight: "300", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-plex",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const kufi = localFont({
  src: "./fonts/NotoKufiArabic-var.woff2",
  weight: "400 700",
  variable: "--font-kufi",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

/**
 * Static Arabic metadata (default locale). The language toggle runs in the
 * client (LangProvider) so public pages no longer read cookies() on the
 * server and can be statically rendered / cached at the edge.
 */
export async function generateMetadata(): Promise<Metadata> {
  const en = (await serverLang()) === "en";
  const title = en
    ? "TARVO | Everyday hoodies and sweatshirts, made in Egypt"
    : "TARVO تارفو | هودي وسويتشيرتات أساسية — البس كل يوم";
  const description = en
    ? "TARVO hoodies, sweatshirts and wide-leg sweatpants in easy cuts — modern essentials designed in Egypt, drop 001 in small runs."
    : "هودي TARVO (تارفو) الأساسي، سويتشيرتات، وبناطيل واسعة بقصّات مريحة — أساسيات عصرية بتصميم مصري، تشكيلة 001 بدفعات صغيرة.";
  return {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s — TARVO" },
  description,
  openGraph: {
    ...DEFAULT_OG,
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [DEFAULT_OG_IMAGE.url],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  };
}

/** Public pages revalidate at most every 5 minutes; admin saves also purge
 * the catalog/reviews cache tags immediately. */
export const revalidate = 300;

export const viewport: Viewport = {
  themeColor: "#08080a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The toggle writes tarvo_lang; the server reads it here so the first paint
  // is already in the visitor's language.
  const lang = await serverLang();
  const site = SITE_URL;
  const catalogState = await getCatalogState();
  const visibleCatalog = visibleProducts(catalogState.products);
  const allReviews = await listAllReviews().catch(() => []);
  const reviewAgg: Record<string, { count: number; avg: number }> = {};
  for (const r of allReviews) {
    if (!r.approved || !r.productId) continue;
    const cur = reviewAgg[r.productId] ?? { count: 0, avg: 0 };
    cur.count += 1;
    cur.avg += (r.rating - cur.avg) / cur.count;
    reviewAgg[r.productId] = cur;
  }
  for (const k of Object.keys(reviewAgg)) {
    reviewAgg[k].avg = Math.round(reviewAgg[k].avg * 10) / 10;
  }

  const socialLinks = resolveSocialLinks(catalogState.settings);
  // Single source of truth for which payment methods are actually live:
  // online wallet only when Paymob mode is on AND its keys are configured;
  // manual Etisalat Cash only when the owner enabled a valid wallet number.
  const onlineWallet =
    (process.env.PAYMENT_MODE || "demo").toLowerCase() === "paymob" &&
    paymobConfigured();
  const manualWalletActive = manualWallet(catalogState.settings).active;
  const paymentAccepted = [
    ...(onlineWallet ? ["Mobile wallet"] : []),
    ...(manualWalletActive ? ["Etisalat Cash"] : []),
    "Cash on delivery",
  ].join(", ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: "TARVO",
    alternateName: BRAND_AR,
    url: site,
    logo: `${site}/icon.svg`,
    image: `${site}/opengraph-image`,
    description: `أساسيات عصرية للاستخدام اليومي بدفعات صغيرة. تشكيلة 001: ${visibleCatalog.length} قطع.`,
    sameAs: [socialLinks.instagramUrl, socialLinks.facebookUrl, socialLinks.tiktokUrl].filter(Boolean),
    address: {
      "@type": "PostalAddress",
      addressCountry: "EG",
    },
    currenciesAccepted: "EGP",
    paymentAccepted,
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "EG",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 14,
      returnMethod: "https://schema.org/ReturnByMail",
      returnFees: "https://schema.org/ReturnShippingFees",
    },
  };

  return (
    <html
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={`${bodoni.variable} ${inter.variable} ${plex.variable} ${kufi.variable}`}
    >
      <body>
        {/* Umami: cookieless, no personal data, so it runs without consent. */}
        <script
          defer
          src="https://cloud.umami.is/script.js"
          data-website-id="c84f6c2e-4746-429f-8578-3584fd7f4b2a"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
        />
        <SkipLink />
        <Providers
          initialLang={lang}
          initialProducts={visibleCatalog}
          initialMeta={{
            categories: catalogState.categories,
            reviews: reviewAgg,
            settings: catalogState.settings,
            payment: { onlineWallet },
          }}
        >
          <ScrollToTop />
          <Grain />
          <ScrollProgress />
          <MotionInit />
          <SiteChrome>{children}</SiteChrome>
          <ConsentAnalytics />
          <SpeedInsights />
        </Providers>
      </body>
    </html>
  );
}
