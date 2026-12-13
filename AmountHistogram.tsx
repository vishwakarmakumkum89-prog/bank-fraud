import { useLayoutEffect, useRef, useState } from "react";
import { formatAmount, formatInt } from "../../lib/format";
import type { HistogramBin } from "../../types/data";

type Mode = "both" | "legit" | "fraud";

const MODES: { key: Mode; label: string }[] = [
  { key: "both", label: "Both" },
  { key: "legit", label: "Legitimate" },
  { key: "fraud", label: "Fraud" },
];

const shortAmount = (value: number) =>
  value >= 1000
    ? `${(value / 1000).toFixed(1)}K`
    : value >= 100
    ? value.toFixed(0)
    : value.toFixed(value < 10 ? 1 : 0);

export function AmountHistogram({ bins }: { bins: HistogramBin[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(700);
  const [mode, setMode] = useState<Mode>("both");
  const [hover, setHover] = useState<number | null>(null);
  const height = 270;
  const margin = { top: 14, right: 8, bottom: 34, left: 44 };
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

  const max = Math.max(
    ...bins.map((b) =>
      mode === "legit"
        ? b.legit
        : mode === "fraud"
        ? b.fraud
        : Math.max(b.legit, b.fraud)
    ),
    1
  );
  const slot = innerW / bins.length;
  const barWidth = Math.max(slot - 3, 1);
  const y = (value: number) => margin.top + innerH - (value / max) * innerH;
  const x = (index: number) => margin.left + index * slot + (slot - barWidth) / 2;
  const labelIndices = [0, 4, 8, 12, 16, 20, 24, 28, 31].filter((i) => i < bins.length);
  const hoverBin = hover !== null ? bins[hover] : null;

  return (
    <div ref={wrapRef} className="w-full" data-native-cursor>
      <div className="mb-5 flex items-center justify-between gap-4">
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
        <span className="font-mono text-[9px] text-faint">LOGARITHMIC BINS</span>
      </div>

      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        onPointerLeave={() => setHover(null)}
      >
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line
              x1={margin.left}
              x2={margin.left + innerW}
              y1={y(max * t)}
              y2={y(max * t)}
              stroke="rgba(255,255,255,0.07)"
            />
            <text
              x={margin.left - 10}
              y={y(max * t) + 3}
              textAnchor="end"
              className="fill-[#63636d] font-mono text-[9px]"
            >
              {formatInt(max * t)}
            </text>
          </g>
        ))}

        {bins.map((bin, i) => (
          <g key={i} onPointerEnter={() => setHover(i)}>
            <rect
              x={margin.left + i * slot}
              y={margin.top}
              width={slot}
              height={innerH}
              fill="transparent"
            />
            {(mode === "both" || mode === "legit") && (
              <rect
                x={x(i)}
                y={y(bin.legit)}
                width={barWidth}
                height={Math.max(margin.top + innerH - y(bin.legit), 0)}
                fill={hover === i ? "rgba(220,220,226,0.42)" : "rgba(220,220,226,0.2)"}
                className="transition-all duration-500"
              />
            )}
            {(mode === "both" || mode === "fraud") && (
              <rect
                x={mode === "both" ? x(i) + barWidth * 0.28 : x(i)}
                y={y(bin.fraud)}
                width={mode === "both" ? barWidth * 0.72 : barWidth}
                height={Math.max(margin.top + innerH - y(bin.fraud), 0)}
                fill={hover === i ? "#ffa080" : "#ff8a66"}
                className="transition-all duration-500"
              />
            )}
          </g>
        ))}

        {labelIndices.map((i) => (
          <text
            key={i}
            x={x(i) + barWidth / 2}
            y={height - 10}
            textAnchor="middle"
            className="fill-[#63636d] font-mono text-[9px]"
          >
            {shortAmount(bins[i].start)}
          </text>
        ))}

        {hoverBin && hover !== null && (
          <foreignObject
            x={Math.min(x(hover) + slot + 8, width - 172)}
            y={margin.top + 4}
            width="164"
            height="110"
            pointerEvents="none"
          >
            <div className="border border-white/12 bg-ink/95 p-3 font-mono text-[9px] leading-[1.85] text-mist">
              <div className="text-silver">
                {formatAmount(hoverBin.start)} — {formatAmount(hoverBin.end)}
              </div>
              <div>LEGIT {formatInt(hoverBin.legit)}</div>
              <div className="text-signal">FRAUD {formatInt(hoverBin.fraud)}</div>
            </div>
          </foreignObject>
        )}
      </svg>
    </div>
  );
}

export default AmountHistogram;