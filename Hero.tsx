import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { ArrowDownRight } from "lucide-react";
import { gsap } from "../../lib/gsap";
import { usePrefersReducedMotion, useWebGLSupport } from "../../hooks/useEnvironment";
import { formatAmount, formatTime } from "../../lib/format";
import type { Explorer } from "../../types/data";

const HeroScene = lazy(() => import("./HeroScene"));

interface HeroProps {
  ready: boolean;
  explorer: Explorer;
}

export function Hero({ ready, explorer }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollRef = useRef(0);
  const [active, setActive] = useState(true);
  const reduced = usePrefersReducedMotion();
  const webgl = useWebGLSupport();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: "100px" }
    );
    observer.observe(section);

    const onScroll = () => {
      const rect = section.getBoundingClientRect();
      scrollRef.current = Math.min(1, Math.max(0, -rect.top / window.innerHeight));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.fromTo(
        ".hero-word",
        { yPercent: 120 },
        { yPercent: 0, duration: 1.35, stagger: 0.06 },
        0.1
      )
        .fromTo(
          ".hero-fade",
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 1, stagger: 0.08 },
          0.65
        )
        .fromTo(
          ".hero-scene",
          { opacity: 0, scale: 1.04 },
          { opacity: 1, scale: 1, duration: 1.8, ease: "power3.out" },
          0.2
        );
    }, sectionRef);
    return () => ctx.revert();
  }, [ready]);

  const tickerRows = explorer.rows.slice(0, 22);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative flex min-h-[100svh] flex-col overflow-hidden"
      aria-label="TRACE — Every transaction leaves a trace"
    >
      {/* Environment */}
      <div className="hero-scene absolute inset-0 opacity-0">
        {webgl ? (
          <Suspense fallback={null}>
            <HeroScene reduced={reduced} active={active} scrollRef={scrollRef} />
          </Suspense>
        ) : (
          <div className="absolute right-[8%] top-[24%] h-[42vmin] w-[42vmin] rounded-full bg-[radial-gradient(circle_at_32%_28%,rgba(255,255,255,0.2),rgba(91,124,255,0.12)_42%,rgba(8,8,10,0)_70%)] blur-[2px]" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_70%_42%,transparent_30%,rgba(8,8,10,0.55)_78%,#08080a_100%)]" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-6 pb-0 pt-28 md:px-10 md:pt-32">
        <div className="hero-fade flex items-center gap-3 opacity-0">
          <span className="h-px w-8 bg-electric" />
          <span className="eyebrow">An immersive fraud intelligence experience</span>
        </div>

        <div className="mt-auto">
          <h1 className="font-display text-[clamp(3.1rem,9.4vw,9.6rem)] font-light leading-[0.9] tracking-[-0.045em] text-silver">
            <span className="reveal-mask block overflow-hidden pb-[0.06em]">
              {"EVERY TRANSACTION".split(" ").map((word, i) => (
                <span key={word} className="hero-word inline-block">
                  {word}
                  {i === 0 ? "\u00A0" : ""}
                </span>
              ))}
            </span>
            <span className="reveal-mask block overflow-hidden pb-[0.08em]">
              <span className="hero-word inline-block">LEAVES&nbsp;A&nbsp;</span>
              <span className="hero-word font-serif-i inline-block font-normal tracking-[-0.02em] text-electric">
                TRACE.
              </span>
            </span>
          </h1>

          <div className="mt-8 flex flex-col gap-8 pb-10 md:mt-10 md:flex-row md:items-end md:justify-between md:pb-12">
            <p className="hero-fade max-w-md text-[13px] leading-relaxed text-mist opacity-0 md:text-sm">
              Behind millions of transactions are patterns waiting to be discovered.
              Explore the hidden signals behind financial fraud — through 284,807 real
              transactions, not a simulation of one.
            </p>

            <div className="hero-fade flex items-center gap-8 opacity-0">
              <div className="hidden items-center gap-3 lg:flex">
                <span className="relative block h-10 w-px overflow-hidden bg-white/15">
                  <span className="absolute left-0 top-0 h-1/2 w-px animate-[scrollcue_2.2s_ease-in-out_infinite] bg-electric" />
                </span>
                <span className="eyebrow">Scroll to follow</span>
              </div>
              <a
                href="#scale"
                onClick={(e) => {
                  e.preventDefault();
                  document.querySelector("#scale")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="group relative flex h-[104px] w-[104px] items-center justify-center rounded-full border border-white/20 transition-colors duration-500 hover:border-electric md:h-[118px] md:w-[118px]"
                data-hover
              >
                <span className="absolute inset-0 rounded-full bg-electric/0 transition-colors duration-500 group-hover:bg-electric/10" />
                <span className="flex flex-col items-center gap-2">
                  <span className="font-mono text-[9px] uppercase tracking-[0.24em] text-silver">
                    Explore
                  </span>
                  <ArrowDownRight
                    size={15}
                    strokeWidth={1.3}
                    className="text-electric transition-transform duration-500 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                  />
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Live slice of the real dataset */}
      <div className="hero-fade relative z-10 overflow-hidden border-t border-white/[0.07] py-3 opacity-0">
        <div className="ticker-track flex w-max items-center gap-10 whitespace-nowrap">
          {[...tickerRows, ...tickerRows].map((row, i) => (
            <span
              key={`${row[0]}-${i}`}
              className="flex items-center gap-4 font-mono text-[9px] tracking-[0.12em] text-faint"
            >
              <span className="text-mist">{formatTime(row[1])}</span>
              <span>AMT {formatAmount(row[2])}</span>
              <span>V17 {row[4].toFixed(2)}</span>
              <span className={row[3] === 1 ? "text-signal" : "text-faint"}>
                {row[3] === 1 ? "FRAUD" : "LEGIT"}
              </span>
              <span className="h-1 w-1 rounded-full bg-white/15" />
            </span>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes scrollcue {
          0% { transform: translateY(-100%); }
          55% { transform: translateY(120%); }
          100% { transform: translateY(120%); }
        }
      `}</style>
    </section>
  );
}

export default Hero;