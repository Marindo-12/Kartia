import type { Metadata } from "next";
import SiteFooter from "@/components/layout/SiteFooter";
import BenefitsSection from "@/components/welcome/benefits/BenefitsSection";
import ContactSection from "@/components/welcome/contact/ContactSection";
import DemoSection from "@/components/welcome/demo/DemoSection";
import Hero from "@/components/welcome/hero/Hero";
import Marquee from "@/components/welcome/Marquee";
import NfcSection from "@/components/welcome/nfc/NfcSection";
import SolveTransition from "@/components/welcome/SolveTransition";
import WelcomeEffects from "@/components/welcome/WelcomeEffects";
import "./welcome/welcome.css";
import "./welcome/kartia-card.css";

export const metadata: Metadata = {
  title: "Kartia, une carte pour toute la vie du campus",
};

export default function WelcomePage() {
  return (
    <>
      <div className="grid" />
      <Hero />
      <Marquee />
      <main>
        <DemoSection />
        <SolveTransition />
        <BenefitsSection />
        <NfcSection />
        <ContactSection />
      </main>
      <SiteFooter />
      <WelcomeEffects />
    </>
  );
}
