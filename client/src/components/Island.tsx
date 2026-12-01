import {
  Suspense,
  use,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

/** True while the client is about to hydrate prerendered markup (false in dev, where the root starts empty). */
const hydratingPrerender =
  typeof document !== "undefined" &&
  !!document.getElementById("root")?.firstElementChild;

type Gate = { promise: Promise<void>; open: () => void };

function createGate(): Gate {
  let open = () => {};
  const promise = new Promise<void>(resolve => (open = resolve));
  return { promise, open };
}

/** Suspends until the gate opens. While suspended during hydration, React keeps the server HTML in place. */
function Gated({ gate, children }: { gate: Gate | null; children: ReactNode }) {
  if (gate) use(gate.promise);
  return children;
}

/**
 * A below-the-fold page section that hydrates lazily.
 *
 * The section's prerendered HTML is visible immediately; its JavaScript (event handlers, canvases, scroll
 * effects) only starts once it comes within about a screen of the viewport. That keeps the initial page load
 * from hydrating the whole page in one go. On the dev server (no prerendered HTML) it renders normally.
 */
export default function Island({
  children,
  skipOffscreen = true,
}: {
  children: ReactNode;
  /** Let the browser skip rendering the section while offscreen (`content-visibility: auto`). */
  skipOffscreen?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Never changes after mount: updating a still-dehydrated boundary would make React discard its server HTML.
  const [gate] = useState(() => (hydratingPrerender ? createGate() : null));

  useEffect(() => {
    if (!gate) return;
    const target = ref.current?.firstElementChild;
    if (!target) {
      gate.open();
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        gate.open();
      },
      { rootMargin: "100% 0px" }
    );
    io.observe(target);
    return () => io.disconnect();
  }, [gate]);

  return (
    <div
      ref={ref}
      data-island
      data-skip-offscreen={skipOffscreen || undefined}
      className="contents"
    >
      <Suspense fallback={null}>
        <Gated gate={gate}>{children}</Gated>
      </Suspense>
    </div>
  );
}
