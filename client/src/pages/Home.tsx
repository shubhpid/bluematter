import ApplicationsSection from "@/components/site/ApplicationsSection";
import ContactFooter from "@/components/site/ContactFooter";
import Hero from "@/components/site/Hero";
import LandscapeSection from "@/components/site/LandscapeSection";
import MarketSection from "@/components/site/MarketSection";
import PipelineSection from "@/components/site/PipelineSection";
import PlaygroundSection from "@/components/site/PlaygroundSection";
import ProductSection from "@/components/site/ProductSection";
import RoadmapSection from "@/components/site/RoadmapSection";
import SignalSection from "@/components/site/SignalSection";
import SiteNav from "@/components/site/SiteNav";
import SmoothScroll from "@/components/site/SmoothScroll";
import StatementSection from "@/components/site/StatementSection";
import TeamSection from "@/components/site/TeamSection";
import VisionSection from "@/components/site/VisionSection";
import Island from "@/components/Island";

// The nav and hero hydrate immediately; every section below is an Island that hydrates as it nears view.
export default function Home() {
  return (
    <div className="min-h-screen bg-ink text-paper">
      <SmoothScroll />
      <SiteNav />
      <main>
        <Hero />
        {/* Next to the hero and hosts the WebGL brain: always rendered, never content-skipped. */}
        <Island skipOffscreen={false}>
          <PlaygroundSection />
        </Island>
        <Island>
          <StatementSection />
        </Island>
        <Island>
          <SignalSection />
        </Island>
        <Island>
          <LandscapeSection />
        </Island>
        <Island>
          <VisionSection />
        </Island>
        <Island>
          <ProductSection />
        </Island>
        <Island>
          <PipelineSection />
        </Island>
        <Island>
          <MarketSection />
        </Island>
        <Island>
          <ApplicationsSection />
        </Island>
        <Island>
          <RoadmapSection />
        </Island>
        <Island>
          <TeamSection />
        </Island>
      </main>
      <Island>
        <ContactFooter />
      </Island>
    </div>
  );
}
