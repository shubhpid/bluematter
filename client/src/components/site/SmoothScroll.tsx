import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

/**
 * Offscreen sections use `content-visibility: auto` and report an estimated height until first rendered.
 * Before an in-page link is resolved, lay them all out once so the target offset is exact; the browser then
 * remembers each real height, so the reveal can be dropped again after a frame or two.
 */
function revealSectionsForAnchor(event: MouseEvent, lenis: Lenis | undefined) {
  const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
  if (!link) return;
  const root = document.documentElement;
  root.classList.add("cv-reveal");
  void root.offsetHeight;
  // Lenis caches the scroll limit; refresh it now that the page has its full height, or the jump is clamped.
  lenis?.resize();
  requestAnimationFrame(() =>
    requestAnimationFrame(() => root.classList.remove("cv-reveal"))
  );
}

/** Gentle wheel scrolling without section snapping or input locks. */
export default function SmoothScroll() {
  useEffect(() => {
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    let lenis: Lenis | undefined;

    const update = () => {
      lenis?.destroy();
      lenis = undefined;
      if (motionPreference.matches) return;

      lenis = new Lenis({
        autoRaf: true,
        smoothWheel: true,
        wheelMultiplier: 0.8,
        lerp: 0.065,
        // Keep native touch momentum and nested horizontal sliders responsive.
        syncTouch: false,
        allowNestedScroll: true,
        virtualScroll: ({ deltaX, deltaY, event }) =>
          !event.shiftKey && Math.abs(deltaY) >= Math.abs(deltaX),
        anchors: true,
      });
    };

    // Capture phase, so this runs before Lenis (or the browser) measures the link target.
    const onClick = (event: MouseEvent) =>
      revealSectionsForAnchor(event, lenis);
    window.addEventListener("click", onClick, true);
    update();
    motionPreference.addEventListener("change", update);
    return () => {
      window.removeEventListener("click", onClick, true);
      motionPreference.removeEventListener("change", update);
      lenis?.destroy();
    };
  }, []);

  return null;
}
