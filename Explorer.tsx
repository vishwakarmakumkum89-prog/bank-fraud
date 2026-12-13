import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { DataLabel } from "../ui/SectionTag";
import { formatAmount, formatInt, formatTime } from "../../lib/format";
import type { Explorer } from "../../types/data";

type SortKey = "time" | "amount" | "score" | "sourceIndex";

type Row = {
  sourceIndex: number;
  time: number;
  amount: number;
  class: number;
  features: Record<string, number>;
  pc1: number;
  pc2: number;
  score: number;
};

const PAGE_SIZE = 11;

export function Explorer({ explorer }: { explorer: Explorer }) {
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState<"all" | "fraud" | "legit">("all");
  const [minScore, setMinScore] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const rows = useMemo<Row[]>(() => {
    const cols = explorer.columns;
    const idx = (name: string) => cols.indexOf(name);
    const featureNames = ["V17", "V14", "V12", "V10", "V16", "V3"];
    return explorer.rows.map((r) => {
      const features: Record<string, number> = {};
      featureNames.forEach((name) => {
        features[name] = r[idx(name)];
      });
      return {
        sourceIndex: r[idx("sourceIndex")],
        time: r[idx("time")],
        amount: r[idx("amount")],
        class: r[idx("class")],
        features,
        pc1: r[idx("pc1")],
        pc2: r[idx("pc2")],
        score: r[idx("score")],
      };
    });
  }, [explorer]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = rows.filter((row) => {
      if (classFilter === "fraud" && row.class !== 1) return false;
      if (classFilter === "legit" && row.class !== 0) return false;
      if (row.score < minScore) return false;
      if (!q) return true;
      return (
        String(row.sourceIndex).includes(q) ||
        row.amount.toFixed(2).includes(q) ||
        formatTime(row.time).toLowerCase().includes(q)
      );
    });
    result.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === "asc" ? diff : -diff;
    });
    return result;
  }, [rows, query, classFilter, minScore, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  useEffect(() => {
    setPage(0);
    setSelected(null);
  }, [query, classFilter, minScore, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sortIndicator = (key: SortKey) =>
    sortKey === key ? (sortDir === "asc" ? " ↑" : " ↓") : "";

  return (
    <div data-native-cursor>
      <div className="flex flex-col gap-5 border-y border-white/10 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <label className="relative flex min-w-[220px] flex-1 items-center lg:max-w-xs">
            <span className="sr-only">Search by source index, time or amount</span>
            <Search
              size={13}
              strokeWidth={1.4}
              className="pointer-events-none absolute left-3 text-faint"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Source index, time or amount…"
              className="w-full border border-white/12 bg-transparent py-2.5 pl-9 pr-3 font-mono text-[11px] text-silver placeholder:text-faint focus:border-electric/60 focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-2">
            <span className="eyebrow text-[9px]">Label</span>
            <select
              value={classFilter}
              onChange={(e) =>
                setClassFilter(e.target.value as "all" | "fraud" | "legit")
              }
              className="border border-white/12 bg-ink px-3 py-2.5 font-mono text-[11px] text-silver focus:border-electric/60 focus:outline-none"
            >
              <option value="all">All</option>
              <option value="fraud">Fraud</option>
              <option value="legit">Legitimate</option>
            </select>
          </label>

          <label className="flex items-center gap-3">
            <span className="eyebrow text-[9px]">Min score</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="h-px w-28 accent-[#5b7cff]"
            />
            <span className="w-8 font-mono text-[10px] text-mist">
              {minScore.toFixed(2)}
            </span>
          </label>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] text-faint">
            {formatInt(filtered.length)} / {formatInt(explorer.sampleRows)} SHOWN
          </span>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setClassFilter("all");
              setMinScore(0);
            }}
            className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint underline decoration-white/20 underline-offset-4 transition-colors hover:text-silver"
            data-hover
          >
            Reset
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left">
          <caption className="sr-only">
            Held-out test transactions with observed labels and model-predicted fraud
            probability
          </caption>
          <thead>
            <tr className="border-b border-white/10 font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
              <th className="py-4 pr-4 font-normal">
                <button type="button" onClick={() => toggleSort("sourceIndex")} data-hover>
                  Source{sortIndicator("sourceIndex")}
                </button>
              </th>
              <th className="py-4 pr-4 font-normal">
                <button type="button" onClick={() => toggleSort("time")} data-hover>
                  Elapsed{sortIndicator("time")}
                </button>
              </th>
              <th className="py-4 pr-4 text-right font-normal">
                <button type="button" onClick={() => toggleSort("amount")} data-hover>
                  Amount{sortIndicator("amount")}
                </button>
              </th>
              <th className="py-4 pr-4 text-right font-normal">V17</th>
              <th className="py-4 pr-4 text-right font-normal">V14</th>
              <th className="py-4 pr-4 font-normal">Observed</th>
              <th className="py-4 pr-4 font-normal">
                <button type="button" onClick={() => toggleSort("score")} data-hover>
                  Model score{sortIndicator("score")}
                </button>
              </th>
              <th className="w-8 py-4 font-normal">
                <span className="sr-only">Expand</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => {
              const isOpen = selected === row.sourceIndex;
              return (
                <FragmentRow
                  key={row.sourceIndex}
                  row={row}
                  isOpen={isOpen}
                  onToggle={() =>
                    setSelected(isOpen ? null : row.sourceIndex)
                  }
                />
              );
            })}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={8} className="py-16 text-center font-mono text-[11px] text-faint">
                  No transactions match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 py-5">
        <p className="font-mono text-[9px] text-faint">
          PAGE {safePage + 1} / {pageCount} · HELD-OUT TEST SAMPLE
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
            className="flex h-9 w-9 items-center justify-center border border-white/12 text-mist transition-colors hover:border-white/30 hover:text-silver disabled:opacity-25"
            aria-label="Previous page"
            data-hover
          >
            <ChevronLeft size={14} strokeWidth={1.4} />
          </button>
          <button
            type="button"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(safePage + 1)}
            className="flex h-9 w-9 items-center justify-center border border-white/12 text-mist transition-colors hover:border-white/30 hover:text-silver disabled:opacity-25"
            aria-label="Next page"
            data-hover
          >
            <ChevronRight size={14} strokeWidth={1.4} />
          </button>
        </div>
      </div>
    </div>
  );
}

