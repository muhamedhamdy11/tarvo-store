import type { Metadata } from "next";
import { Hero } from "@/components/home/Hero";
import { RecentOrder } from "@/components/home/RecentOrder";
import { WelcomePromo } from "@/components/WelcomePromo";
import { CategoryRail } from "@/components/home/CategoryRail";
import { Collections } from "@/components/home/Collections";
import { EditSection } from "@/components/home/EditSection";
import { Lookbook } from "@/components/home/Lookbook";
import { Standard } from "@/components/home/Standard";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { SetBuilder } from "@/components/home/SetBuilder";
// Newsletter is hidden until a delivery destination (Resend Audience or webhook)
// is configured — re-enable this import and <Newsletter /> once it is ready.
import { TrustStrip } from "@/components/home/TrustStrip";
import { Faq } from "@/components/home/Faq";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <WelcomePromo />
      <RecentOrder />
      <CategoryRail />
      <Collections />
      <EditSection />
      <Lookbook />
      <Standard />
      <SetBuilder />
      <RecentlyViewed />
      <TrustStrip />
      <Faq />
    </>
  );
}
