"""
TRACE — The Art of Seeing Fraud
Real data analytics pipeline for the Kaggle Credit Card Fraud Detection dataset.

Source dataset:
  Kaggle: mlg-ulb/creditcardfraud
  https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud
  Public mirror used for download:
  https://storage.googleapis.com/download.tensorflow.org/data/creditcard.csv

The dataset contains 284,807 transactions made by European cardholders
in September 2013. Features V1-V28 are principal components obtained with
PCA by the dataset authors (confidentiality). Time = seconds elapsed since
the first transaction. Amount = transaction amount. Class = 1 fraud, 0 legit.

Run:
  python3 analysis/analyze.py

Outputs (consumed by the website, all computed from the CSV):
  public/data/summary.json    — dataset-wide aggregates, EDA, model metrics
  public/data/embedding.json  — PCA projection for the Signal visualization
  public/data/explorer.json   — held-out test sample with model scores
  analysis/figures/*.png      — matplotlib EDA figures
"""

import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    precision_recall_fscore_support,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "analysis" / "data" / "creditcard.csv"
OUT_DIR = ROOT / "public" / "data"
FIG_DIR = ROOT / "analysis" / "figures"
OUT_DIR.mkdir(parents=True, exist_ok=True)
FIG_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42


def r(value, digits=6):
    """Round numpy values into clean JSON numbers."""
    if isinstance(value, (np.floating,)):
        value = float(value)
    if isinstance(value, (np.integer,)):
        value = int(value)
    if isinstance(value, float):
        return round(value, digits)
    return value


def describe(series: pd.Series) -> dict:
    return {
        "mean": r(series.mean(), 4),
        "median": r(series.median(), 4),
        "std": r(series.std(), 4),
        "min": r(series.min(), 4),
        "max": r(series.max(), 4),
        "p95": r(series.quantile(0.95), 4),
        "p99": r(series.quantile(0.99), 4),
    }


print("→ Loading dataset...")
df = pd.read_csv(DATA_PATH)

# ---------------------------------------------------------------------------
# 1. DATA CLEANING
# ---------------------------------------------------------------------------
print("→ Cleaning...")
missing_cells = int(df.isna().sum().sum())
duplicate_rows = int(df.duplicated().sum())
raw_rows = int(len(df))
raw_fraud = int(df["Class"].sum())

# Exact duplicates are removed before modelling to avoid train/test leakage.
clean = df.drop_duplicates().reset_index(drop=True)
clean_rows = int(len(clean))
clean_fraud = int(clean["Class"].sum())

# ---------------------------------------------------------------------------
# 2. EXPLORATORY DATA ANALYSIS (on published dataset)
# ---------------------------------------------------------------------------
print("→ Exploratory analysis...")
legit = df[df["Class"] == 0]
fraud = df[df["Class"] == 1]

fraud_rate = raw_fraud / raw_rows
imbalance = (raw_rows - raw_fraud) / raw_fraud

# Pearson correlation of every feature against the class label
feature_cols = [c for c in df.columns if c not in ("Class",)]
correlations = (
    df[feature_cols + ["Class"]]
    .corr(numeric_only=True)["Class"]
    .drop("Class")
    .sort_values(key=lambda s: s.abs(), ascending=False)
)
top_correlations = [
    {
        "feature": str(name),
        "correlation": r(value, 5),
        "direction": "negative" if value < 0 else "positive",
    }
    for name, value in correlations.head(10).items()
]
top_feature_names = [c["feature"] for c in top_correlations[:6]]

# Amount distribution — logarithmic bins, identical edges for both classes
amount_all = df["Amount"].to_numpy()
log_max = np.log10(amount_all.max() + 1)
bin_edges = np.logspace(0, log_max, 33)  # 1 → max, 32 bins
bin_edges[0] = 0.0
legit_counts, _ = np.histogram(legit["Amount"], bins=bin_edges)
fraud_counts, _ = np.histogram(fraud["Amount"], bins=bin_edges)
amount_histogram = {
    "bins": [
        {
            "start": r(bin_edges[i], 2),
            "end": r(bin_edges[i + 1], 2),
            "legit": int(legit_counts[i]),
            "fraud": int(fraud_counts[i]),
        }
        for i in range(len(legit_counts))
    ],
    "note": "Logarithmic bins. Zero-amount transactions are included in the first bin.",
}

