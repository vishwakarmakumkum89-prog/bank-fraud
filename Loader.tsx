import { useEffect, useRef, useState } from "react";

interface LoaderProps {
  dataProgress: number;
  dataReady: boolean;
  onDone: () => void;
}

/** Cinematic but brief loading curtain. Exits once data + minimum time are ready. */
export function Loader({ dataProgress, dataReady, onDone }: LoaderProps) {
  const [display, setDisplay] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(false);
  const startRef = useRef(performance.now());

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const elapsed = performance.now() - startRef.current;
      const timeProgress = Math.min(elapsed / 1500, 1);
      const target = dataReady
        ? 100
        : Math.min(92, Math.max(timeProgress * 78, dataProgress * 100));
      const alpha = 1 - Math.exp(-dt * 6);
      setDisplay((prev) => {
        const next = prev + (target - prev) * alpha;
        return Math.abs(target - next) < 0.1 ? target : next;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [dataProgress, dataReady]);

  useEffect(() => {
    if (display >= 99.9 && dataReady && !doneRef.current) {
      doneRef.current = true;
      const timeout = window.setTimeout(() => {
        setLeaving(true);
        window.setTimeout(onDone, 900);
      }, 250);
      return () => window.clearTimeout(timeout);
    }
  }, [display, dataReady, onDone]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col justify-between bg-ink px-6 py-8 transition-transform duration-[900ms] ease-[cubic-bezier(0.76,0,0.24,1)] md:px-12 md:py-10 ${
        leaving ? "-translate-y-full" : "translate-y-0"
      }`}
      aria-hidden={leaving}
    >
      <div className="flex items-center justify-between">
        <span className="font-display text-sm font-medium tracking-[0.32em] text-silver">
          TRACE
        </span>
        <span className="eyebrow">Fraud intelligence / 2013 dataset</span>
      </div>
      <div className="flex items-end justify-between gap-8">
        <p className="max-w-xs font-serif-i text-2xl text-mist md:text-3xl">
          The art of seeing
          <br />
          what others miss.
        </p>
        <span className="font-display text-6xl font-light tabular-nums text-silver md:text-8xl">
          {String(Math.round(display)).padStart(3, "0")}
        </span>
      </div>
      <div className="h-px w-full bg-white/10">
        <div
          className="h-px bg-electric transition-[width] duration-150 ease-out"
          style={{ width: `${display}%` }}
        />
      </div>n    </div>
  );
}

export function TraceMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 34 22"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M1 17.5C6 17.5 6.5 4 12 4C17.5 4 17 14 22.5 14C28 14 28.5 8 33 8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="33" cy="8" r="1.8" fill="currentColor" />
    </svg>
  );
}