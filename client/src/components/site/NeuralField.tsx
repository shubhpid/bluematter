import { useEffect, useRef } from "react";

const RAMP = " .·:-=+*#";
const MAX_BACKING_PIXELS = 4_000_000;

/**
 * Ambient ASCII "neural field" that ripples around the cursor.
 * Pointer-down anywhere in the parent sends an expanding pulse through it.
 */
export default function NeuralField({
  className = "",
}: {
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !parent || !ctx) return;

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    const compact = window.matchMedia(
      "(pointer: coarse), (max-width: 640px)"
    ).matches;
    const cell = compact ? 22 : 16;
    const frameInterval = compact ? 66 : 40;
    let w = 0;
    let h = 0;
    let visible = false;
    let raf = 0;
    let last = 0;
    // Rows painted by the previous frame; only that band (plus the new one) needs clearing.
    let paintedFrom = 0;
    let paintedTo = 0;

    // Glyph sprites: one pre-rendered cell per ramp character. Blitting these is far cheaper than
    // shaping and rasterising thousands of fillText calls every frame.
    const atlas = document.createElement("canvas");
    const atlasCtx = atlas.getContext("2d");
    let glyph = 0;
    const buildAtlas = (dpr: number) => {
      if (!atlasCtx) return;
      glyph = Math.ceil(cell * dpr);
      atlas.width = glyph * RAMP.length;
      atlas.height = glyph;
      atlasCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      atlasCtx.clearRect(0, 0, atlas.width, atlas.height);
      atlasCtx.font = "500 12px ui-monospace, Menlo, monospace";
      atlasCtx.textAlign = "center";
      atlasCtx.textBaseline = "middle";
      atlasCtx.fillStyle = "#00a3ff";
      for (let i = 1; i < RAMP.length; i++)
        atlasCtx.fillText(RAMP[i], (i * glyph) / dpr + cell / 2, cell / 2);
    };

    // Sized from the ResizeObserver callback (which also fires once on observe) rather than by reading
    // clientWidth on mount, which would force a synchronous layout of a section that may not be rendered yet.
    const resize = ([entry]: ResizeObserverEntry[]) => {
      w = entry.contentRect.width;
      h = entry.contentRect.height;
      // Some fields span several screens: keep their entire backing store bounded.
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        compact ? 1.5 : 2,
        Math.sqrt(MAX_BACKING_PIXELS / Math.max(1, w * h))
      );
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildAtlas(dpr);
      paintedFrom = 0;
      paintedTo = 0;
      scheduleFrame();
    };

    // Flat [x0, y0, x1, y1, …] cell centres per ramp level, reused across frames to avoid garbage.
    const buckets: number[][] = Array.from({ length: RAMP.length }, () => []);
    const mouse = { x: -9999, y: -9999 };
    const pulses: { x: number; y: number; t: number }[] = [];
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      Object.assign(mouse, local(e));
      scheduleFrame();
    };
    const onLeave = () => {
      Object.assign(mouse, { x: -9999, y: -9999 });
      scheduleFrame();
    };
    const onDown = (e: PointerEvent) => {
      if (motionPreference.matches) return;
      pulses.push({ ...local(e), t: performance.now() });
      if (pulses.length > 6) pulses.shift();
      scheduleFrame();
    };
    parent.addEventListener("pointermove", onMove);
    parent.addEventListener("pointerleave", onLeave);
    parent.addEventListener("pointerdown", onDown);

    const draw = (t: number) => {
      const reduce = motionPreference.matches;
      const time = reduce ? 0 : t;
      const activePulses = reduce ? [] : pulses;
      const rect = canvas.getBoundingClientRect();
      // Rasterize only the rows currently visible, including a glyph of overscan.
      const firstRow = Math.max(0, Math.floor(-rect.top / cell) - 1);
      const lastRow = Math.min(
        Math.ceil(h / cell),
        Math.ceil((window.innerHeight - rect.top) / cell) + 1
      );

      const clearFrom = Math.min(paintedFrom, firstRow) * cell;
      const clearTo = Math.max(paintedTo, lastRow) * cell;
      if (clearTo > clearFrom)
        ctx.clearRect(0, clearFrom, w, clearTo - clearFrom);
      paintedFrom = firstRow;
      paintedTo = Math.max(firstRow, lastRow);

      const cols = Math.ceil(w / cell);
      for (const bucket of buckets) bucket.length = 0;

      for (let r = firstRow; r < lastRow; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cell + cell / 2;
          const y = r * cell + cell / 2;
          const wave =
            (Math.sin(c * 0.21 + time * 0.0011) *
              Math.cos(r * 0.27 - time * 0.0008) +
              1) *
            0.11;
          const d = Math.hypot(x - mouse.x, y - mouse.y);
          let v =
            wave +
            Math.exp(-d / 120) *
              (0.55 + 0.45 * Math.sin(d * 0.07 - time * 0.009));
          for (const p of activePulses) {
            const age = (t - p.t) / 1000;
            const radius = age * 520;
            const pd = Math.abs(Math.hypot(x - p.x, y - p.y) - radius);
            if (pd < 40) v += (1 - pd / 40) * Math.max(0, 1 - age / 1.6);
          }
          const idx = Math.min(RAMP.length - 1, Math.floor(v * RAMP.length));
          if (idx > 0) buckets[idx].push(x, y);
        }
      }
      for (let i = pulses.length - 1; i >= 0; i--)
        if (t - pulses[i].t > 1600) pulses.splice(i, 1);

      const half = cell / 2;
      for (let i = 1; i < buckets.length; i++) {
        const bucket = buckets[i];
        if (!bucket.length) continue;
        ctx.globalAlpha = 0.12 + (i / (RAMP.length - 1)) * 0.6;
        const sx = i * glyph;
        for (let k = 0; k < bucket.length; k += 2)
          ctx.drawImage(
            atlas,
            sx,
            0,
            glyph,
            glyph,
            bucket[k] - half,
            bucket[k + 1] - half,
            cell,
            cell
          );
      }
      ctx.globalAlpha = 1;
    };
    const tick = (t: number) => {
      raf = 0;
      if (!visible || document.hidden || !w || !h) return;
      if (!motionPreference.matches && t - last < frameInterval) {
        scheduleFrame();
        return;
      }
      last = t;
      draw(t);
      if (!motionPreference.matches) scheduleFrame();
    };
    function scheduleFrame() {
      if (!raf && visible && !document.hidden && w && h)
        raf = requestAnimationFrame(tick);
    }
    function updateAnimation() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      if (motionPreference.matches) pulses.length = 0;
      scheduleFrame();
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateAnimation();
    });
    io.observe(canvas);
    window.addEventListener("scroll", scheduleFrame, { passive: true });
    document.addEventListener("visibilitychange", updateAnimation);
    motionPreference.addEventListener("change", updateAnimation);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", scheduleFrame);
      document.removeEventListener("visibilitychange", updateAnimation);
      motionPreference.removeEventListener("change", updateAnimation);
      parent.removeEventListener("pointermove", onMove);
      parent.removeEventListener("pointerleave", onLeave);
      parent.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
}