# Time analysis — Time is elapsed seconds, not a clock timestamp.
df = df.assign(HourBin=(df["Time"] // 3600).astype(int))
hourly = []
for hour, group in df.groupby("HourBin"):
    fraud_n = int(group["Class"].sum())
    hourly.append(
        {
            "hour": int(hour),
            "total": int(len(group)),
            "fraud": fraud_n,
            "fraudRate": r(fraud_n / len(group), 6),
            "meanAmount": r(group["Amount"].mean(), 2),
        }
    )
time_span_hours = float(df["Time"].max() / 3600)

# ---------------------------------------------------------------------------
# 3. PCA EMBEDDING (visualisation only, computed on real features)
# ---------------------------------------------------------------------------
print("→ PCA embedding...")
pca_features = [f"V{i}" for i in range(1, 29)] + ["Amount"]
scaler_pca = StandardScaler()
X_scaled = scaler_pca.fit_transform(df[pca_features])
pca = PCA(n_components=2, svd_solver="randomized", random_state=RANDOM_STATE)
X_pca = pca.fit_transform(X_scaled)

rng = np.random.default_rng(RANDOM_STATE)
legit_idx = df.index[df["Class"] == 0].to_numpy()
fraud_idx = df.index[df["Class"] == 1].to_numpy()
sample_legit_idx = rng.choice(legit_idx, size=1600, replace=False)
embed_idx = np.concatenate([sample_legit_idx, fraud_idx])
rng.shuffle(embed_idx)

embed_points = []
for idx in embed_idx:
    embed_points.append(
        [
            r(X_pca[idx, 0], 4),
            r(X_pca[idx, 1], 4),
            int(df.at[idx, "Class"]),
            r(df.at[idx, "Amount"], 2),
            int(df.at[idx, "Time"]),
        ]
    )

embedding = {
    "description": (
        "Two-dimensional PCA projection of V1–V28 plus scaled Amount, "
        "fitted on all 284,807 published transactions. Sample = 1,600 random "
        "legitimate transactions + all 492 fraud transactions."
    ),
    "columns": ["pc1", "pc2", "class", "amount", "time"],
    "explainedVariance": [r(v, 5) for v in pca.explained_variance_ratio_],
    "bounds": {
        "xMin": r(X_pca[:, 0].min(), 4),
        "xMax": r(X_pca[:, 0].max(), 4),
        "yMin": r(X_pca[:, 1].min(), 4),
        "yMax": r(X_pca[:, 1].max(), 4),
    },
    "points": embed_points,
}

# ---------------------------------------------------------------------------
# 4. MODEL — Logistic regression, held-out test split (deduplicated data)
# ---------------------------------------------------------------------------
print("→ Training model...")
model_features = [f"V{i}" for i in range(1, 29)] + ["Amount"]
X = clean[model_features]
y = clean["Class"]
X_train, X_test, y_train, y_test, idx_train, idx_test = train_test_split(
    X, y, clean.index, test_size=0.3, stratify=y, random_state=RANDOM_STATE
)
scaler = StandardScaler()
X_train_s = scaler.fit_transform(X_train)
X_test_s = scaler.transform(X_test)

model = LogisticRegression(
    class_weight="balanced", max_iter=2000, random_state=RANDOM_STATE
)
model.fit(X_train_s, y_train)
prob_test = model.predict_proba(X_test_s)[:, 1]
pred_test = (prob_test >= 0.5).astype(int)

tn, fp, fn, tp = confusion_matrix(y_test, pred_test).ravel()
precision, recall, f1, _ = precision_recall_fscore_support(
    y_test, pred_test, average="binary", zero_division=0
)
coef_order = np.argsort(np.abs(model.coef_[0]))[::-1][:8]
model_coefficients = [
    {
        "feature": model_features[i],
        "weight": r(model.coef_[0][i], 5),
        "direction": "increases" if model.coef_[0][i] > 0 else "decreases",
    }
    for i in coef_order
]

model_metrics = {
    "type": "Logistic regression (class_weight='balanced'), StandardScaler",
    "features": "V1–V28 + Amount",
    "trainRows": int(len(X_train)),
    "testRows": int(len(X_test)),
    "testFraud": int(y_test.sum()),
    "threshold": 0.5,
    "rocAuc": r(roc_auc_score(y_test, prob_test), 5),
    "averagePrecision": r(average_precision_score(y_test, prob_test), 5),
    "precision": r(precision, 5),
    "recall": r(recall, 5),
    "f1": r(f1, 5),
    "confusion": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    "topCoefficients": model_coefficients,
    "note": (
        "Scores are model predictions on held-out test data, not observed "
        "fraud. The model is a demonstration baseline, not a production system."
    ),
}

# Explorer sample: every fraud in the held-out test set + random legit test rows
print("→ Building explorer sample...")
test_frame = clean.loc[idx_test, ["Time", "Amount", "Class"] + top_feature_names].copy()
test_frame["score"] = prob_test
# map PCA coords for test rows (pca was fit on full published data index-aligned)
test_frame["pc1"] = X_pca[idx_test, 0]
test_frame["pc2"] = X_pca[idx_test, 1]
test_frame["sourceIndex"] = idx_test

test_fraud = test_frame[test_frame["Class"] == 1]
test_legit = test_frame[test_frame["Class"] == 0]
sample_legit = test_legit.sample(n=2400, random_state=RANDOM_STATE)
explorer_frame = pd.concat([test_fraud, sample_legit]).sample(
    frac=1, random_state=RANDOM_STATE
)

explorer_columns = [
    "sourceIndex",
    "Time",
    "Amount",
    "Class",
    *top_feature_names,
    "pc1",
    "pc2",
    "score",
]
explorer_rows = []
for row in explorer_frame[explorer_columns].itertuples(index=False, name=None):
    source_index, time_v, amount_v, class_v, *rest = row
    feats = rest[: len(top_feature_names)]
    pc1_v, pc2_v, score_v = rest[len(top_feature_names) :]
    explorer_rows.append(
        [
            int(source_index),
            int(round(time_v)),
            r(amount_v, 2),
            int(class_v),
            *[r(v, 3) for v in feats],
            r(pc1_v, 3),
            r(pc2_v, 3),
            r(score_v, 4),
        ]
    )

explorer = {
    "description": (
        "Held-out test sample: every fraud transaction in the test split plus "
        "2,400 randomly sampled legitimate test transactions. 'score' is the "
        "model's estimated fraud probability (a model prediction)."
    ),
    "columns": [
        "sourceIndex",
        "time",
        "amount",
        "class",
        *top_feature_names,
        "pc1",
        "pc2",
        "score",
    ],
    "rows": explorer_rows,
    "totalTestRows": int(len(X_test)),
    "sampleRows": int(len(explorer_rows)),
}

# ---------------------------------------------------------------------------
# 5. SUMMARY
# ---------------------------------------------------------------------------
summary = {
    "source": {
        "name": "Credit Card Fraud Detection",
        "publisher": "Machine Learning Group — ULB (Kaggle: mlg-ulb)",
        "url": "https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud",
        "mirror": "https://storage.googleapis.com/download.tensorflow.org/data/creditcard.csv",
        "period": "September 2013, European cardholders",
        "note": (
            "Anonymized research dataset. Not live banking data. V1–V28 are "
            "PCA components released by the dataset authors."
        ),
    },
    "cleaning": {
        "rawRows": raw_rows,
        "missingCells": missing_cells,
        "duplicateRowsRemoved": duplicate_rows,
        "rowsAfterCleaning": clean_rows,
        "rawFraud": raw_fraud,
        "cleanFraud": clean_fraud,
    },
    "overview": {
        "transactions": raw_rows,
        "fraud": raw_fraud,
        "legitimate": raw_rows - raw_fraud,
        "fraudRate": r(fraud_rate, 8),
        "fraudPercent": r(fraud_rate * 100, 4),
        "legitPerFraud": r(imbalance, 2),
        "timeSpanHours": r(time_span_hours, 2),
        "featureCount": 30,
    },
    "amount": {
        "all": describe(df["Amount"]),
        "fraud": describe(fraud["Amount"]),
        "legitimate": describe(legit["Amount"]),
    },
    "correlations": {
        "method": "Pearson correlation with Class (published dataset)",
        "top": top_correlations,
    },
    "amountHistogram": amount_histogram,
    "hourly": {
        "note": (
            "Time is seconds elapsed since the first transaction. Hour bins are "
            "elapsed hours (0–47), not clock time of day."
        ),
        "bins": hourly,
    },
    "model": model_metrics,
    "generatedBy": "analysis/analyze.py",
}

with open(OUT_DIR / "summary.json", "w") as f:
    json.dump(summary, f, separators=(",", ":"))
with open(OUT_DIR / "embedding.json", "w") as f:
    json.dump(embedding, f, separators=(",", ":"))
with open(OUT_DIR / "explorer.json", "w") as f:
    json.dump(explorer, f, separators=(",", ":"))

# ---------------------------------------------------------------------------
# 6. MATPLOTLIB FIGURES (analysis artifacts)
# ---------------------------------------------------------------------------
print("→ Rendering figures...")
plt.rcParams.update(
    {
        "figure.facecolor": "#0a0a0b",
        "axes.facecolor": "#0a0a0b",
        "axes.edgecolor": "#3a3a40",
        "axes.labelcolor": "#a8a8b0",
        "text.color": "#d8d8de",
        "xtick.color": "#7a7a82",
        "ytick.color": "#7a7a82",
        "font.size": 9,
    }
)

fig, ax = plt.subplots(figsize=(9, 4.5))
ax.hist(
    [legit["Amount"], fraud["Amount"]],
    bins=bin_edges,
    stacked=False,
    label=["Legitimate", "Fraud"],
    color=["#5b6472", "#5b7cff"],
)
ax.set_xscale("log")
ax.set_xlabel("Transaction amount (log scale)")
ax.set_ylabel("Transactions")
ax.set_title("Transaction amount distribution by class")
ax.legend(frameon=False)
fig.tight_layout()
fig.savefig(FIG_DIR / "amount_distribution.png", dpi=150)
plt.close(fig)

fig, ax = plt.subplots(figsize=(9, 4.5))
hours = [b["hour"] for b in hourly]
ax.plot(hours, [b["total"] for b in hourly], color="#8a8f9c", label="All transactions")
ax2 = ax.twinx()
ax2.plot(hours, [b["fraud"] for b in hourly], color="#5b7cff", label="Fraud")
ax2.set_ylabel("Fraud transactions", color="#5b7cff")
ax.set_xlabel("Elapsed hour")
ax.set_ylabel("Transactions")
ax.set_title("Transaction volume and fraud across the 48-hour window")
fig.tight_layout()
fig.savefig(FIG_DIR / "time_pattern.png", dpi=150)
plt.close(fig)

fig, ax = plt.subplots(figsize=(6, 4.5))
ax.bar(
    ["Legitimate", "Fraud"],
    [len(legit), len(fraud)],
    color=["#5b6472", "#5b7cff"],
)
ax.set_yscale("log")
ax.set_ylabel("Transactions (log scale)")
ax.set_title("Class imbalance")
fig.tight_layout()
fig.savefig(FIG_DIR / "class_balance.png", dpi=150)
plt.close(fig)

print("\n✓ Analysis complete")
print(f"  Transactions: {raw_rows:,} | fraud: {raw_fraud:,} ({fraud_rate*100:.4f}%)")
print(f"  Duplicates removed for modelling: {duplicate_rows:,}")
print(f"  ROC AUC: {model_metrics['rocAuc']} | AP: {model_metrics['averagePrecision']}")
print(f"  Files written to {OUT_DIR}")