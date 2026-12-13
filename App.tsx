import { useCallback, useEffect, useState } from "react";
import { Navigation } from "./components/layout/Navigation";
import { CustomCursor, Grain } from "./components/ui/CustomCursor";
import { Loader } from "./components/ui/Loader";
import { Hero } from "./components/hero/Hero";
import { Scale } from "./components/story/Scale";
import { Pour } from "./components/pour/Pour";
import { NoiseSignal } from "./components/story/NoiseSignal";
import { Intelligence } from "./components/story/Intelligence";
import { Dashboard } from "./components/dashboard/Dashboard";
import { Method, Footer } from "./components/method/Method";
import { useTraceData } from "./hooks/useTraceData";
import { ScrollTrigger } from "./lib/gsap";

export default function App() {
  const { data, error, progress } = useTraceData();
  const [experienceReady, setExperienceReady] = useState(false);
  const handleLoaderDone = useCallback(() => setExperienceReady(true), []);

  useEffect(() => {
    if (!data) return;
    const timeout = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    return () => window.clearTimeout(timeout);
  }, [data]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-6">
        <div className="max-w-lg border border-white/10 p-8">
          <p className="eyebrow text-signal">Analysis artifacts unavailable</p>
          <h1 className="mt-4 font-display text-3xl font-light text-silver">
            The trace could not be loaded.
          </h1>
          <p className="mt-4 font-mono text-[11px] leading-relaxed text-mist">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 border border-white/20 px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-silver transition-colors hover:border-electric hover:text-electric"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      {!experienceReady && (
        <Loader
          dataProgress={progress}
          dataReady={Boolean(data)}
          onDone={handleLoaderDone}
        />
      )}

      <CustomCursor />
      <Grain />
      <Navigation />

      {data && (
        <main>
          <Hero ready={experienceReady} explorer={data.explorer} />
          <Scale summary={data.summary} />
          <Pour summary={data.summary} />
          <NoiseSignal embedding={data.embedding} />
          <Intelligence summary={data.summary} />
          <Dashboard summary={data.summary} explorer={data.explorer} />
          <Method summary={data.summary} />
          <Footer />
        </main>
      )}
    </>
  );
}
