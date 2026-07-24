import { SiteNav } from "@/components/site/SiteNav";
import { Hero } from "@/components/site/Hero";
import { ValueRibbon } from "@/components/site/ValueRibbon";
import { Problem } from "@/components/site/Problem";
import { DecisionBrainSection } from "@/components/site/DecisionBrainSection";
import { RequestJourneySection } from "@/components/site/RequestJourneySection";
import { CapabilitiesSection } from "@/components/site/CapabilitiesSection";
import { BlueprintSection } from "@/components/site/BlueprintSection";
import { MissionControlSection } from "@/components/site/MissionControlSection";
import { PerformanceLabCTA } from "@/components/site/PerformanceLabCTA";
import { ApplicationsSection } from "@/components/site/ApplicationsSection";
import { TechRibbon } from "@/components/site/TechRibbon";
import { FAQSection } from "@/components/site/FAQSection";
import { FinalCTASection } from "@/components/site/FinalCTASection";
import { SiteFooter } from "@/components/site/SiteFooter";

export default function SitePage() {
  return (
    <main className="relative min-h-screen overflow-x-clip">
      <SiteNav />
      <Hero />
      <ValueRibbon />
      <Problem />
      <DecisionBrainSection />
      <RequestJourneySection />
      <CapabilitiesSection />
      <BlueprintSection />
      <MissionControlSection />
      <PerformanceLabCTA />
      <TechRibbon />
      <ApplicationsSection />
      <FAQSection />
      <FinalCTASection />
      <SiteFooter />
    </main>
  );
}
