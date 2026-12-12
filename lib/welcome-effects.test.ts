import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import welcomeMarkup from "../app/welcome/welcome-markup";
import { initWelcomeEffects } from "./welcome-effects";

class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe("initWelcomeEffects", () => {
  beforeEach(() => {
    document.body.innerHTML = welcomeMarkup;
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 1));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("clears generated store buttons before the effect is initialized again", () => {
    const cleanup = initWelcomeEffects();
    expect(document.querySelectorAll("#store button")).toHaveLength(4);

    cleanup();

    const cleanupAfterReinitialization = initWelcomeEffects();
    expect(document.querySelectorAll("#store button")).toHaveLength(4);
    cleanupAfterReinitialization();
  });
});
