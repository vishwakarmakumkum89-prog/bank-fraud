import { useEffect, useRef, useState } from "react";
import type { TraceData } from "../types/data";

const FILES = {
  summary: "/data/summary.json",
  embedding: "/data/embedding.json",
  explorer: "/data/explorer.json",
} as const;

/** Loads the computed analysis artifacts. No values are hardcoded or invented. */
export function useTraceData() {
  const [data, setData] = useState<TraceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let cancelled = false;

    const load = async () => {
      try {
        const keys = Object.keys(FILES) as (keyof typeof FILES)[];
        let done = 0;
        const results = await Promise.all(
          keys.map(async (key) => {
            const response = await fetch(FILES[key]);
            if (!response.ok) throw new Error(`Failed to load ${FILES[key]}`);
            const json = await response.json();
            done += 1;
            if (!cancelled) setProgress(done / keys.length);
            return [key, json] as const;
          })
        );
        if (!cancelled) {
          setData(Object.fromEntries(results) as unknown as TraceData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Data loading failed");
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, error, progress };
}

/**
 * Tracks scroll progress through a tall section with frame-rate independent
 * smoothing. Returns a mutable ref (no re-renders) plus the active stage index.
 */
export function usePourProgress(
  sectionRef: React.RefObject<HTMLElement | null>,
  stageCount: number,
  reducedMotion: boolean
) {
  const progressRef = useRef(0);
  const [stage, setStage] = useState(0);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;
    let target = 0;
    let current = 0;
    let lastStage = 0;
    let lastPercent = -1;
    let lastTime = performance.now();

    const measure = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = section.offsetHeight - window.innerHeight;
      target = clampValue(-rect.top / Math.max(scrollable, 1));
    };

    const clampValue = (v: number) => Math.min(1, Math.max(0, v));

    const tick = (now: number) => {
      measure();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      // Frame-rate independent exponential smoothing.
      const alpha = 1 - Math.exp(-dt * 8.5);
      current = reducedMotion ? target : current + (target - current) * alpha;
      if (Math.abs(target - current) < 0.0001) current = target;
      progressRef.current = current;

      const nextStage = Math.min(
        stageCount - 1,
        Math.floor(current * stageCount)
      );
      const nextPercent = Math.round(current * 100);
      if (nextStage !== lastStage) {
        lastStage = nextStage;
        setStage(nextStage);
      }
      if (nextPercent !== lastPercent) {
        lastPercent = nextPercent;
        setPercent(nextPercent);
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [sectionRef, stageCount, reducedMotion]);

  return { progressRef, stage, percent };
}