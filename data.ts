export interface Overview {
  transactions: number;
  fraud: number;
  legitimate: number;
  fraudRate: number;
  fraudPercent: number;
  legitPerFraud: number;
  timeSpanHours: number;
  featureCount: number;
}

export interface AmountStats {
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  p95: number;
  p99: number;
}

export interface CorrelationEntry {
  feature: string;
  correlation: number;
  direction: "negative" | "positive";
}

export interface HistogramBin {
  start: number;
  end: number;
  legit: number;
  fraud: number;
}

export interface HourlyBin {
  hour: number;
  total: number;
  fraud: number;
  fraudRate: number;
  meanAmount: number;
}

export interface ModelMetrics {
  type: string;
  features: string;
  trainRows: number;
  testRows: number;
  testFraud: number;
  threshold: number;
  rocAuc: number;
  averagePrecision: number;
  precision: number;
  recall: number;
  f1: number;
  confusion: { tn: number; fp: number; fn: number; tp: number };
  topCoefficients: { feature: string; weight: number; direction: string }[];
  note: string;
}

export interface Summary {
  source: {
    name: string;
    publisher: string;
    url: string;
    mirror: string;
    period: string;
    note: string;
  };
  cleaning: {
    rawRows: number;
    missingCells: number;
    duplicateRowsRemoved: number;
    rowsAfterCleaning: number;
    rawFraud: number;
    cleanFraud: number;
  };
  overview: Overview;
  amount: {
    all: AmountStats;
    fraud: AmountStats;
    legitimate: AmountStats;
  };
  correlations: {
    method: string;
    top: CorrelationEntry[];
  };
  amountHistogram: {
    bins: HistogramBin[];
    note: string;
  };
  hourly: {
    note: string;
    bins: HourlyBin[];
  };
  model: ModelMetrics;
  generatedBy: string;
}

export interface Embedding {
  description: string;
  columns: string[];
  explainedVariance: number[];
  bounds: { xMin: number; xMax: number; yMin: number; yMax: number };
  points: [number, number, number, number, number][];
}

export interface Explorer {
  description: string;
  columns: string[];
  rows: number[][];
  totalTestRows: number;
  sampleRows: number;
}

export interface TraceData {
  summary: Summary;
  embedding: Embedding;
  explorer: Explorer;
}