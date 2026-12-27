import { useEffect, useState } from "react";

/**
 * True once the page has scrolled past `threshold` pixels. Drives the
 * header's expanded → compact capsule transition. Reads synchronously on
 * mount so refreshing mid-page never flashes the wrong header state.
 */
export default function useScrolled(threshold = 12) {
  const [scrolled, setScrolled] = useState(
    () => typeof window !== "undefined" && window.scrollY > threshold,
  );

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > threshold);
    };

    // Initial state is read by the useState initializer, so the listener only
    // needs to react to subsequent scrolls.
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [threshold]);

  return scrolled;
}
