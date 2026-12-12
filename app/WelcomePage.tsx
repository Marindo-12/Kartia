"use client";

import { useEffect } from "react";
import parse from "html-react-parser";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import welcomeMarkup from "./welcome/welcome-markup";
import "./welcome/welcome.css";
import { initWelcomeEffects } from "@/lib/welcome-effects";
import { initNfcShowcase } from "@/lib/nfc-showcase";

gsap.registerPlugin(ScrollTrigger);

export default function WelcomePage() {
  useEffect(() => {
    // Run the original card, demo, particle, pedestal and reflection interactions
    // only after React has mounted the HTML structure.
    document.title = "Kartia, une carte pour toute la vie du campus";
    const cleanupEffects = initWelcomeEffects();
    const cleanupThree = initNfcShowcase();

    // GSAP adds smooth reveal timing while preserving the source CSS appearance.
    const ctx = gsap.context(() => {
      gsap.from(".hero .ttl .l", {
        y: 28,
        opacity: 0,
        filter: "blur(8px)",
        duration: 0.9,
        stagger: 0.025,
        ease: "power3.out",
        delay: 0.25,
      });
      gsap.utils.toArray<HTMLElement>(".rv").forEach((element) => {
        gsap.fromTo(
          element,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              once: true,
            },
          },
        );
      });
    });

    return () => {
      ctx.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      cleanupThree();
      cleanupEffects();
    };
  }, []);

  return <>{parse(welcomeMarkup)}</>;
}
