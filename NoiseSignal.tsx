import { useEffect, useRef, useState } from "react";
import { SectionTag } from "../ui/SectionTag";
import { RevealWords } from "../ui/Reveal";
import { usePrefersReducedMotion } from "../../hooks/useEnvironment";
import { clamp, formatAmount, formatTime } from "../../lib/format";
import type { Embedding } from "../../types/data";

type Layout = { nx: number; ny: number; stagger: number; size: number; phase: number };

export function NoiseSignal({ embedding }: { embedding: Embedding }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!section || !canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const points = embedding.points;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let target = 0;
    let current = 0;
    let morph = 0;
    let lastTime = performance.now();
    let hoverIndex = -1;
    const mouse = { x: -9999, y: -9999, inside: false };
    let lastChapter = 0;

    // Deterministic noise layouts for every real observation.
    let seed = 11;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const layouts: Layout[] = points.map((point) => {
      const isFraud = point[2] === 1;
      const band = random();
      const spread = isFraud ? 0.42 : 0.19;
      return {
        nx: 0.08 + random() * 0.84,
        ny: clamp(0.18 + band * 0.62 + (random() - 0.5) * spread, 0.05, 0.95),
        stagger: random() * 0.36,
        size: isFraud ? 1.25 + random() * 0.8 : 0.55 + random() * 0.85,
        phase: random() * Math.PI * 2,
      };
    });

    const spanX = embedding.bounds.xMax - embedding.bounds.xMin || 1;
    const spanY = embedding.bounds.yMax - embedding.bounds.yMin || 1;
    const signal: { x: number; y: number }[] = points.map((p) => ({
      x: 0.06 + ((p[0] - embedding.bounds.xMin) / spanX) * 0.88,
      y: 0.94 - ((p[1] - embedding.bounds.yMin) / spanY) * 0.88,
    }));

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    const measure = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = section.offsetHeight - window.innerHeight;
      target = clamp(-rect.top / Math.max(scrollable, 1));
    };

    const positionFor = (i: number, time: number) => {
      const layout = layouts[i];
      const local = clamp((morph * 1.38 - layout.stagger) / 1, 0, 1);
      const eased = local * local * (3 - 2 * local);
      const drift = reduced ? 0 : Math.sin(time * 0.35 + layout.phase) * 0.0045;
      const nx = layout.nx + (signal[i].x - layout.nx) * eased;
      const ny = layout.ny + (signal[i].y - layout.ny) * eased + drift * (1 - eased);
      return { x: nx * width, y: ny * height, t: eased };
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      // Quiet axis frame appears with the projection.
      if (morph > 0.4) {
        const alpha = clamp((morph - 0.4) / 0.35) * 0.12;
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(width * 0.06, height * 0.06);
        ctx.lineTo(width * 0.06, height * 0.94);
        ctx.lineTo(width * 0.94, height * 0.94);
        ctx.stroke();
      }

      let nearest = -1;
      let nearestDist = 26;
      const render: { x: number; y: number; i: number }[] = [];

      for (let i = 0; i < points.length; i++) {
        const { x, y } = positionFor(i, time);
        render.push({ x, y, i });
        if (mouse.inside) {
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearest = i;
          }
        }
      }
      hoverIndex = nearest;

      for (const item of render) {
        const point = points[item.i];
        const layout = layouts[item.i];
        const isFraud = point[2] === 1;
        const isHover = item.i === hoverIndex;
        const radius = layout.size * (isHover ? 2.4 : 1);
        ctx.beginPath();
        ctx.arc(item.x, item.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isFraud
          ? `rgba(255, 138, 102, ${isHover ? 1 : 0.86})`
          : `rgba(159, 170, 196, ${isHover ? 0.95 : 0.34 + morph * 0.12})`;
        ctx.fill();
        if (isHover) {
          ctx.beginPath();
          ctx.arc(item.x, item.y, radius + 6, 0, Math.PI * 2);
          ctx.strokeStyle = isFraud
            ? "rgba(255,138,102,0.5)"
            : "rgba(159,170,196,0.4)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      const tooltip = tooltipRef.current;
      if (tooltip) {
        if (nearest >= 0) {
          const point = points[nearest];
          const px = render.find((r) => r.i === nearest)!;
          tooltip.style.opacity = "1";
          tooltip.style.transform = `translate(${Math.min(
            px.x + 18,
            width - 176
          )}px, ${Math.max(px.y - 74, 8)}px)`;
          tooltip.innerHTML = `
            <div class="flex items-center justify-between gap-4">
              <span class="${point[2] === 1 ? "text-signal" : "text-mist"}">${
            point[2] === 1 ? "FRAUD LABEL" : "LEGITIMATE"
          }</span>
              <span class="text-faint">${formatTime(point[4])}</span>
            </div>
            <div class="mt-1.5 text-silver">AMOUNT ${formatAmount(point[3])}</div>
            <div class="mt-1 text-faint">PC1 ${point[0].toFixed(2)} · PC2 ${point[1].toFixed(
            2
          )}</div>`;
        } else {
          tooltip.style.opacity = "0";
        }
      }
    };

    const tick = (ms: number) => {
      measure();
      const dt = Math.min((ms - lastTime) / 1000, 0.1);
      lastTime = ms;
      const alpha = 1 - Math.exp(-dt * 8);
      current = reduced ? target : current + (target - current) * alpha;
      if (Math.abs(target - current) < 0.0001) current = target;
      morph = clamp((current - 0.16) / 0.62);
      const nextChapter = current > 0.5 ? 1 : 0;
      if (nextChapter !== lastChapter) {
        lastChapter = nextChapter;
        setChapter(nextChapter);
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${morph})`;
      }
      draw(ms / 1000);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
      mouse.inside = true;
    };
    const onLeave = () => {
      mouse.inside = false;
      hoverIndex = -1;
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [embedding, reduced]);

  return (
    <section id="noise" ref={sectionRef} className="relative h-[310vh] scroll-mt-16">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-[1600px] grid-cols-12 gap-8 px-6 md:px-10">
          <div className="col-span-12 md:col-span-5">
            <SectionTag
              index={chapter === 0 ? "02" : "03"}
              label={chapter === 0 ? "The Noise" : "The Signal"}
            />

            <div className="relative mt-8 min-h-[270px] md:min-h-[340px]">
              <div
                className={`absolute inset-0 transition-all duration-700 ${
                  chapter === 0
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none -translate-y-4 opacity-0"
                }`}
              >
                <RevealWords
                  lines={["HIDDEN INSIDE", "THE ORDINARY."]}
                  className="font-display text-[clamp(2.4rem,4.8vw,5rem)] font-light leading-[0.96] tracking-[-0.03em] text-silver"
                  accentLine={1}
                  accentClassName="font-serif-i font-normal text-mist"
                />
                <p className="mt-7 max-w-md text-[13px] leading-[1.85] text-mist">
                  At first glance, every transaction looks like every other: an
                  undifferentiated field of ordinary events. But 492 observations
                  carry a different label — and a label is where seeing begins.
                </p>
              </div>

              <div
                className={`absolute inset-0 transition-all duration-700 ${
                  chapter === 1
                    ? "translate-y-0 opacity-100"
                    : "pointer-events-none translate-y-4 opacity-0"
                }`}
              >
                <h3 className="font-display text-[clamp(2.4rem,4.8vw,5rem)] font-light leading-[0.96] tracking-[-0.03em] text-silver">
                  PATTERNS
                  <span className="reveal-mask block">
                    <span className="font-serif-i font-normal text-electric">
                      CHANGE EVERYTHING.
                    </span>
                  </span>
                </h3>
                <p className="mt-7 max-w-md text-[13px] leading-[1.85] text-mist">
                  The same 2,092 observations, positioned by a two-component PCA of
                  V1–V28 and scaled Amount. Nothing is rearranged by hand. Coral
                  points are the observed fraud labels.
                </p>
                <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2 font-mono text-[10px] text-faint">
                  <span>
                    PC1 {(embedding.explainedVariance[0] * 100).toFixed(2)}% VARIANCE
                  </span>
                  <span>
                    PC2 {(embedding.explainedVariance[1] * 100).toFixed(2)}% VARIANCE
                  </span>
                  <span>1,600 LEGIT + 492 FRAUD</span>
                </div>
              </div>
            </div>

            <div className="mt-8 max-w-md">
              <div className="relative h-px bg-white/12">
                <div
                  ref={progressBarRef}
                  className="absolute inset-0 origin-left bg-electric"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
              <div className="mt-3 flex justify-between font-mono text-[9px] tracking-[0.18em] text-faint">
                <span className={chapter === 0 ? "text-electric" : ""}>NOISE</span>
                <span className={chapter === 1 ? "text-electric" : ""}>SIGNAL</span>
              </div>
            </div>
          </div>

          <div className="col-span-12 md:col-span-7">
            <div
              ref={wrapRef}
              className="relative h-[46svh] w-full md:h-[70svh]"
              data-native-cursor
            >
              <canvas
                ref={canvasRef}
                className="absolute inset-0"
                role="img"
                aria-label="Interactive particle field transitioning from transaction noise into a PCA projection with fraud labels highlighted"
              />
              <div
                ref={tooltipRef}
                className="pointer-events-none absolute left-0 top-0 w-[168px] border border-white/12 bg-ink/90 p-3 font-mono text-[9px] leading-relaxed opacity-0 backdrop-blur-md transition-opacity duration-150"
              />
              <div className="pointer-events-none absolute right-0 top-0 text-right">
                <p className="font-mono text-[9px] tracking-[0.18em] text-faint">
                  {chapter === 0 ? "EVENT FIELD / UNPROJECTED" : "PCA / 2 COMPONENTS"}
                </p>
                <p className="mt-2 font-mono text-[9px] text-faint">HOVER TO INSPECT</p>
              </div>
              <div className="pointer-events-none absolute bottom-0 left-0 flex gap-6 font-mono text-[9px] text-faint">
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#9faaC4]/60" />
                  LEGITIMATE
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-signal" />
                  FRAUD LABEL
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default NoiseSignal;