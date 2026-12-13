export const formatInt = (value: number): string =>
  new Intl.NumberFormat("en-US").format(Math.round(value));

export const formatCompact = (value: number): string => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return formatInt(value);
};

export const formatAmount = (value: number): string =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

export const formatPercent = (value: number, digits = 2): string =>
  `${value.toFixed(digits)}%`;

export const formatHour = (elapsedHour: number): string => {
  const h = Math.floor(elapsedHour);
  return `T+${String(h).padStart(2, "0")}:00`;
};

export const formatTime = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `T+${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

export const clamp = (value: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

export const scaleLinear = (domain: [number, number], range: [number, number]) => {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return (value: number) => r0 + ((value - d0) / span) * (r1 - r0);
};

/** Compact line path for SVG charts. */
export const linePath = (points: { x: number; y: number }[]): string =>
  points.reduce(
    (acc, p, i) => `${acc}${i === 0 ? "M" : "L"}${p.x.toFixed(2)},${p.y.toFixed(2)}`,
    ""
  );

/** Area path closing a line down to a baseline. */
export const areaPath = (
  points: { x: number; y: number }[],
  baseline: number
): string => {
  if (points.length === 0) return "";
  const line = linePath(points);
  const first = points[0];
  const last = points[points.length - 1];
  return `${line}L${last.x.toFixed(2)},${baseline}L${first.x.toFixed(2)},${baseline}Z`;
};