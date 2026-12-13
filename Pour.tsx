import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { VesselFallback } from "./VesselScene";
import { usePourProgress } from "../../hooks/useTraceData";
import { usePrefersReducedMotion, useWebGLSupport } from "../../hooks/useEnvironment";
import { formatInt, formatPercent } from "../../lib/format";
import type { Summary } from "../../types/data";

const VesselScene = lazy(() => import("./VesselScene"));

const STAGE_META = [
  { key: "collection", name: "Collection", range: "00—20" },
  { key: "analysis", name: "Analysis", range: "20—40" },
  { key: "patterns", name: "Patterns", range: "40—60" },
  { key: "detection", name: "Detection", range: "60—80" },
  { key: "intelligence", name: "Intelligence", range: "80—100" },
];

export function Pour({ summary }: { summary: Summary }) {
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const reduced = usePrefersReducedMotion();
  const webgl = useWebGLSupport();
  const { progressRef, stage, percent } = usePourProgress(
    sectionRef,
    STAGE_META.length,
    reduced
  );

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: "200px" }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      if (railRef.current) {
        railRef.current.style.setProperty(
          "--p",
          progressRef.current.toFixed(4)
        );
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [progressRef]);

  const stages = [
    {
      title: "The vessel is empty.",
      body: "Every analytical system begins the same way: with an undifferentiated stream of events. In the published dataset, 284,807 card transactions enter the frame — two days of anonymized European card activity.",
      metric: `${formatInt(summary.overview.transactions)} published transactions`,
      metricLabel: "Input",
    },
    {
      title: "The stream becomes a sample.",
      body: "Records are checked for missing values and exact duplicates. Duplicates leave the modelling set so no transaction can appear on both sides of a train/test split. Nothing is imputed, invented or rebalanced by fabrication.",
      metric: `${formatInt(summary.cleaning.duplicateRowsRemoved)} duplicates removed`,
      metricLabel: "Cleaning",
    },
    {
      title: "Structure rises to the surface.",
      body: "With V1–V28 and Amount placed on comparable scales, correlation exposes where the label concentrates. V17, V14 and V12 carry the strongest linear relationship with fraud — direction and magnitude, not a black box.",
      metric: "V17 −0.326 · V14 −0.303 · V12 −0.261",
      metricLabel: "Pearson r",
    },
    {
      title: "The unusual becomes visible.",
      body: "492 published transactions are labelled fraud. Inside the vessel they stop hiding in the distribution — a small minority, made legible without inflating the claim or the sample.",
      metric: `${summary.overview.fraud} fraud / ${formatPercent(
        summary.overview.fraudPercent,
        4
      )} of all records`,
      metricLabel: "Observed labels",
    },
    {
      title: "Evidence leaves the vessel.",
      body: "A class-balanced logistic baseline is evaluated on held-out transactions it never saw during training. The result is a measured starting point for analysis — not a live system and not a production claim.",
      metric: `ROC AUC ${summary.model.rocAuc.toFixed(3)} · AP ${summary.model.averagePrecision.toFixed(
        3
      )}`,
      metricLabel: "Held-out model",
    },
  ];

  const current = stages[stage];

  return (
    <section id="pour" ref={sectionRef} className="relative h-[560vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden border-y border-white/[0.06] bg-ink-2">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_44%,rgba(91,124,255,0.055),transparent_70%)]" />

        {/* Header */}
        <div className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-[1600px] items-center justify-between px-6 pt-24 md:px-10 md:pt-28">
          <div className="flex items-center gap-4">
            <span className="font-mono text-[10px] tracking-[0.2em] text-electric">02</span>
            <span className="h-px w-10 bg-white/20" />
            <span className="eyebrow">Pour / Scroll-linked analysis</span>
          </div>
          <span className="eyebrow hidden md:block">The glass remembers the data</span>
        </div>

        <div className="mx-auto grid h-full max-w-[1600px] grid-cols-12 gap-4 px-6 pb-8 pt-36 md:px-10 md:pb-10 md:pt-40">
          {/* Stage narrative */}
          <div className="col-span-12 flex items-end md:col-span-3 md:items-center">
            <div key={stage} className="stage-enter w-full md:pb-6">
              <div className="flex items-baseline gap-4">
                <span className="font-display text-5xl font-light tabular-nums text-white/15 md:text-6xl">
                  0{stage + 1}
                </span>
                <div>
                  <p className="eyebrow text-electric">{STAGE_META[stage].name}</p>
                  <p className="mt-1 font-mono text-[9px] tracking-[0.18em] text-faint">
                    SCROLL {STAGE_META[stage].range}%
                  </p>
                </div>
              </div>
              <h3 className="mt-5 max-w-xs font-display text-[26px] font-light leading-[1.12] tracking-[-0.02em] text-silver md:text-[32px]">
                {current.title}
              </h3>
              <p className="mt-4 hidden max-w-sm text-[12.5px] leading-[1.8] text-mist md:block">
                {current.body}
              </p>
              <div className="mt-5 border-t border-white/10 pt-4 md:mt-7">
                <p className="eyebrow text-[9px]">{current.metricLabel}</p>
                <p className="mt-2 font-mono text-[11px] leading-relaxed text-silver">
                  {current.metric}
                </p>
              </div>
            </div>
          </div>

          {/* The vessel */}
          <div className="relative col-span-12 min-h-[38svh] md:col-span-6 md:min-h-0">
            <div className="absolute inset-0">
              {webgl ? (
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center">
                      <div className="vessel-fallback" />
                    </div>
                  }
                >
                  <VesselScene progressRef={progressRef} reduced={reduced} active={active} />
                </Suspense>
              ) : (
                <VesselFallback progressRef={progressRef} />
              )}
            </div>
            <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span className="font-mono text-[8px] uppercase tracking-[0.24em] text-faint">
                Fig. 02 — Liquid level bound to scroll
              </span>
            </div>
          </div>

          {/* Progress rail */}
          <div className="col-span-12 flex flex-row items-center gap-6 md:col-span-3 md:flex-col md:items-end md:justify-center md:gap-8">
            <div className="flex items-baseline gap-2 md:flex-col md:items-end">
              <span className="font-display text-3xl font-light tabular-nums text-silver md:text-5xl">
                {String(percent).padStart(2, "0")}
              </span>
              <span className="eyebrow">% poured</span>
            </div>

            <div className="relative h-px flex-1 md:h-56 md:w-px md:flex-none">
              <div className="absolute inset-0 bg-white/12" />
              <div
                ref={railRef}
                className="absolute inset-0 origin-left bg-electric md:origin-top"
                style={{ transform: "scaleX(0)" }}
              />
              {STAGE_META.map((meta, i) => (
                <span
                  key={meta.key}
                  className={`absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full transition-colors duration-300 md:left-1/2 md:top-auto md:-translate-x-1/2 md:translate-y-0 ${
                    i <= stage ? "bg-electric" : "bg-white/20"
                  }`}
                  style={{
                    left: `${(i / (STAGE_META.length - 1)) * 100}%`,
                    top: undefined,
                  }}
                />
              ))}
            </div>

            <ol className="hidden space-y-2.5 md:block">
              {STAGE_META.map((meta, i) => (
                <li
                  key={meta.key}
                  className={`flex items-center justify-end gap-3 font-mono text-[9px] uppercase tracking-[0.18em] transition-colors duration-300 ${
                    i === stage ? "text-silver" : "text-faint"
                  }`}
                >
                  {meta.name}
                  <span
                    className={`h-px transition-all duration-300 ${
                      i === stage ? "w-6 bg-electric" : "w-3 bg-white/15"
                    }`}
                  />
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <style>{`
        .rail-fill { transform: scaleX(var(--p, 0)); }
        .rail-tick { left: var(--pos); }
        @media (min-width: 768px) {
          .rail-fill { transform: scaleY(var(--p, 0)); }
          .rail-tick { left: 50%; bottom: var(--pos); top: auto; }
        }
        @keyframes stageIn {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .stage-enter { animation: stageIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @media (prefers-reduced-motion: reduce) {
          .stage-enter { animation: none; }
        }
      `}</style>
    </section>
  );
}

export default Pour;