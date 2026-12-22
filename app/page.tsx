import type { Metadata } from "next";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteNav from "@/components/layout/SiteNav";
import ContactSection from "@/components/welcome/contact/ContactSection";
import DemoSection from "@/components/welcome/demo/DemoSection";
import Hero from "@/components/welcome/hero/Hero";
import HeroStory from "@/components/welcome/hero/HeroStory";
import Marquee from "@/components/welcome/Marquee";
import NfcSection from "@/components/welcome/nfc/NfcSection";
import NfcWearablesSection from "@/components/welcome/nfc/NfcWearablesSection";
import SolveTransition from "@/components/welcome/SolveTransition";
import WelcomeEffects from "@/components/welcome/WelcomeEffects";
import "./welcome/welcome.css";
import "./welcome/kartati-card.css";
import "./welcome/Kartati-story.css";
import "@/components/layout/site-nav.css";

export const metadata: Metadata = {
  title: "Kartati, une carte pour toute la vie du campus",
};

export default function WelcomePage() {
  return (
    <>
      <div className="dotgrid" />
      <SiteNav />
      <HeroStory><Hero /></HeroStory>
      <Marquee />
      <main>
        <DemoSection />
        <SolveTransition />
        <NfcSection />
        <NfcWearablesSection />
        <ContactSection />
      </main>
      <SiteFooter />
      <WelcomeEffects />
    </>
  );
}
