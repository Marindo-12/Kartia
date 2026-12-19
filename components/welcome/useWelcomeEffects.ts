import { useEffect } from "react";
import { gsap } from "gsap";
import { initNfcShowcase } from "@/lib/nfc-showcase";
import { initWelcomeEffects } from "@/lib/welcome-effects";

export function useWelcomeEffects() {
  useEffect(() => {
    const cleanupEffects = initWelcomeEffects();
    const cleanupShowcase = initNfcShowcase();

    // Card animation state
    let cardRx = 6;
    let cardRy = 16;
    let targetRx = 6;
    let targetRy = 16;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragStartRx = 0;
    let dragStartRy = 0;
    let autoRotate = true;
    let disposed = false;
    const resumeTimers = new Set<ReturnType<typeof setTimeout>>();
    const pickerCleanups: Array<() => void> = [];
    const designTweens: gsap.core.Tween[] = [];
    const scene = document.getElementById("scene");
    const card = document.getElementById("card");
    const rcard = document.querySelector(".ri .scene .card") as HTMLElement | null;
    let autoRotateFrame = 0;

    // Helper to apply rotation to both card and reflection
    const applyRotation = (rx: number, ry: number) => {
      const rxDeg = `${rx}deg`;
      const ryDeg = `${ry}deg`;
      if (card) {
        card.style.setProperty("--rx", rxDeg);
        card.style.setProperty("--ry", ryDeg);
        // Update gloss position based on ry
        const glossPosition = Math.max(0, Math.min(100, 50 - ry * 1.8)) + "%";
        card.style.setProperty("--sx", glossPosition);
      }
      if (rcard) {
        rcard.style.setProperty("--rx", rxDeg);
        rcard.style.setProperty("--ry", ryDeg);
        const glossPosition = Math.max(0, Math.min(100, 50 - ry * 1.8)) + "%";
        rcard.style.setProperty("--sx", glossPosition);
      }
    };

    // Auto-rotate animation (subtle idle motion)
    const autoRotateLoop = () => {
      if (disposed) return;
      if (!autoRotate || isDragging || document.hidden) {
        autoRotateFrame = requestAnimationFrame(autoRotateLoop);
        return;
      }
      const now = performance.now();
      // Subtle oscillation: ry ±5°, rx ±1.5°
      const ryOsc = 5 * Math.sin(now / 1700);
      const rxOsc = 1.5 * Math.sin(now / 2300);
      targetRx = 6 + rxOsc;
      targetRy = 16 + ryOsc;
      // Smooth interpolation
      cardRx += (targetRx - cardRx) * 0.02;
      cardRy += (targetRy - cardRy) * 0.02;
      applyRotation(cardRx, cardRy);
      autoRotateFrame = requestAnimationFrame(autoRotateLoop);
    };

    // Drag handlers
    const onPointerDown = (e: PointerEvent) => {
      if (!scene || !card) return;
      isDragging = true;
      autoRotate = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragStartRx = cardRx;
      dragStartRy = cardRy;
      scene.setPointerCapture(e.pointerId);
      scene.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !scene) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      cardRx = Math.max(-35, Math.min(25, dragStartRx - dy * 0.3));
      cardRy = dragStartRy + dx * 0.6;
      applyRotation(cardRx, cardRy);
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      if (scene) scene.style.cursor = "grab";
      // Snap to nearest 180° for ry (face/back)
      cardRy = Math.round(cardRy / 180) * 180;
      // Resume auto-rotate after 3s idle
      const timer = setTimeout(() => { resumeTimers.delete(timer); autoRotate = true; }, 3000);
      resumeTimers.add(timer);
    };

    // Keyboard navigation
    const onKeyDown = (e: KeyboardEvent) => {
      if (!scene) return;
      const map: Record<string, number> = { ArrowLeft: -25, ArrowRight: 25 };
      const delta = map[e.key];
      if (delta) {
        e.preventDefault();
        autoRotate = false;
        cardRy = Math.round((cardRy + delta) / 180) * 180;
        applyRotation(cardRx, cardRy);
        const timer = setTimeout(() => { resumeTimers.delete(timer); autoRotate = true; }, 3000);
        resumeTimers.add(timer);
      }
    };

    // Design picker click -> flip to that face
    const setupDesignPicker = () => {
      document.querySelectorAll("#pick button, .ghost").forEach((btn) => {
        const onClick = () => {
          const key = (btn as HTMLElement).dataset.k;
          if (!key) return;
          autoRotate = false;
          // Determine target face: 0° = front (matte black), 180° = back
          // For simplicity, flip to back on any design change, then auto-rotate resumes
          cardRy = Math.round(cardRy / 360) * 360 + 180;
          const tween = gsap.to({ rx: cardRx, ry: cardRy }, {
            duration: 0.8,
            ease: "power3.out",
            onUpdate: function() {
              applyRotation(this.targets()[0].rx, this.targets()[0].ry);
            }
          });
          designTweens.push(tween);
          const timer = setTimeout(() => { resumeTimers.delete(timer); autoRotate = true; }, 3000);
          resumeTimers.add(timer);
        };
        btn.addEventListener("click", onClick);
        pickerCleanups.push(() => btn.removeEventListener("click", onClick));
      });
    };

    // Initialize
    if (scene && card) {
      scene.addEventListener("pointerdown", onPointerDown);
      scene.addEventListener("pointermove", onPointerMove);
      scene.addEventListener("pointerup", onPointerUp);
      scene.addEventListener("pointercancel", onPointerUp);
      scene.addEventListener("pointerleave", onPointerUp);
      scene.addEventListener("keydown", onKeyDown);
      setupDesignPicker();
      // Start auto-rotate loop
      autoRotateFrame = requestAnimationFrame(autoRotateLoop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(autoRotateFrame);
      resumeTimers.forEach(clearTimeout);
      resumeTimers.clear();
      pickerCleanups.forEach((cleanup) => cleanup());
      designTweens.forEach((tween) => tween.kill());
      gsap.killTweensOf(".hero .ttl .l");
      if (scene) {
        scene.removeEventListener("pointerdown", onPointerDown);
        scene.removeEventListener("pointermove", onPointerMove);
        scene.removeEventListener("pointerup", onPointerUp);
        scene.removeEventListener("pointercancel", onPointerUp);
        scene.removeEventListener("pointerleave", onPointerUp);
        scene.removeEventListener("keydown", onKeyDown);
      }
      cleanupShowcase();
      cleanupEffects();
    };
  }, []);
}
