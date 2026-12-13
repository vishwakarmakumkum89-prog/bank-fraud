import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "../../lib/gsap";
import { usePrefersReducedMotion } from "../../hooks/useEnvironment";
import {
  areaPath,
  formatAmount,
  formatInt,
  linePath,
  scaleLinear,
} from "../../lib/format";
import type { HourlyBin } from "../../types/data";

type Mode = "volume" | "fraudRate" | "amount";

const MODES: { key: Mode; label: string }[] = [
  { key: "volume", label: "Volume" },
  { key: "fraudRate", label: "Fraud rate" },
  { key: "amount", label: "Mean amount" },
];

export function TimeSeriesChart({ bins }: { bins: HourlyBin[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [width, setWidth] = useState(900);
  const [mode, setMode] = useState<Mode>("volume");
  const [hover, setHover] = useState<number | null>(null);
  const reduced = usePrefersReducedMotion();
  const height = 320;
  const margin = { top: 18, right: 52, bottom: 34, left: 52 };
  const innerW = Math.max(width - margin.left - margin.right, 10);
  const innerH = height - margin.top - margin.bottom;

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    setWidth(el.clientWidth);
    return () => observer.disconnect();
  }, []);

  const chart = useMemo(() => {
    const x = scaleLinear([0, bins.length - 1], [margin.left, margin.left + innerW]);
    const maxTotal = Math.max(...bins.map((b) => b.total));
    const maxFraud = Math.max(...bins.map((b) => b.fraud), 1);
    const maxRate = Math.max(...bins.map((b) => b.fraudRate), 0.0001);
    const maxAmount = Math.max(...bins.map((b) => b.meanAmount), 1);

    const primaryMax =
      mode === "volume" ? maxTotal : mode === "fraudRate" ? maxRate : maxAmount;
    const y = scaleLinear([0, primaryMax], [margin.top + innerH, margin.top]);
    const yRight = scaleLinear([0, maxFraud], [margin.top + innerH, margin.top]);

    const primaryPoints = bins.map((b, i) => ({
      x: x(i),
      y:
        mode === "volume"
          ? y(b.total)
          : mode === "fraudRate"
          ? y(b.fraudRate)
          : y(b.meanAmount),
    }));
    const fraudPoints = bins.map((b, i) => ({ x: x(i), y: yRight(b.fraud) }));
    return {
      x,
      y,
      yRight,
      primaryMax,
      maxFraud,
      primaryPath: linePath(primaryPoints),
      primaryArea: areaPath(primaryPoints, margin.top + innerH),
      fraudPath: linePath(fraudPoints),
    };
  }, [bins, innerW, innerH, margin.left, margin.top, mode]);

  useLayoutEffect(() => {
    const path = pathRef.current;
    if (!path || reduced) return;
    const length = path.getTotalLength();
    gsap.fromTo(
      path,
      { strokeDasharray: length, strokeDashoffset: length },
      {
        strokeDashoffset: 0,
        duration: 1.8,
        ease: "power3.inOut",
        scrollTrigger: { trigger: path, start: "top 88%", once: true },
      }
    );
  }, [chart.primaryPath, reduced, mode]);

  const onMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const ratio = (px - margin.left) / innerW;
    const index = Math.round(ratio * (bins.length - 1));
    setHover(Math.max(0, Math.min(bins.length - 1, index)));
  };

  const hoverBin = hover !== null ? bins[hover] : null;
  const hoverX = hover !== null ? chart.x(hover) : 0;
  const yTicks = [0, 0.5, 1].map((t) => chart.primaryMax * t);
  const xTicks = [0, 8, 16, 24, 32, 40, 47].filter((t) => t < bins.length);

  return (
    <div ref={wrapRef} className="w-full" data-native-cursor>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-1">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              className={`px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] transition-colors ${
                mode === m.key
                  ? "bg-white/[0.08] text-silver"
                  : "text-faint hover:text-mist"
              }`}
              data-hover
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="font-mono text-[9px] tracking-[0.14em] text-faint">
          {mode === "volume"
            ? "AREA: ALL TRANSACTIONS · LINE: FRAUD (RIGHT AXIS)"
            : mode === "fraudRate"
            ? "FRAUD LABELS / ALL TRANSACTIONS PER ELAPSED HOUR"
            : "MEAN TRANSACTION AMOUNT PER ELAPSED HOUR"}
        </p>
      </div>

      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        className="overflow-visible"
      >
        <defs>
          <linearGradient id="trace-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5b7cff" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#5b7cff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, i) => (
          <g key={i}>
            <line
              x1={margin.left}
              x2={margin.left + innerW}
              y1={chart.y(tick)}
              y2={chart.y(tick)}
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="1"
            />
            <text
              x={margin.left - 12}
              y={chart.y(tick) + 3}
              textAnchor="end"
              className="fill-[#63636d] font-mono text-[9px]"
            >
              {mode === "fraudRate"
                ? `${(tick * 100).toFixed(2)}%`
                : formatInt(tick)}
            </text>
          </g>
        ))}

        {xTicks.map((tick) => (
          <text
            key={tick}
            x={chart.x(tick)}
            y={height - 10}
            textAnchor="middle"
            className="fill-[#63636d] font-mono text-[9px]"
          >
            T+{String(tick).padStart(2, "0")}
          </text>
        ))}

        {mode === "volume" && (
          <path d={chart.primaryArea} fill="url(#trace-area)" />
        )}
        <path
          ref={pathRef}
          d={chart.primaryPath}
          fill="none"
          stroke={mode === "fraudRate" ? "#ff8a66" : "#5b7cff"}
          strokeWidth="1.4"
          vectorEffect="non-scaling-stroke"
        />
        {mode === "volume" && (
          <path
            d={chart.fraudPath}
            fill="none"
            stroke="#ff8a66"
            strokeWidth="1"
            strokeOpacity="0.85"
            vectorEffect="non-scaling-stroke"
          />
        )}

        {/* Right-axis labels for the fraud series */}
        {mode === "volume" &&
          [0, 0.5, 1].map((t) => (
            <text
              key={t}
              x={margin.left + innerW + 12}
              y={chart.yRight(chart.maxFraud * t) + 3}
              className="fill-[#8a6a60] font-mono text-[9px]"
            >
              {Math.round(chart.maxFraud * t)}
            </text>
          ))}

        {hoverBin && (
          <g pointerEvents="none">
            <line
              x1={hoverX}
              x2={hoverX}
              y1={margin.top}
              y2={margin.top + innerH}
              stroke="rgba(255,255,255,0.25)"
              strokeWidth="1"
            />
            <circle
              cx={hoverX}
              cy={
                mode === "volume"
                  ? chart.y(hoverBin.total)
                  : mode === "fraudRate"
                  ? chart.y(hoverBin.fraudRate)
                  : chart.y(hoverBin.meanAmount)
              }
              r="3.5"
              fill="#0c0c10"
              stroke={mode === "fraudRate" ? "#ff8a66" : "#5b7cff"}
              strokeWidth="1.4"
            />
            <foreignObject
              x={Math.min(hoverX + 14, width - 180)}
              y={margin.top + 6}
              width="168"
              height="120"
            >
              <div className="border border-white/12 bg-ink/95 p-3 font-mono text-[9px] leading-[1.8] text-mist backdrop-blur-md">
                <div className="text-silver">T+{String(hoverBin.hour).padStart(2, "0")}:00</div>
                <div>VOLUME {formatInt(hoverBin.total)}</div>
                <div className="text-signal">FRAUD {hoverBin.fraud}</div>
                <div>RATE {(hoverBin.fraudRate * 100).toFixed(3)}%</div>
                <div>MEAN {formatAmount(hoverBin.meanAmount)}</div>
              </div>
            </foreignObject>
          </g>
        )}
      </svg>
    </div>
  );
}

export default TimeSeriesChart;