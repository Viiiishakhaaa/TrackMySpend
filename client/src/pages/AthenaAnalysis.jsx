import { useEffect, useState } from "react";
import {
  Brain,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Wallet,
  ChartNoAxesColumn,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const styles = {
  page: {
    minHeight: "100vh",
    padding: "clamp(20px, 4vw, 42px)",
    background: "#11110f",
    color: "#eee8dc",
    fontFamily: "inherit",
  },
  wrap: { maxWidth: 1120, margin: "0 auto" },
  back: {
    border: "1px solid rgba(214,184,121,.25)",
    background: "transparent",
    color: "#d6b879",
    padding: "9px 13px",
    borderRadius: 10,
    cursor: "pointer",
    marginBottom: 24,
  },
  hero: {
    border: "1px solid rgba(214,184,121,.2)",
    borderRadius: 18,
    padding: "clamp(22px, 4vw, 34px)",
    background: "linear-gradient(135deg, #24221e, #171715)",
    marginBottom: 22,
  },
  eyebrow: {
    color: "#d6b879",
    fontSize: 12,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    margin: "0 0 12px",
  },
  heading: { fontSize: "clamp(28px, 4vw, 40px)", margin: 0 },
  muted: { color: "#aaa397", lineHeight: 1.65 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: 14,
    marginBottom: 22,
  },
  card: {
    border: "1px solid rgba(214,184,121,.16)",
    borderRadius: 15,
    background: "#1a1916",
    padding: 20,
    minWidth: 0,
  },
  label: { color: "#aaa397", fontSize: 13, marginBottom: 12 },
  value: { fontSize: 25, fontWeight: 650, overflowWrap: "anywhere" },
  sectionTitle: { fontSize: 19, margin: "0 0 16px" },
  insight: {
    border: "1px solid rgba(214,184,121,.14)",
    borderRadius: 12,
    padding: 17,
    background: "#1a1916",
    marginBottom: 12,
  },
  categoryRow: {
    display: "grid",
    gridTemplateColumns: "minmax(100px, 1fr) minmax(90px, 2fr) auto",
    gap: 12,
    alignItems: "center",
    margin: "15px 0",
  },
  track: {
    height: 8,
    borderRadius: 99,
    background: "#33302a",
    overflow: "hidden",
  },
  bar: {
    height: "100%",
    borderRadius: 99,
    background: "#d6b879",
  },
  button: {
    border: "1px solid rgba(214,184,121,.3)",
    background: "#29251e",
    color: "#e8d3a5",
    borderRadius: 10,
    padding: "10px 14px",
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    cursor: "pointer",
  },
};

export default function AthenaAnalysis() {
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalysis = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/dashboard/athena-analysis");
      setAnalysis(response.data?.data ?? null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Athena could not load your spending analysis. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysis();
  }, []);

  const summary = analysis?.summary;
  const expenseChange = summary?.expenseChangePercentage;

  return (
    <main style={styles.page}>
      <div style={styles.wrap}>
        <button style={styles.back} onClick={() => navigate("/dashboard")}>
          ← Back to dashboard
        </button>

        <section style={styles.hero}>
          <p style={styles.eyebrow}>Mastermind · Athena Intelligence</p>
          <h1 style={styles.heading}>
            <Brain
              size={30}
              style={{ verticalAlign: "middle", marginRight: 12, color: "#d6b879" }}
            />
            Spending Analysis
          </h1>
          <p style={styles.muted}>
            Understand where your money is going with insights based on your
            recorded transactions.
          </p>
          <button style={styles.button} onClick={loadAnalysis} disabled={loading}>
            <RefreshCw size={16} />
            {loading ? "Analysing…" : "Refresh analysis"}
          </button>
        </section>

        {loading && (
          <p style={styles.muted}>Athena is reviewing your transactions…</p>
        )}

        {!loading && error && (
          <section style={styles.card}>
            <h2 style={styles.sectionTitle}>Analysis unavailable</h2>
            <p style={styles.muted}>{error}</p>
            <button style={styles.button} onClick={loadAnalysis}>
              Try again
            </button>
          </section>
        )}

        {!loading && !error && analysis && (
          <>
            <p style={styles.muted}>
              Analysis period: <strong>{analysis.period?.label || "This month"}</strong>
            </p>

            <section style={styles.grid}>
              <article style={styles.card}>
                <div style={styles.label}>
                  <Wallet size={16} style={{ verticalAlign: "middle" }} /> Income
                </div>
                <div style={styles.value}>{money(summary?.income)}</div>
              </article>

              <article style={styles.card}>
                <div style={styles.label}>Expenses</div>
                <div style={styles.value}>{money(summary?.expenses)}</div>
              </article>

              <article style={styles.card}>
                <div style={styles.label}>Net cash flow</div>
                <div style={styles.value}>{money(summary?.net)}</div>
              </article>

              <article style={styles.card}>
                <div style={styles.label}>
                  <ChartNoAxesColumn
                    size={16}
                    style={{ verticalAlign: "middle" }}
                  />{" "}
                  Compared with last month
                </div>
                <div style={styles.value}>
                  {expenseChange == null
                    ? "—"
                    : `${expenseChange > 0 ? "+" : ""}${Number(
                        expenseChange
                      ).toFixed(1)}%`}
                </div>
                <p style={styles.muted}>
                  Previous month: {money(summary?.previousExpenses)}
                </p>
              </article>
            </section>

            <section style={styles.card}>
              <h2 style={styles.sectionTitle}>
                <Sparkles
                  size={19}
                  style={{ color: "#d6b879", verticalAlign: "middle" }}
                />{" "}
                Athena’s observations
              </h2>

              {analysis.insights?.length ? (
                analysis.insights.map((insight, index) => (
                  <article style={styles.insight} key={`${insight.title}-${index}`}>
                    <strong>{insight.title}</strong>
                    <p style={{ ...styles.muted, marginBottom: 0 }}>
                      {insight.message}
                    </p>
                  </article>
                ))
              ) : (
                <p style={styles.muted}>
                  Add more transactions to give Athena data to analyse.
                </p>
              )}
            </section>

            <section style={{ ...styles.card, marginTop: 22 }}>
              <h2 style={styles.sectionTitle}>Category spending this month</h2>

              {analysis.categories?.length ? (
                analysis.categories.map((category) => (
                  <div style={styles.categoryRow} key={category.name}>
                    <span>{category.name}</span>
                    <div style={styles.track}>
                      <div
                        style={{
                          ...styles.bar,
                          width: `${Math.min(
                            100,
                            Math.max(0, Number(category.percentage || 0))
                          )}%`,
                        }}
                      />
                    </div>
                    <strong>{money(category.amount)}</strong>
                  </div>
                ))
              ) : (
                <p style={styles.muted}>
                  No expense categories recorded for this month yet.
                </p>
              )}

              {analysis.lifetimeTopCategory && (
                <p style={styles.muted}>
                  Your highest-spending category across recorded history is{" "}
                  <strong>{analysis.lifetimeTopCategory.name}</strong> (
                  {money(analysis.lifetimeTopCategory.amount)}).
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}