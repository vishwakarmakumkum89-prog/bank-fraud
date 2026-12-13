import { useLayoutEffect, useRef } from "react";
import { SectionTag } from "../ui/SectionTag";
import { CountUp, Reveal, RevealWords } from "../ui/Reveal";
import { formatInt, formatPercent } from "../../lib/format";
import { gsap } from "../../lib/gsap";
import { usePrefersReducedMotion } from "../../hooks/useEnvironment";
import type { Summary } from "../../types/data";

function HourBarcode({ summary }: { summary: Summary }) {
  const max = Math.max(...summary.hourly.bins.map((b) => b.total));
  const maxFraud = Math.max(...summary.hourly.bins.map((b) => b.fraud), 1);
  return (
    <div className="mt-8">
      <div className="flex h-24 items-end gap-[3px]" aria-hidden="true">
        {summary.hourly.bins.map((bin) => (
          <div key={bin.hour} className="flex flex-1 flex-col justify-end gap-[2px]">
            <div
              className="w-full bg-signal/80"
              style={{ height: `${(bin.fraud / maxFraud) * 32}%` }}
            />
            <div
              className="w-full bg-white/14 transition-colors duration-300 hover:bg-electric/60"
              style={{ height: `${(bin.total / max) * 68}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-between font-mono text-[9px] tracking-[0.16em] text-faint">
        <span>T+00:00</span>
        <span>48 ELAPSED HOURS · VOLUME / FRAUD LABELS</span>
        <span>T+48:00</span>
      </div>
    </div>
  );
}

function RatioField() {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = usePrefersReducedMotion();
  const cells = 29 * 20;
  const fraudIndex = 317;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const rects = el.querySelectorAll("rect");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        rects,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.5,
          stagger: { each: 0.0018, from: "random" },
          ease: "power1.out",
          scrollTrigger: { trigger: el, start: "top 84%", once: true },
        }
      );
    }, el);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <svg
      ref={ref}
      viewBox="0 0 290 200"
      className="mt-7 w-full max-w-[340px]"
      role="img"
      aria-label="Grid of 580 transactions with one fraudulent transaction highlighted"
    >
      {Array.from({ length: cells }).map((_, i) => {
        const x = (i % 29) * 10;
        const y = Math.floor(i / 29) * 10;
        const fraud = i === fraudIndex;
        return (
          <rect
            key={i}
            x={x + 1}
            y={y + 1}
            width={fraud ? 6 : 4}
            height={fraud ? 6 : 4}
            rx={fraud ? 3 : 2}
            fill={fraud ? "#ff8a66" : "rgba(255,255,255,0.17)"}
          />
        );
      })}
    </svg>
  );
}

export function Scale({ summary }: { summary: Summary }) {
  return (
    <section id="scale" className="relative scroll-mt-16 px-6 py-32 md:px-10 md:py-48">
      <div className="mx-auto max-w-[1600px]">
        <SectionTag index="01" label="The Scale" />

        <div className="mt-12 grid grid-cols-12 gap-8 md:mt-16">
          <RevealWords
            className="col-span-12 font-display text-[clamp(2.7rem,6.6vw,6.8rem)] font-light leading-[0.95] tracking-[-0.035em] text-silver lg:col-span-9"
            lines={["A NUMBER IS", "NEVER JUST A", "NUMBER."]}
            accentLine={1}
            accentClassName="font-serif-i font-normal text-mist"
          />
          <Reveal className="col-span-12 flex items-end lg:col-span-3">
            <p className="max-w-sm text-[13px] leading-[1.85] text-mist">
              One anonymized research dataset: two days of European card activity
              from September 2013. Every figure on this page is computed from those
              records — not from a live feed and not from a synthetic estimate.
            </p>
          </Reveal>
        </div>

        <div className="mt-20 grid grid-cols-12 gap-x-8 gap-y-16 border-t border-white/10 pt-10 md:mt-28">
          <Reveal className="col-span-12 lg:col-span-6">
            <p className="eyebrow">Transactions observed</p>
            <p className="mt-4 font-display text-[clamp(3.4rem,7.6vw,7.4rem)] font-light leading-none tracking-[-0.045em] text-silver">
              <CountUp value={summary.overview.transactions} format={formatInt} />
            </p>
            <p className="mt-5 max-w-md text-[12.5px] leading-relaxed text-mist">
              48 elapsed hours, 30 published features, zero missing cells. The
              barcode below is the actual hourly rhythm: quiet periods, surges, and
              the sparse coral marks where fraud was labelled.
            </p>
            <HourBarcode summary={summary} />
          </Reveal>

          <Reveal className="col-span-12 sm:col-span-6 lg:col-span-3" delay={0.08}>
            <p className="eyebrow">Fraudulent</p>
            <p className="mt-4 font-display text-[clamp(3.4rem,6vw,5.8rem)] font-light leading-none tracking-[-0.045em] text-signal">
              <CountUp value={summary.overview.fraud} format={formatInt} />
            </p>
            <p className="mt-5 text-[12.5px] leading-relaxed text-mist">
              Labelled fraud. That is {formatPercent(summary.overview.fraudPercent, 4)} of
              the dataset — a {summary.overview.legitPerFraud.toFixed(0)}:1 imbalance
              that punishes lazy accuracy scores.
            </p>
            <p className="mt-6 font-mono text-[10px] leading-relaxed text-faint">
              A model that always answers “legitimate” is 99.83% accurate and
              detects nothing.
            </p>
          </Reveal>

          <Reveal className="col-span-12 sm:col-span-6 lg:col-span-3" delay={0.16}>
            <p className="eyebrow">One in {Math.round(summary.overview.legitPerFraud)}</p>
            <RatioField />
            <p className="mt-4 max-w-[300px] text-[11.5px] leading-relaxed text-faint">
              Each cell stands for one transaction in a representative block of 580.
              The single coral cell is the fraudulent one. Rarity is the story.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default Scale;