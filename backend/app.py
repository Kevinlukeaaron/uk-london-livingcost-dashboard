from pathlib import Path

import pandas as pd
import joblib
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware


# ======================
# Paths & Data Loading
# ======================

BASE_DIR = Path(__file__).resolve().parent.parent  # uk-london-livingcost-dashboard/
DATA_DIR = BASE_DIR / "data"

CSV_PATH = DATA_DIR / "london_costs.csv"
MODEL_PATH = DATA_DIR / "cost_model_rf.joblib"

if not CSV_PATH.exists():
    raise FileNotFoundError(f"Missing data file: {CSV_PATH}")

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Missing model file: {MODEL_PATH}")

df = pd.read_csv(CSV_PATH)
model = joblib.load(MODEL_PATH)

# Features must match what you used in training
FEATURE_COLS = df.drop(
    columns=["borough", "median_1bed", "total_cost_1bed"]
).columns.tolist()

# ======================
# Feature Importance Calculation
# ======================

importances = model.feature_importances_
pairs = sorted(zip(FEATURE_COLS, importances), key=lambda x: x[1], reverse=True)
FEATURE_NAMES_SORTED, FEATURE_IMPORTANCES_SORTED = zip(*pairs)


# ======================
# FastAPI App
# ======================

app = FastAPI(
    title="London Rent & Cost of Living API",
    description="Predicts monthly cost of living by London borough using ML + real data.",
    version="1.0.0",
)

# DEV: allow all origins so React on any port (3000/3001/etc.) can talk to API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ======================
# Helper
# ======================

def get_borough_row(borough: str):
    row = df[df["borough"].str.lower() == borough.lower()]
    if row.empty:
        raise HTTPException(status_code=404, detail=f"Unknown borough: {borough}")
    return row.iloc[0]


# ======================
# Routes
# ======================

@app.get("/boroughs")
def list_boroughs():
    boroughs = sorted(df["borough"].unique().tolist())
    return {"boroughs": boroughs}


@app.get("/stats")
def borough_stats(borough: str):
    row = get_borough_row(borough)

    return {
        "borough": row["borough"],
        "rent_median_1bed": float(row["median_1bed"]),
        "groceries_month": float(row["groceries_month"]),
        "utilities_month": float(row["utilities_month"]),
        "transport_month": float(row["transport_month"]),
        "total_cost_1bed": float(row["total_cost_1bed"]),
    }


@app.get("/predict_cost")
def predict_cost(borough: str, housing_type: str = "1bed"):

    if housing_type != "1bed":
        raise HTTPException(
            status_code=400,
            detail="Only housing_type='1bed' is supported right now.",
        )

    row = df[df["borough"].str.lower() == borough.lower()]
    if row.empty:
        raise HTTPException(status_code=404, detail=f"Unknown borough: {borough}")

    base = row.iloc[0]
    X = row[FEATURE_COLS]
    pred = float(model.predict(X)[0])

    return {
        "borough": base["borough"],
        "housing_type": housing_type,
        "rent_median_1bed": float(base["median_1bed"]),
        "groceries_month": float(base["groceries_month"]),
        "utilities_month": float(base["utilities_month"]),
        "transport_month": float(base["transport_month"]),
        "total_cost_1bed": float(base["total_cost_1bed"]),
        "model_prediction": pred,
    }


@app.get("/feature_importance")
def feature_importance():
    """
    Returns the Random Forest's feature importance,
    sorted from most → least important.
    """
    return {
        "features": list(FEATURE_NAMES_SORTED),
        "importances": [float(v) for v in FEATURE_IMPORTANCES_SORTED],
    }


@app.get("/rankings")
def rankings(metric: str = "total_cost_1bed", top_n: int = 5):
    """
    Return top-N cheapest and most expensive boroughs
    by total cost (default) or median rent.
    """
    allowed_metrics = {"total_cost_1bed", "median_1bed"}

    if metric not in allowed_metrics:
        raise HTTPException(
            status_code=400,
            detail=f"metric must be one of {sorted(allowed_metrics)}",
        )

    if top_n <= 0:
        raise HTTPException(
            status_code=400,
            detail="top_n must be a positive integer",
        )

    df_sorted = df.sort_values(metric)

    cheapest_df = df_sorted.head(top_n)[["borough", metric]]
    most_expensive_df = df_sorted.tail(top_n).iloc[::-1][["borough", metric]]

    cheapest = [
        {"borough": row["borough"], "value": float(row[metric])}
        for _, row in cheapest_df.iterrows()
    ]
    most_expensive = [
        {"borough": row["borough"], "value": float(row[metric])}
        for _, row in most_expensive_df.iterrows()
    ]

    return {
        "metric": metric,
        "cheapest": cheapest,
        "most_expensive": most_expensive,
    }
