import { SectionTag, DataLabel } from "../ui/SectionTag";
import { Reveal, RevealWords } from "../ui/Reveal";
import { formatInt, linePath, scaleLinear } from "../../lib/format";
import type { Summary } from "../../types/data";

function AmountComparison({ summary }: { summary: Summary }) {
  const rows = [
    {
      label: "Median amount",
      legit: summary.amount.legitimate.median,
      fraud: summary.amount.fraud.median,
      max: 25,
    },
    {
      label: "Mean amount",
      legit: summary.amount.legitimate.mean,
      fraud: summary.amount.fraud.mean,
      max: 140,
    },
  ];
  return (
    <div className="mt-10 space-y-8">
      {rows.map((row) => (
        <div key={row.label}>
          <div className="flex items-baseline justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist">
              {row.label}
            </p>
            <p className="font-mono text-[10px] text-faint">
              {row.legit.toFixed(2)} vs {row.fraud.toFixed(2)}
            </p>
          </div>
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-3">
              <span className="w-14 font-mono text-[9px] text-faint">LEGIT</span>
              <div className="h-[5px] flex-1 bg-white/[0.06]">
                <div
                  className="h-full bg-white/35 transition-all duration-1000"
                  style={{ width: `${(row.legit / row.max) * 100}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-14 font-mono text-[9px] text-signal">FRAUD</span>
              <div className="h-[5px] flex-1 bg-white/[0.06]">
                <div
                  className="h-full bg-signal/80 transition-all duration-1000"
                  style={{ width: `${(row.fraud / row.max) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CorrelationList({ summary }: { summary: Summary }) {
  const top = summary.correlations.top.slice(0, 7);
  const max = Math.max(...top.map((c) => Math.abs(c.correlation)));
  return (
    <div className="mt-8 space-y-3.5">
      {top.map((entry) => (
        <div key={entry.feature} className="flex items-center gap-4">
          <span className="w-10 font-mono text-[11px] text-silver">{entry.feature}</span>
          <div className="relative h-[3px] flex-1 bg-white/[0.07]">
            <div
              className={`absolute top-0 h-full ${
                entry.correlation < 0
                  ? "right-1/2 bg-electric"
                  : "left-1/2 bg-violet"
              }`}
              style={{ width: `${(Math.abs(entry.correlation) / max) * 48}%` }}
            />
            <span className="absolute left-1/2 top-1/2 h-2 w-px -translate-y-1/2 bg-white/20" />
          </div>
          <span
            className={`w-16 text-right font-mono text-[10px] ${
              entry.correlation < 0 ? "text-electric" : "text-violet"
            }`}
          >
            {entry.correlation > 0 ? "+" : ""}
            {entry.correlation.toFixed(3)}
          </span>
        </div>
      ))}
    </div>
  );
}

function FraudSpark({ summary }: { summary: Summary }) {
  const bins = summary.hourly.bins;
  const x = scaleLinear([0, bins.length - 1], [0, 300]);
  const y = scaleLinear([0, Math.max(...bins.map((b) => b.fraud))], [70, 4]);
  const points = bins.map((b, i) => ({ x: x(i), y: y(b.fraud) }));
  const peak = bins.reduce((a, b) => (b.fraud > a.fraud ? b : a), bins[0]);
  return (
    <div className="mt-8">
      <svg viewBox="0 0 300 76" className="w-full" preserveAspectRatio="none">
        <path
          d={linePath(points)}
          fill="none"
          stroke="#5b7cff"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
        {bins.map((b, i) =>
          b.fraud > 0 ? (
            <circle
              key={b.hour}
              cx={x(i)}
              cy={y(b.fraud)}
              r="1.6"
              fill="#ff8a66"
              vectorEffect="non-scaling-stroke"
            />
          ) : null
        )}
      </svg>
      <div className="mt-3 flex justify-between font-mono text-[9px] text-faint">
        <span>ELAPSED HOUR 00</span>
        <span className="text-signal">
          PEAK: {peak.fraud} FRAUD @ T+{String(peak.hour).padStart(2, "0")}
        </span>
        <span>48</span>
      </div>
    </div>
  );
}

function ModelFinding({ summary }: { summary: Summary }) {
  const m = summary.model;
  const cells = [
    { label: "True negative", value: m.confusion.tn, tone: "text-mist" },
    { label: "False positive", value: m.confusion.fp, tone: "text-mist" },
    { label: "False negative", value: m.confusion.fn, tone: "text-signal" },
    { label: "True positive", value: m.confusion.tp, tone: "text-electric" },
  ];
  return (
    <div className="mt-8">
      <div className="grid grid-cols-4 gap-px border border-white/10 bg-white/10">
        {[
          { label: "ROC AUC", value: m.rocAuc.toFixed(3) },
          { label: "Avg precision", value: m.averagePrecision.toFixed(3) },
          { label: "Recall", value: m.recall.toFixed(3) },
          { label: "F1", value: m.f1.toFixed(3) },
        ].map((metric) => (
          <div key={metric.label} className="bg-ink-2 p-4">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
              {metric.label}
            </p>
            <p className="mt-2 font-display text-2xl font-light text-silver">
              {metric.value}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-4 gap-px border border-white/10 bg-white/10">
        {cells.map((cell) => (
          <div key={cell.label} className="bg-ink p-3">
            <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-faint">
              {cell.label}
            </p>
            <p className={`mt-1.5 font-mono text-[13px] ${cell.tone}`}>
              {formatInt(cell.value)}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-4 font-mono text-[9px] leading-relaxed text-faint">
        THRESHOLD {m.threshold} · TRAIN {formatInt(m.trainRows)} · TEST {formatInt(
          m.testRows
        )}{" "}
        · {m.testFraud} FRAUD IN TEST
      </p>
    </div>
  );
}

export function Intelligence({ summary }: { summary: Summary }) {
  const fraudPeak = summary.hourly.bins.reduce(
    (a, b) => (b.fraud > a.fraud ? b : a),
    summary.hourly.bins[0]
  );

  return (
    <section id="intelligence" className="scroll-mt-16 px-6 py-32 md:px-10 md:py-48">
      <div className="mx-auto max-w-[1600px]">
        <SectionTag index="04" label="The Intelligence" />

        <div className="mt-12 grid grid-cols-12 gap-8">
          <RevealWords
            className="col-span-12 font-display text-[clamp(2.7rem,6.6vw,6.8rem)] font-light leading-[0.95] tracking-[-0.035em] text-silver lg:col-span-10"
            lines={["FROM RAW DATA", "TO REAL INSIGHTS."]}
            accentLine={1}
            accentClassName="font-serif-i font-normal text-electric"
          />
        </div>

        <div className="mt-20 grid grid-cols-12 gap-x-10 gap-y-20 border-t border-white/10 pt-12 md:mt-28">
          {/* Finding 01 */}
          <Reveal className="col-span-12 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-faint">FINDING 01</span>
              <DataLabel tone="observation">Dataset observation</DataLabel>
            </div>
            <h3 className="mt-6 font-display text-3xl font-light leading-[1.12] tracking-[-0.02em] text-silver md:text-4xl">
              Fraud is smaller at the median, heavier at the tail.
            </h3>
            <AmountComparison summary={summary} />
            <p className="mt-8 max-w-md text-[12.5px] leading-[1.85] text-mist">
              The median fraudulent amount is {summary.amount.fraud.median.toFixed(2)},
              against {summary.amount.legitimate.median.toFixed(2)} for legitimate
              transactions. Yet the fraud mean is higher ({" "}
              {summary.amount.fraud.mean.toFixed(2)} vs{" "}
              {summary.amount.legitimate.mean.toFixed(2)}). A few large fraudulent
              transactions pull the average upward. Distribution shape matters more
              than a single “typical” amount.
            </p>
          </Reveal>

          {/* Finding 02 */}
          <Reveal className="col-span-12 lg:col-span-6 lg:col-start-7" delay={0.08}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-faint">FINDING 02</span>
              <DataLabel tone="observation">Pearson correlation</DataLabel>
            </div>
            <h3 className="mt-6 font-display text-3xl font-light leading-[1.12] tracking-[-0.02em] text-silver md:text-4xl">
              A handful of components carry the signal.
            </h3>
            <CorrelationList summary={summary} />
            <p className="mt-8 max-w-md text-[12.5px] leading-[1.85] text-mist">
              V17, V14 and V12 show the strongest linear association with the fraud
              label. Negative values mean lower component scores lean fraudulent.
              These are correlations inside anonymized PCA space — useful structure,
              not a causal explanation and not a rule on its own.
            </p>
          </Reveal>

          {/* Finding 03 */}
          <Reveal className="col-span-12 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-faint">FINDING 03</span>
              <DataLabel tone="observation">Time analysis</DataLabel>
            </div>
            <h3 className="mt-6 font-display text-3xl font-light leading-[1.12] tracking-[-0.02em] text-silver md:text-4xl">
              Fraud persists across the whole window.
            </h3>
            <FraudSpark summary={summary} />
            <p className="mt-6 max-w-md text-[12.5px] leading-[1.85] text-mist">
              The busiest fraud bin contains {fraudPeak.fraud} labelled transactions at
              elapsed hour {fraudPeak.hour}. Because Time is elapsed seconds — not a
              clock timestamp — this is a statement about sequence and volume, not
              about “fraud at night.”
            </p>
          </Reveal>

          {/* Finding 04 */}
          <Reveal className="col-span-12 lg:col-span-6 lg:col-start-7" delay={0.08}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-faint">FINDING 04</span>
              <DataLabel tone="model">Model prediction</DataLabel>
            </div>
            <h3 className="mt-6 font-display text-3xl font-light leading-[1.12] tracking-[-0.02em] text-silver md:text-4xl">
              A baseline that earns its numbers.
            </h3>
            <ModelFinding summary={summary} />
            <p className="mt-6 max-w-md text-[12.5px] leading-[1.85] text-mist">
              {summary.model.type}. Trained on {formatInt(summary.model.trainRows)}{" "}
              deduplicated transactions and scored on {formatInt(summary.model.testRows)}{" "}
              held-out records. High AUC with modest precision is the honest signature
              of severe imbalance — a baseline to interrogate, not a verdict machine.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default Intelligence;