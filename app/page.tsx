import { Hero } from "@/components/home/Hero";
import { WelcomePromo } from "@/components/WelcomePromo";
import { DropCountdown } from "@/components/home/DropCountdown";
import { CategoryRail } from "@/components/home/CategoryRail";
import { Collections } from "@/components/home/Collections";
import { EditSection } from "@/components/home/EditSection";
import { Lookbook } from "@/components/home/Lookbook";
import { Standard } from "@/components/home/Standard";
import { SetBuilder } from "@/components/home/SetBuilder";
import { Newsletter } from "@/components/home/Newsletter";
import { TrustStrip } from "@/components/home/TrustStrip";
import { Faq } from "@/components/home/Faq";

export default function HomePage() {
  return (
    <>
      <Hero />
      <WelcomePromo />
      <DropCountdown />
      <CategoryRail />
      <Collections />
      <EditSection />
      <Lookbook />
      <Standard />
      <SetBuilder />
      <Newsletter />
      <TrustStrip />
      <Faq />
    </>
  );
}
