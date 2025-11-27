export async function getBoroughs() {
  const res = await fetch("http://localhost:8000/boroughs");
  if (!res.ok) throw new Error("Failed to fetch boroughs");
  const data = await res.json();
  return data.boroughs;
}

export async function getCostPrediction(borough) {
  const res = await fetch(
    `http://localhost:8000/predict_cost?borough=${encodeURIComponent(
      borough
    )}&housing_type=1bed`
  );
  if (!res.ok) throw new Error("Failed to fetch prediction");
  return await res.json();
}

export async function getFeatureImportance() {
  const res = await fetch("http://localhost:8000/feature_importance");
  if (!res.ok) throw new Error("Failed to fetch feature importance");
  return await res.json();
}

export async function getRankings(metric = "total_cost_1bed", topN = 5) {
  const res = await fetch(
    `http://localhost:8000/rankings?metric=${encodeURIComponent(
      metric
    )}&top_n=${topN}`
  );
  if (!res.ok) throw new Error("Failed to fetch rankings");
  return await res.json();
}
