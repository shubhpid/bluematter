import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Reveal, SplitWords } from "./motion";
import NeuralField from "./NeuralField";
import ThoughtAscii from "./ThoughtAscii";

const loadBrainCard = () => import("./BrainCard");
const BrainCard = lazy(loadBrainCard);

/**
 * The three.js brain is the heaviest thing on the page (~140 kB gzipped plus mesh and shader setup), so it
 * stays out of the initial load: the chunk downloads once the page is idle, and the scene is only built as
 * the reader starts scrolling towards it.
 */
function DeferredBrain() {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let idle = 0;
    const prefetch = () => {
      const ric = window.requestIdleCallback;
      idle = ric
        ? ric(() => void loadBrainCard(), { timeout: 4000 })
        : window.setTimeout(() => void loadBrainCard(), 1500);
    };
    if (document.readyState === "complete") prefetch();
    else window.addEventListener("load", prefetch, { once: true });

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setMounted(true);
        io.disconnect();
      },
      // Half a screen of lead: the hero's sticky scroll gives the scene time to build before it shows.
      { rootMargin: "50% 0px" }
    );
    io.observe(el);

    return () => {
      io.disconnect();
      window.removeEventListener("load", prefetch);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  const placeholder = (
    <div
      className="flex h-full items-center justify-center rounded-lg border border-ink-line bg-ink/90 px-6 text-center font-mono text-sm text-slate-light"
      role="status"
    >
      Loading the brain…
    </div>
  );

  return (
    <div ref={ref} className="h-[26rem] w-full sm:h-[32rem] lg:h-[36rem]">
      {mounted ? (
        <Suspense fallback={placeholder}>
          <BrainCard className="h-full w-full" />
        </Suspense>
      ) : (
        placeholder
      )}
    </div>
  );
}

/** Interactive sandbox right after the hero: the ASCII brain, a reactive neural field and a word decoder. */
export default function PlaygroundSection() {
  return (
    <section
      id="playground"
      aria-labelledby="playground-title"
      className="relative overflow-hidden py-24 md:py-32"
    >
      <NeuralField className="absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
      <div className="container relative flex flex-col gap-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <h2
            id="playground-title"
            className="type-h2 max-w-2xl text-balance text-4xl text-paper md:text-5xl"
          >
            <SplitWords text="Go on, Play with the brain." />
          </h2>
          <Reveal delay={0.15}>
            <p className="max-w-md text-pretty leading-relaxed text-slate-light">
              Drag it. Shake it. See what happens.
            </p>
          </Reveal>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Reveal y={40}>
            <DeferredBrain />
          </Reveal>
          <Reveal y={40} delay={0.1}>
            <ThoughtAscii />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
