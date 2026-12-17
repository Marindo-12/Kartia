import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initNfcShowcase } from "@/lib/nfc-showcase";
import { initWelcomeEffects } from "@/lib/welcome-effects";

gsap.registerPlugin(ScrollTrigger);

export function useWelcomeEffects() {
  useEffect(() => {
    const cleanupEffects = initWelcomeEffects();
    const cleanupShowcase = initNfcShowcase();
    const context = gsap.context(() => {
      gsap.from(".hero .ttl .l", { y: 28, opacity: 0, filter: "blur(8px)", duration: 0.9, stagger: 0.025, ease: "power3.out", delay: 0.25 });
      gsap.utils.toArray<HTMLElement>(".rv").forEach((element) => {
        gsap.fromTo(element, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power2.out", scrollTrigger: { trigger: element, start: "top 88%", once: true } });
      });
    });
    return () => {
      context.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      cleanupShowcase();
      cleanupEffects();
    };
  }, []);
}
