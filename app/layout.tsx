import type { Metadata, Viewport } from "next";
import {
  Bodoni_Moda,
  Inter,
  IBM_Plex_Sans_Arabic,
  Noto_Kufi_Arabic,
} from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { resolveSocialLinks } from "@/lib/data";
import { getCatalogState, visibleProducts } from "@/lib/catalog/store";
import { paymobConfigured } from "@/lib/payments/paymob";
import { manualWallet } from "@/lib/manual-wallet";
import { listAllReviews } from "@/lib/reviews/store";
import { DEFAULT_OG, DEFAULT_OG_IMAGE, SITE_URL, jsonLdHtml } from "@/lib/seo";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { Grain } from "@/components/Grain";
import { Preloader } from "@/components/Preloader";
import { MotionInit } from "@/components/MotionInit";
import { ScrollProgress } from "@/components/ScrollProgress";
import { ConsentAnalytics } from "@/components/ConsentAnalytics";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { SocialStack } from "@/components/SocialStack";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { ScrollToTop } from "@/components/ScrollToTop";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});

const kufi = Noto_Kufi_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kufi",
  display: "swap",
});

/**
 * Static Arabic metadata (default locale). The language toggle runs in the
 * client (LangProvider) so public pages no longer read cookies() on the
 * server and can be statically rendered / cached at the edge.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "TARVO — البس كل يوم",
    template: "%s — TARVO",
  },
  description:
    "أساسيات عصرية. ثقة كل يوم. بساطة في التصميم — تشكيلة ٠٠١ بدفعات صغيرة من مصر.",
  keywords: [
    "TARVO",
    "Egyptian fashion",
    "minimal clothing Egypt",
    "everyday essentials",
    "Egyptian label",
    "ملابس مصرية",
    "مينيمال",
  ],
  openGraph: {
    ...DEFAULT_OG,
    title: "TARVO — البس كل يوم",
    description:
      "أساسيات عصرية. ثقة كل يوم. بساطة في التصميم. التشكيلة ٠٠١ — من مصر.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TARVO — البس كل يوم",
    description:
      "أساسيات عصرية. ثقة كل يوم. بساطة في التصميم. التشكيلة ٠٠١ — من مصر.",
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
  // Static default: Arabic. EN visitors are switched client-side by
  // LangProvider from the saved cookie/localStorage preference.
  const lang = "ar";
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
    url: site,
    logo: `${site}/icon.svg`,
    image: `${site}/opengraph-image`,
    description: `أساسيات عصرية للاستخدام اليومي بدفعات صغيرة. تشكيلة ٠٠١: ${visibleCatalog.length} قطع.`,
    sameAs: [socialLinks.instagramUrl, socialLinks.facebookUrl],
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
        />
        <a href="#main" className="skip-link">
          تجاوز إلى المحتوى
        </a>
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
          <Preloader />
          <ScrollToTop />
          <Grain />
          <ScrollProgress />
          <MotionInit />
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <CartDrawer />
          <SocialStack />
          <AssistantWidget />
          <ConsentAnalytics />
          <SpeedInsights />
        </Providers>
      </body>
    </html>
  );
}