function FragmentRow({
  row,
  isOpen,
  onToggle,
}: {
  row: Row;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className={`cursor-pointer border-b border-white/[0.06] transition-colors ${
          isOpen ? "bg-white/[0.045]" : "hover:bg-white/[0.025]"
        }`}
      >
        <td className="py-3.5 pr-4 font-mono text-[10px] text-faint">
          #{String(row.sourceIndex).padStart(6, "0")}
        </td>
        <td className="py-3.5 pr-4 font-mono text-[10px] text-mist">
          {formatTime(row.time)}
        </td>
        <td className="py-3.5 pr-4 text-right font-mono text-[11px] text-silver">
          {formatAmount(row.amount)}
        </td>
        <td className="py-3.5 pr-4 text-right font-mono text-[10px] text-mist">
          {row.features.V17.toFixed(3)}
        </td>
        <td className="py-3.5 pr-4 text-right font-mono text-[10px] text-mist">
          {row.features.V14.toFixed(3)}
        </td>
        <td className="py-3.5 pr-4">
          <span
            className={`font-mono text-[9px] uppercase tracking-[0.14em] ${
              row.class === 1 ? "text-signal" : "text-faint"
            }`}
          >
            {row.class === 1 ? "Fraud" : "Legit"}
          </span>
        </td>
        <td className="py-3.5 pr-4">
          <div className="flex items-center gap-3">
            <div className="h-[3px] w-20 bg-white/[0.08]">
              <div
                className={`h-full ${row.score >= 0.5 ? "bg-signal" : "bg-electric"}`}
                style={{ width: `${Math.max(row.score * 100, 1)}%` }}
              />
            </div>
            <span className="font-mono text-[10px] text-silver">
              {row.score.toFixed(4)}
            </span>
          </div>
        </td>
        <td className="py-3.5 text-right">
          <ChevronDown
            size={13}
            strokeWidth={1.4}
            className={`text-faint transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </td>
      </tr>
      {isOpen && (
        <tr className="border-b border-white/[0.06] bg-white/[0.03]">
          <td colSpan={8} className="px-5 py-6">
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4 lg:grid-cols-7">
              {Object.entries(row.features).map(([name, value]) => (
                <div key={name}>
                  <p className="font-mono text-[9px] text-faint">{name}</p>
                  <p className="mt-1 font-mono text-[11px] text-silver">
                    {value.toFixed(4)}
                  </p>
                </div>
              ))}
              <div>
                <p className="font-mono text-[9px] text-faint">PC1 / PC2</p>
                <p className="mt-1 font-mono text-[11px] text-silver">
                  {row.pc1.toFixed(2)} / {row.pc2.toFixed(2)}
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/[0.07] pt-4">
              <DataLabel tone="model">Model prediction</DataLabel>
              <p className="font-mono text-[9px] leading-relaxed text-faint">
                Estimated fraud probability {row.score.toFixed(4)} · threshold 0.5 →{" "}
                <span className={row.score >= 0.5 ? "text-signal" : "text-electric"}>
                  {row.score >= 0.5 ? "FLAGGED" : "NOT FLAGGED"}
                </span>{" "}
                · observed label {row.class === 1 ? "FRAUD" : "LEGITIMATE"}. V features are
                anonymized PCA components released with the dataset.
              </p>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default Explorer;