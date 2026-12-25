import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// jsdom/Vitest cannot read the bytes of a jsdom Blob through the native
// URL.createObjectURL implementation, so previews use deterministic fake URLs
// in tests instead.
let previewCounter = 0;

URL.createObjectURL = () => {
  previewCounter += 1;
  return `blob:laptop-zone-test-preview-${previewCounter}`;
};

URL.revokeObjectURL = () => {};

// jsdom does not implement ResizeObserver / matchMedia / requestAnimationFrame
// (jsdom lacks layout), but Swiper relies on them to initialise. Provide safe
// no-op implementations so the featured products carousel can mount in tests.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!("ResizeObserver" in globalThis)) {
  globalThis.ResizeObserver = ResizeObserverStub;
}

if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

if (!window.requestAnimationFrame) {
  window.requestAnimationFrame = (callback) =>
    window.setTimeout(() => callback(performance.now()), 16);
  window.cancelAnimationFrame = (id) => window.clearTimeout(id);
}

afterEach(() => {
  cleanup();
});
