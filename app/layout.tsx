import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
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
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { Grain } from "@/components/Grain";
import { Preloader } from "@/components/Preloader";
import { MotionInit } from "@/components/MotionInit";
import { ScrollProgress } from "@/components/ScrollProgress";
import { ConsentAnalytics } from "@/components/ConsentAnalytics";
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

export async function generateMetadata(): Promise<Metadata> {
  const store = await cookies();
  const ar = store.get("tarvo_lang")?.value !== "en";
  const tagline = ar ? "البس كل يوم" : "Wear Your Everyday";
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL || "https://tarvo-store.vercel.app"
    ),
    title: {
      default: `TARVO — ${tagline}`,
      template: "%s — TARVO",
    },
    description: ar
      ? "أساسيات عصرية. ثقة كل يوم. بساطة في التصميم — تشكيلة ٠٠١ بدفعات صغيرة من مصر."
      : "Modern essentials. Everyday confidence. Minimal by design. Drop 001 in small runs, from Egypt.",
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
      title: `TARVO — ${tagline}`,
      description: ar
        ? "أساسيات عصرية. ثقة كل يوم. بساطة في التصميم. التشكيلة ٠٠١ — من مصر."
        : "Modern essentials. Everyday confidence. Minimal by design. Drop 001 — from Egypt.",
      type: "website",
      locale: ar ? "ar_EG" : "en_US",
      siteName: "TARVO",
    },
    twitter: { card: "summary_large_image" },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any", type: "image/x-icon" },
        { url: "/icon.svg", type: "image/svg+xml" },
      ],
      apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
    },
  };
}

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
  const cookieStore = await cookies();
  const lang = cookieStore.get("tarvo_lang")?.value === "en" ? "en" : "ar";
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://tarvo-store.vercel.app").replace(/\/$/, "");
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
    description: `Modern everyday essentials in small deliberate runs. Drop 001: ${visibleCatalog.length} ${visibleCatalog.length === 1 ? "piece" : "pieces"}.`,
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
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <a href="#main" className="skip-link">
          {lang === "ar" ? "تجاوز إلى المحتوى" : "Skip to content"}
        </a>
        <Providers
          initialLang={lang}
          initialProducts={visibleCatalog}
          initialMeta={{
            categories: catalogState.categories,
            promos: catalogState.promos,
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
        </Providers>
      </body>
    </html>
  );
}
