import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initWelcomeEffects } from "./welcome-effects";

const welcomeFixture = `
  <header id="top" class="hero"><div id="stage" class="stage"><div class="rise"><div id="scene" class="scene"><div id="card" class="card">
    <img class="ib" src="/images/kartia-design-boys.webp"><img class="ig" src="/images/kartia-design-girls.webp"><img class="io" src="/images/kartia-design-obsidian.webp">
  </div></div><div class="chips" id="chips"></div><div id="ped"><div id="lq"></div></div><div class="call"></div></div>
  <button class="ghost"><img></button><button class="ghost"><img></button>
  <div id="pick"><button data-k="b"><img></button><button data-k="g"><img></button><button data-k="o"><img></button></div>
  <div class="ri" id="ri"></div><div id="mq"></div>
  <div id="rules"></div><div id="pay"></div><div id="store"></div><div id="hist"></div>
  <span id="bal">1250</span><span id="mer">1250</span><span id="lvl"></span><div id="msg"></div>
`;

class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe("initWelcomeEffects", () => {
  beforeEach(() => {
    document.body.innerHTML = welcomeFixture;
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
