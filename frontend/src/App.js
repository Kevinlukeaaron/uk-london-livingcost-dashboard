import React, { useEffect, useState } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";
import {
  getBoroughs,
  getCostPrediction,
  getFeatureImportance,
  getRankings,
} from "./services/api";

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

function App() {
  const [boroughs, setBoroughs] = useState([]);
  const [selectedBorough, setSelectedBorough] = useState("");
  const [data, setData] = useState(null);
  const [featImp, setFeatImp] = useState(null);
  const [rankings, setRankings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load boroughs on first render
  useEffect(() => {
    async function loadBoroughs() {
      try {
        const list = await getBoroughs();
        setBoroughs(list);
        if (list.length > 0) {
          setSelectedBorough(list[0]);
        }
      } catch (err) {
        setError("Failed to load boroughs");
      }
    }
    loadBoroughs();
  }, []);

  // Load feature importance once
  useEffect(() => {
    async function loadFeatureImportance() {
      try {
        const res = await getFeatureImportance();
        setFeatImp(res);
      } catch (err) {
        console.error(err);
      }
    }
    loadFeatureImportance();
  }, []);

  // Load rankings once
  useEffect(() => {
    async function loadRankings() {
      try {
        const res = await getRankings("total_cost_1bed", 5);
        setRankings(res);
      } catch (err) {
        console.error(err);
      }
    }
    loadRankings();
  }, []);

  // Load cost prediction whenever borough changes
  useEffect(() => {
    if (!selectedBorough) return;
    async function loadData() {
      setLoading(true);
      setError("");
      try {
        const res = await getCostPrediction(selectedBorough);
        setData(res);
      } catch (err) {
        setError("Failed to load cost data");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedBorough]);

  const handleChange = (e) => {
    setSelectedBorough(e.target.value);
  };

  // Per-borough cost breakdown chart
  const chartData =
    data &&
    ({
      labels: ["Rent", "Groceries", "Utilities", "Transport"],
      datasets: [
        {
          label: "Monthly cost (£)",
          data: [
            data.rent_median_1bed,
            data.groceries_month,
            data.utilities_month,
            data.transport_month,
          ],
          backgroundColor: "rgba(59,130,246,0.85)",
          borderColor: "rgba(96,165,250,1)",
          borderWidth: 2,
        },
      ],
    });

  // Global feature importance chart
  const featureImportanceData =
    featImp &&
    ({
      labels: featImp.features,
      datasets: [
        {
          label: "Relative importance",
          data: featImp.importances,
          backgroundColor: "rgba(16,185,129,0.85)",
          borderColor: "rgba(5,150,105,1)",
          borderWidth: 2,
        },
      ],
    });

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "2rem",
        background: "#0f172a",
        color: "#e5e7eb",
        fontFamily: "system-ui",
      }}
    >
      <h1 style={{ fontSize: "2rem", fontWeight: "700", marginBottom: "1rem" }}>
        London Rent & Cost of Living Dashboard
      </h1>
      <p style={{ marginBottom: "1.5rem", color: "#9ca3af" }}>
        Select a borough to see estimated monthly living costs for a 1-bed tenant.
      </p>

      <div style={{ marginBottom: "1.5rem" }}>
        <label style={{ marginRight: "0.75rem" }}>Borough:</label>
        <select
          value={selectedBorough}
          onChange={handleChange}
          style={{
            padding: "0.5rem 0.75rem",
            borderRadius: "0.5rem",
            border: "1px solid #4b5563",
            background: "#020617",
            color: "#e5e7eb",
          }}
        >
          {boroughs.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div style={{ color: "#f97373", marginBottom: "1rem" }}>{error}</div>
      )}

      {loading && <div>Loading cost estimates…</div>}

      {data && !loading && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2fr 1fr",
              gap: "1.5rem",
              alignItems: "flex-start",
            }}
          >
            <div
              style={{
                padding: "1.5rem",
                borderRadius: "1rem",
                background: "#020617",
                boxShadow: "0 10px 25px rgba(0,0,0,0.6)",
              }}
            >
              <h2
                style={{
                  marginBottom: "1rem",
                  fontSize: "1.25rem",
                  fontWeight: "600",
                }}
              >
                Monthly Cost Breakdown
              </h2>

              <Bar
                data={chartData}
                options={{
                  plugins: {
                    legend: { labels: { color: "#e5e7eb" } },
                  },
                  scales: {
                    x: {
                      ticks: { color: "#e5e7eb" },
                      grid: { color: "rgba(148,163,184,0.2)" },
                    },
                    y: {
                      ticks: { color: "#e5e7eb" },
                      grid: { color: "rgba(148,163,184,0.2)" },
                    },
                  },
                }}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div
                style={{
                  padding: "1.25rem",
                  borderRadius: "1rem",
                  background: "#020617",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.6)",
                }}
              >
                <h3
                  style={{
                    fontSize: "1rem",
                    marginBottom: "0.5rem",
                    color: "#9ca3af",
                  }}
                >
                  Estimated total monthly cost (data)
                </h3>
                <p style={{ fontSize: "1.75rem", fontWeight: "700" }}>
                  £{Math.round(data.total_cost_1bed)}
                </p>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    marginTop: "0.25rem",
                  }}
                >
                  Includes rent, groceries, utilities and transport.
                </p>
              </div>

              <div
                style={{
                  padding: "1.25rem",
                  borderRadius: "1rem",
                  background: "#020617",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.6)",
                }}
              >
                <h3
                  style={{
                    fontSize: "1rem",
                    marginBottom: "0.5rem",
                    color: "#9ca3af",
                  }}
                >
                  Model-predicted monthly cost
                </h3>
                <p style={{ fontSize: "1.5rem", fontWeight: "700" }}>
                  £{Math.round(data.model_prediction)}
                </p>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "#6b7280",
                    marginTop: "0.25rem",
                  }}
                >
                  Random Forest trained on borough-level cost features.
                </p>
              </div>
            </div>
          </div>

          {featureImportanceData && (
            <div
              style={{
                marginTop: "2rem",
                padding: "1.5rem",
                borderRadius: "1rem",
                background: "#020617",
                boxShadow: "0 10px 25px rgba(0,0,0,0.6)",
              }}
            >
              <h2
                style={{
                  marginBottom: "1rem",
                  fontSize: "1.25rem",
                  fontWeight: "600",
                }}
              >
                What drives cost-of-living predictions?
              </h2>
              <Bar
                data={featureImportanceData}
                options={{
                  indexAxis: "y",
                  plugins: {
                    legend: { display: false },
                  },
                  scales: {
                    x: {
                      ticks: { color: "#e5e7eb" },
                      grid: { color: "rgba(148,163,184,0.2)" },
                    },
                    y: {
                      ticks: { color: "#e5e7eb" },
                      grid: { color: "rgba(148,163,184,0.1)" },
                    },
                  },
                }}
              />
              <p
                style={{
                  fontSize: "0.85rem",
                  color: "#6b7280",
                  marginTop: "0.75rem",
                }}
              >
                Higher bars mean the model relies more on that feature when
                predicting total monthly cost across all boroughs.
              </p>
            </div>
          )}

          {rankings && (
            <div
              style={{
                marginTop: "2rem",
                padding: "1.5rem",
                borderRadius: "1rem",
                background: "#020617",
                boxShadow: "0 10px 25px rgba(0,0,0,0.6)",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "1.5rem",
              }}
            >
              <div>
                <h2
                  style={{
                    marginBottom: "0.75rem",
                    fontSize: "1.1rem",
                    fontWeight: "600",
                  }}
                >
                  Top {rankings.cheapest.length} cheapest boroughs
                </h2>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {rankings.cheapest.map((item, idx) => (
                    <li
                      key={item.borough}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "0.5rem 0.75rem",
                        borderRadius: "0.5rem",
                        background: "rgba(22,163,74,0.12)",
                        marginBottom: "0.4rem",
                      }}
                    >
                      <span>
                        #{idx + 1} {item.borough}
                      </span>
                      <span>£{Math.round(item.value)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2
                  style={{
                    marginBottom: "0.75rem",
                    fontSize: "1.1rem",
                    fontWeight: "600",
                  }}
                >
                  Top {rankings.most_expensive.length} most expensive boroughs
                </h2>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {rankings.most_expensive.map((item, idx) => (
                    <li
                      key={item.borough}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "0.5rem 0.75rem",
                        borderRadius: "0.5rem",
                        background: "rgba(220,38,38,0.18)",
                        marginBottom: "0.4rem",
                      }}
                    >
                      <span>
                        #{idx + 1} {item.borough}
                      </span>
                      <span>£{Math.round(item.value)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
