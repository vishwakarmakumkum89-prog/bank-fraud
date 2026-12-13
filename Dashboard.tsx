import { ArrowUpRight } from "lucide-react";
import { SectionTag, DataLabel } from "../ui/SectionTag";
import { Reveal, RevealWords } from "../ui/Reveal";
import { TimeSeriesChart } from "./TimeSeriesChart";
import { AmountHistogram } from "./AmountHistogram";
import { Explorer } from "./Explorer";
import { formatInt, formatPercent } from "../../lib/format";
import type { Explorer as ExplorerData, Summary } from "../../types/data";

function Kpi({
  label,
  value,
  accent = "text-silver",
  note,
}: {
  label: string;
  value: string;
  accent?: string;
  note: string;
}) {
  return (
    <div className="border-l border-white/10 px-5 py-2 first:border-l-0 first:pl-0 md:px-8">
      <p className="eyebrow text-[9px]">{label}</p>
      <p
        className={`mt-3 font-display text-[clamp(1.9rem,3.4vw,3.4rem)] font-light leading-none tracking-[-0.035em] ${accent}`}
      >
        {value}
      </p>
      <p className="mt-3 font-mono text-[9px] leading-relaxed text-faint">{note}</p>
    </div>
  );
}

export function Dashboard({
  summary,
  explorer,
}: {
  summary: Summary;
  explorer: ExplorerData;
}) {
  const fraudShare = (summary.overview.fraud / summary.overview.transactions) * 100;

  return (
    <section
      id="explore"
      className="scroll-mt-16 border-t border-white/[0.07] bg-ink-2 px-6 py-32 md:px-10 md:py-48"
    >
      <div className="mx-auto max-w-[1600px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SectionTag index="05" label="Explore the Data" />
          <DataLabel tone="neutral">Static dataset snapshot · Not live</DataLabel>
        </div>

        <div className="mt-12 grid grid-cols-12 gap-8">
          <RevealWords
            className="col-span-12 font-display text-[clamp(2.7rem,6.6vw,6.8rem)] font-light leading-[0.95] tracking-[-0.035em] text-silver lg:col-span-9"
            lines={["EVERY RECORD,", "OPEN TO QUESTION."]}
            accentLine={1}
            accentClassName="font-serif-i font-normal text-mist"
          />
          <Reveal className="col-span-12 flex items-end lg:col-span-3">
            <p className="max-w-sm text-[13px] leading-[1.85] text-mist">
              This is the working surface. Aggregate views describe the published
              dataset; the explorer exposes the held-out test sample and the
              baseline model's predictions, one transaction at a time.
            </p>
          </Reveal>
        </div>

        {/* KPI strip */}
        <Reveal className="mt-16 grid grid-cols-2 gap-y-10 border-y border-white/10 py-9 md:mt-24 md:grid-cols-4">
          <Kpi
            label="Transaction volume"
            value={formatInt(summary.overview.transactions)}
            note={`${summary.overview.timeSpanHours.toFixed(0)} ELAPSED HOURS · 30 FEATURES`}
          />
          <Kpi
            label="Fraudulent"
            value={formatInt(summary.overview.fraud)}
            accent="text-signal"
            note="OBSERVED LABELS · NOT MODEL OUTPUT"
          />
          <Kpi
            label="Legitimate"
            value={formatInt(summary.overview.legitimate)}
            note={`${(100 - summary.overview.fraudPercent).toFixed(4)}% OF RECORDS`}
          />
          <Kpi
            label="Fraud percentage"
            value={formatPercent(summary.overview.fraudPercent, 4)}
            note={`1 FRAUD : ${summary.overview.legitPerFraud.toFixed(0)} LEGITIMATE`}
          />
        </Reveal>

        {/* Time analysis */}
        <Reveal className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-electric">Temporal analysis</p>
              <h3 className="mt-3 font-display text-2xl font-light tracking-[-0.02em] text-silver md:text-3xl">
                Fraud patterns over elapsed time
              </h3>
            </div>
            <p className="max-w-sm font-mono text-[9px] leading-relaxed text-faint">
              {summary.hourly.note}
            </p>
          </div>
          <div className="mt-8 border-t border-white/10 pt-6">
            <TimeSeriesChart bins={summary.hourly.bins} />
          </div>
        </Reveal>

        {/* Amount distribution + reading guide */}
        <div className="mt-24 grid grid-cols-12 gap-10">
          <Reveal className="col-span-12 xl:col-span-8">
            <p className="eyebrow text-electric">Amount distribution</p>
            <h3 className="mt-3 font-display text-2xl font-light tracking-[-0.02em] text-silver md:text-3xl">
              Where the two classes overlap
            </h3>
            <div className="mt-8 border-t border-white/10 pt-6">
              <AmountHistogram bins={summary.amountHistogram.bins} />
            </div>
          </Reveal>

          <Reveal className="col-span-12 xl:col-span-4" delay={0.08}>
            <div className="flex h-full flex-col border-t border-white/10 pt-6 xl:border-l xl:border-t-0 xl:pl-10 xl:pt-0">
              <p className="eyebrow">Reading the distribution</p>
              <div className="mt-8">
                <div className="flex h-[3px] w-full overflow-hidden bg-white/[0.07]">
                  <div
                    className="h-full bg-white/30"
                    style={{ width: `${100 - fraudShare}%` }}
                  />
                  <div className="h-full bg-signal" style={{ width: `${fraudShare}%` }} />
                </div>
                <div className="mt-3 flex justify-between font-mono text-[9px] text-faint">
                  <span>LEGIT {(100 - fraudShare).toFixed(3)}%</span>
                  <span className="text-signal">FRAUD {fraudShare.toFixed(4)}%</span>
                </div>
              </div>
              <dl className="mt-10 space-y-5 font-mono text-[10px]">
                <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-3">
                  <dt className="text-faint">LEGIT MEDIAN</dt>
                  <dd className="text-silver">
                    {summary.amount.legitimate.median.toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-3">
                  <dt className="text-faint">FRAUD MEDIAN</dt>
                  <dd className="text-signal">
                    {summary.amount.fraud.median.toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-3">
                  <dt className="text-faint">99TH PERCENTILE</dt>
                  <dd className="text-silver">
                    {summary.amount.all.p99.toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-3">
                  <dt className="text-faint">MAXIMUM</dt>
                  <dd className="text-silver">
                    {summary.amount.all.max.toFixed(2)}
                  </dd>
                </div>
              </dl>
              <p className="mt-auto pt-10 text-[11.5px] leading-[1.85] text-faint">
                {summary.amountHistogram.note} Amount is reported in dataset units;
                no currency conversion or live valuation is applied.
              </p>
            </div>
          </Reveal>
        </div>

        {/* Explorer */}
        <Reveal className="mt-28">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow text-electric">Interactive transaction explorer</p>
              <h3 className="mt-3 font-display text-2xl font-light tracking-[-0.02em] text-silver md:text-3xl">
                Inspect the held-out sample
              </h3>
            </div>
            <p className="max-w-md text-[11.5px] leading-[1.8] text-faint">
              {explorer.description} Total test rows: {formatInt(explorer.totalTestRows)}.
            </p>
          </div>
          <div className="mt-8">
            <Explorer explorer={explorer} />
          </div>
        </Reveal>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
          <p className="max-w-2xl font-mono text-[9px] leading-relaxed text-faint">
            SOURCE: {summary.source.publisher}. {summary.source.period}.{" "}
            {summary.source.note}
          </p>
          <a
            href={summary.source.url}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center gap-2 font-mono text-[10px] text-mist transition-colors hover:text-electric"
            data-hover
          >
            KAGGLE DATASET
            <ArrowUpRight
              size={13}
              strokeWidth={1.4}
              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </a>
        </div>
      </div>
    </section>
  );
}

export default Dashboard;