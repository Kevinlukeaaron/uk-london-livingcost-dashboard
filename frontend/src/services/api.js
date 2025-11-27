const API_BASE =
  process.env.REACT_APP_API_BASE || "http://localhost:8000";

async function handleResponse(res) {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json();
}

export async function getBoroughs() {
  const res = await fetch(`${API_BASE}/boroughs`);
  const data = await handleResponse(res);
  return data.boroughs;
}

export async function getCostPrediction(borough) {
  const res = await fetch(
    `${API_BASE}/predict_cost?borough=${encodeURIComponent(
      borough
    )}&housing_type=1bed`
  );
  return handleResponse(res);
}

export async function getFeatureImportance() {
  const res = await fetch(`${API_BASE}/feature_importance`);
  return handleResponse(res);
}

export async function getRankings(metric = "total_cost_1bed", topN = 5) {
  const res = await fetch(
    `${API_BASE}/rankings?metric=${encodeURIComponent(
      metric
    )}&top_n=${topN}`
  );
  return handleResponse(res);
}
