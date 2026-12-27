import Header from "@/components/layout/Header";
import Hero from "@/components/home/Hero";
import Pillars from "@/components/home/Pillars";
import Showcase from "@/components/home/Showcase";
import OpenModels from "@/components/home/OpenModels";
import StickySteps from "@/components/home/StickySteps";
import Footer from "@/components/home/Footer";

export default function HomePage() {
  return (
    <div className="bg-cream">
      <Header overlay />
      <main>
        <Hero />
        <Pillars />
        <Showcase />
        <StickySteps />
        <OpenModels />
      </main>
      <Footer />
    </div>
  );
}
