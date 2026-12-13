import { ArrowUp, ArrowUpRight } from "lucide-react";
import { SectionTag, DataLabel } from "../ui/SectionTag";
import { Reveal, RevealWords } from "../ui/Reveal";
import { TraceMark } from "../ui/Loader";
import { formatInt } from "../../lib/format";
import type { Summary } from "../../types/data";

export function Method({ summary }: { summary: Summary }) {
  const steps = [
    {
      index: "01",
      title: "Collection",
      body: "The Credit Card Fraud Detection dataset published by the Machine Learning Group at ULB is downloaded from a public mirror of the Kaggle file. It holds 284,807 transactions from September 2013 with V1–V28 (anonymized PCA components), Time, Amount and Class.",
      meta: "284,807 rows · 492 fraud labels",
    },
    {
      index: "02",
      title: "Cleaning",
      body: "Pandas checks every cell for missing values (none found) and identifies 1,081 exact duplicate rows. Those duplicates are removed before modelling, leaving 283,726 unique records and preventing the same transaction from leaking across a train/test split. Exploratory aggregates describe the published file; the model uses the deduplicated set.",
      meta: "0 missing · 1,081 duplicates removed · 283,726 model rows",
    },
    {
      index: "03",
      title: "Analysis",
      body: "NumPy and Pandas calculate class imbalance, amount summaries, logarithmic amount histograms, Pearson correlations against Class, and 48 elapsed-hour aggregates. Time is treated as seconds since the first record — never as a fabricated clock time or date.",
      meta: "Pearson r · quantiles · elapsed-hour bins",
    },
    {
      index: "04",
      title: "Model",
      body: "A stratified 70/30 train/test split feeds a StandardScaler and class-balanced logistic regression from scikit-learn. Probabilities are scored on the held-out 30%. ROC AUC, average precision, precision, recall, F1 and the confusion matrix all come from that untouched test split at a 0.5 threshold.",
      meta: `Train ${formatInt(summary.model.trainRows)} · test ${formatInt(
        summary.model.testRows
      )} · seed 42`,
    },
    {
      index: "05",
      title: "Visualization",
      body: "The Signal projection is a real two-component PCA fitted on V1–V28 plus scaled Amount. The plotted sample contains 1,600 randomly selected legitimate observations and all 492 fraud observations. The explorer contains every fraud in the test split plus 2,400 random legitimate test rows, with model scores attached.",
      meta: "PC1 6.751% · PC2 3.448% explained variance",
    },
    {
      index: "06",
      title: "Interpretation",
      body: "Findings are written as observations with limits attached. Correlation is not causation; anonymized components resist real-world explanation; severe imbalance makes accuracy nearly meaningless; and a 2013 research sample cannot describe present-day payment networks. The logistic model is a baseline for inspection, not a deployed control.",
      meta: "Evidence, with the uncertainty left visible",
    },
  ];

  return (
    <section id="method" className="scroll-mt-16 px-6 py-32 md:px-10 md:py-48">
      <div className="mx-auto max-w-[1600px]">
        <SectionTag index="06" label="The Method" />

        <div className="mt-12 grid grid-cols-12 gap-8">
          <RevealWords
            className="col-span-12 font-display text-[clamp(2.7rem,6.6vw,6.8rem)] font-light leading-[0.95] tracking-[-0.035em] text-silver lg:col-span-9"
            lines={["NOTHING HERE", "IS A BLACK BOX."]}
            accentLine={1}
            accentClassName="font-serif-i font-normal text-mist"
          />
          <Reveal className="col-span-12 flex items-end lg:col-span-3">
            <p className="max-w-sm text-[13px] leading-[1.85] text-mist">
              The full pipeline is reproducible. One Python script reads the CSV and
              writes every JSON artifact the interface consumes. The website cannot
              display a number the analysis did not calculate.
            </p>
          </Reveal>
        </div>

        <div className="mt-20 grid grid-cols-12 gap-10 border-t border-white/10 pt-12 md:mt-28">
          <div className="col-span-12 lg:col-span-8">
            {steps.map((step, i) => (
              <Reveal key={step.index} delay={Math.min(i * 0.04, 0.16)}>
                <div className="grid grid-cols-12 gap-6 border-b border-white/[0.08] py-9 md:py-11">
                  <span className="col-span-2 font-mono text-[11px] text-electric md:col-span-1">
                    {step.index}
                  </span>
                  <div className="col-span-10 md:col-span-3">
                    <h3 className="font-display text-2xl font-light text-silver md:text-3xl">
                      {step.title}
                    </h3>
                  </div>
                  <div className="col-span-12 md:col-span-8">
                    <p className="max-w-2xl text-[12.5px] leading-[1.9] text-mist">
                      {step.body}
                    </p>
                    <p className="mt-4 font-mono text-[9px] tracking-[0.12em] text-faint">
                      {step.meta}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="col-span-12 lg:col-span-4" delay={0.1}>
            <div className="lg:sticky lg:top-28">
              <div className="border border-white/10 bg-ink-2 p-6">
                <p className="eyebrow">Reproduce the analysis</p>
                <pre className="mt-5 overflow-x-auto font-mono text-[10px] leading-[2] text-mist">
                  <code>{`# Python 3.11
# pandas · numpy · scikit-learn
# matplotlib

python3 analysis/analyze.py

→ public/data/summary.json
→ public/data/embedding.json
→ public/data/explorer.json`}</code>
                </pre>
                <a
                  href={summary.source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex items-center gap-2 font-mono text-[10px] text-silver transition-colors hover:text-electric"
                  data-hover
                >
                  DATASET SOURCE
                  <ArrowUpRight size={12} strokeWidth={1.4} />
                </a>
              </div>

              <div className="mt-8 space-y-5">
                <p className="eyebrow">Provenance key</p>
                <div className="flex items-start gap-3">
                  <DataLabel tone="observation">Observation</DataLabel>
                  <p className="text-[11px] leading-relaxed text-faint">
                    Aggregates calculated from the published CSV.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <DataLabel tone="model">Model</DataLabel>
                  <p className="text-[11px] leading-relaxed text-faint">
                    Scores and flags produced on held-out test rows.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <DataLabel tone="demo">Demonstration</DataLabel>
                  <p className="text-[11px] leading-relaxed text-faint">
                    Hero particles and the liquid pour are conceptual motion studies.
                    They are not transaction feeds.
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] px-6 pb-8 pt-20 md:px-10 md:pt-28">
      <div className="mx-auto max-w-[1600px]">
        <div className="flex flex-col justify-between gap-12 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-4">
              <TraceMark className="h-7 w-11 text-electric" />
              <span className="font-display text-[clamp(2.6rem,6vw,5.6rem)] font-light leading-none tracking-[0.06em] text-silver">
                TRACE
              </span>
            </div>
            <p className="mt-6 font-serif-i text-2xl text-mist md:text-3xl">
              The art of seeing fraud.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="group flex items-center gap-3 self-start font-mono text-[10px] uppercase tracking-[0.18em] text-mist transition-colors hover:text-silver md:self-end"
            data-hover
          >
            Return to the first trace
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 transition-colors group-hover:border-electric">
              <ArrowUp size={13} strokeWidth={1.4} />
            </span>
          </button>
        </div>

        <div className="mt-20 flex flex-col gap-4 border-t border-white/10 pt-6 font-mono text-[9px] leading-relaxed tracking-[0.12em] text-faint md:flex-row md:items-center md:justify-between">
          <p>DATA · MACHINE LEARNING GROUP — ULB · KAGGLE · SEPTEMBER 2013</p>
          <p>REACT · THREE.JS · GSAP · PANDAS · SCIKIT-LEARN</p>
          <p>NO LIVE BANKING DATA · NO SYNTHETIC STATISTICS</p>
        </div>
      </div>
    </footer>
  );
}

export default Method;