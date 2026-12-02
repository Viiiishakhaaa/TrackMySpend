import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Brain,
  RefreshCw,
  Wallet,
  TrendingUp,
  ChevronDown,
  Send,
  Bot,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const answerFinancialQuestion = (rawQuestion, analysis) => {
  const question = rawQuestion.toLowerCase().trim();
  const summary = analysis?.summary || {};
  const categories = analysis?.categories || [];
  const prediction = analysis?.prediction;
  const recommendations = analysis?.savingRecommendations || [];
  const unusualSpending = analysis?.unusualSpending || [];
  const topCategory = categories[0];

  if (
    question.includes("forecast") ||
    question.includes("predict") ||
    question.includes("month end") ||
    question.includes("month-end") ||
    question.includes("end of month")
  ) {
    if (prediction?.projectedExpenses == null) {
      return "I need recorded expenses from this month before I can estimate your month-end spending.";
    }

    return `Based on your recorded expenses so far, your estimated total spending by month-end is ${money(
      prediction.projectedExpenses
    )}. This is a pace-based estimate, so your actual spending may differ.`;
  }

  if (
    question.includes("unusual") ||
    question.includes("abnormal") ||
    question.includes("spike") ||
    question.includes("higher than usual")
  ) {
    if (unusualSpending.length === 0) {
      return "I did not detect any category spending above my recent-history threshold. More recorded history can improve this comparison.";
    }

    return unusualSpending
      .map(
        (item) =>
          `${item.category}: ${money(
            item.currentAmount
          )} recorded so far, compared with an estimated ${money(
            item.expectedSpendSoFar
          )} for this point in the month based on the previous three months.`
      )
      .join(" ");
  }

  if (
    question.includes("save") ||
    question.includes("saving") ||
    question.includes("recommend") ||
    question.includes("reduce") ||
    question.includes("cut")
  ) {
    if (recommendations.length === 0) {
      return "I need more recorded income and expense activity before I can make a personalised saving recommendation.";
    }

    return recommendations
      .map((item) => {
        const estimate =
          item.suggestedSaving > 0
            ? ` Potential amount to free up: ${money(item.suggestedSaving)}.`
            : "";

        return `${item.title}: ${item.message}${estimate}`;
      })
      .join(" ");
  }

  if (
    question.includes("largest category") ||
    question.includes("top category") ||
    question.includes("spend most") ||
    question.includes("spending most") ||
    question.includes("biggest expense")
  ) {
    if (!topCategory) {
      return "There are no expense categories recorded for this month yet.";
    }

    return `${topCategory.name} is your largest expense category this month, with ${money(
      topCategory.amount
    )} spent. That is ${Number(topCategory.percentage || 0).toFixed(
      1
    )}% of your recorded expenses.`;
  }

  if (
    question.includes("category") ||
    question.includes("breakdown") ||
    question.includes("where")
  ) {
    if (categories.length === 0) {
      return "There are no expense categories recorded for this month yet.";
    }

    return `Your category spending this month is: ${categories
      .map((category) => `${category.name}: ${money(category.amount)}`)
      .join("; ")}.`;
  }

  if (
    question.includes("income") ||
    question.includes("cash flow") ||
    question.includes("cashflow") ||
    question.includes("net")
  ) {
    return `This month, your recorded income is ${money(
      summary.income
    )}, recorded expenses are ${money(
      summary.expenses
    )}, and your net cash flow is ${money(summary.net)}.`;
  }

  if (
    question.includes("expense") ||
    question.includes("spent") ||
    question.includes("spending") ||
    question.includes("total")
  ) {
    return `Your recorded expenses for ${
      analysis.period?.label || "this month"
    } total ${money(summary.expenses)}. Your recorded income is ${money(
      summary.income
    )}, leaving a net cash flow of ${money(summary.net)}.`;
  }

  return "I can answer questions about income, expenses, category spending, month-end prediction, unusual spending, and saving recommendations. Try asking: “Where am I spending the most?”, “Will I overspend this month?”, or “How can I save?”";
};

const styles = `
  .athena-page {
    min-height: 100vh;
    padding: clamp(20px, 4vw, 44px);
    background: #11110f;
    color: #eee8dc;
  }

  .athena-wrap {
    max-width: 1120px;
    margin: 0 auto;
  }

  .athena-back {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    border: 0;
    background: transparent;
    color: #bdb3a3;
    padding: 8px 0;
    cursor: pointer;
    margin-bottom: 22px;
  }

  .athena-back:hover {
    color: #e2c581;
  }

  .athena-hero {
    padding: 8px 0 28px;
    border-bottom: 1px solid rgba(214,184,121,.2);
    margin-bottom: 24px;
  }

  .athena-eyebrow {
    color: #d6b879;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .14em;
    text-transform: uppercase;
    margin: 0 0 13px;
  }

  .athena-heading {
    font-size: clamp(30px, 4vw, 46px);
    line-height: 1.12;
    letter-spacing: -.04em;
    font-weight: 650;
    margin: 0;
  }

  .athena-description {
    color: #aaa397;
    line-height: 1.7;
    font-size: 14px;
    max-width: 620px;
    margin: 13px 0 19px;
  }

  .athena-hero-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px;
  }

  .athena-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border: 1px solid rgba(214,184,121,.35);
    background: #d6b879;
    color: #1a1711;
    border-radius: 999px;
    padding: 10px 15px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
  }

  .athena-button:disabled {
    opacity: .55;
    cursor: wait;
  }

  .athena-period {
    color: #8f887c;
    font-size: 11px;
    letter-spacing: .07em;
  }

  .athena-period strong {
    color: #eee8dc;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0;
    margin-left: 6px;
  }

  .athena-overview {
    padding: 22px 0 25px;
    border-bottom: 1px solid rgba(214,184,121,.16);
  }

  .athena-overview-title {
    font-size: 17px;
    font-weight: 600;
    margin: 0 0 19px;
  }

  .athena-metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .athena-metric {
    min-width: 0;
    padding: 2px 20px;
    border-left: 1px solid rgba(214,184,121,.17);
  }

  .athena-metric:first-child {
    border-left: 0;
    padding-left: 0;
  }

  .athena-metric-label {
    color: #a59c8e;
    font-size: 12px;
    margin-bottom: 10px;
  }

  .athena-metric-value {
    font-size: clamp(20px, 2.2vw, 27px);
    font-weight: 650;
    letter-spacing: -.03em;
    overflow-wrap: anywhere;
  }

  .athena-metric-note {
    color: #827b70;
    font-size: 11px;
    margin-top: 7px;
  }

  .athena-features {
    padding: 12px 0 8px;
  }

  .athena-feature {
    border-bottom: 1px solid rgba(214,184,121,.15);
  }

  .athena-feature-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    width: 100%;
    padding: 19px 0;
    border: 0;
    background: transparent;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }

  .athena-feature-toggle:hover .athena-feature-title {
    color: #e2c581;
  }

  .athena-feature-title {
    display: block;
    font-size: 15px;
    font-weight: 600;
    transition: color .15s ease;
  }

  .athena-feature-description {
    display: block;
    color: #8f887c;
    font-size: 12px;
    line-height: 1.5;
    margin-top: 5px;
  }

  .athena-chevron {
    color: #a99a7c;
    flex-shrink: 0;
    transition: transform .18s ease;
  }

  .athena-chevron.open {
    transform: rotate(180deg);
  }

  .athena-feature-content {
    padding: 0 0 23px;
    color: #bdb4a6;
    font-size: 13px;
    line-height: 1.75;
  }

  .athena-feature-content p {
    margin: 0;
  }

  .athena-feature-content p + p {
    margin-top: 10px;
  }

  .athena-forecast-number {
    color: #eee8dc;
    font-size: clamp(28px, 4vw, 40px);
    font-weight: 650;
    letter-spacing: -.04em;
    margin: 4px 0 8px;
  }

  .athena-category-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .athena-category-top {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    align-items: baseline;
    font-size: 13px;
    margin-bottom: 7px;
  }

  .athena-category-top strong {
    font-weight: 600;
    white-space: nowrap;
  }

  .athena-track {
    height: 6px;
    border-radius: 99px;
    overflow: hidden;
    background: #302d27;
  }

  .athena-bar {
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #a9874d, #e0c27f);
  }

  .athena-category-foot {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    color: #817a70;
    font-size: 11px;
    margin-top: 6px;
  }

  .athena-detail-row {
    display: grid;
    grid-template-columns: minmax(160px, .7fr) minmax(0, 1.3fr);
    gap: 22px;
    padding: 13px 0;
    border-top: 1px solid rgba(214,184,121,.12);
  }

  .athena-detail-row:first-child {
    border-top: 0;
    padding-top: 0;
  }

  .athena-detail-row strong {
    color: #eee8dc;
    font-weight: 600;
  }

  .athena-detail-row p {
    margin: 0;
    color: #aaa397;
  }

  .athena-ask {
    margin-top: 28px;
    padding: 23px;
    border: 1px solid rgba(214,184,121,.22);
    border-radius: 17px;
    background: #191816;
  }

  .athena-ask-header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  .athena-ask-icon {
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 12px;
    color: #e4c783;
    border: 1px solid rgba(214,184,121,.25);
    background: rgba(214,184,121,.08);
    flex-shrink: 0;
  }

  .athena-ask-header h2 {
    margin: 1px 0 5px;
    font-size: 17px;
  }

  .athena-ask-header p {
    margin: 0;
    color: #968e82;
    font-size: 12px;
    line-height: 1.6;
  }

  .athena-question-form {
    display: flex;
    gap: 10px;
    margin-top: 20px;
  }

  .athena-question-input {
    flex: 1;
    min-width: 0;
    border: 1px solid rgba(214,184,121,.2);
    background: #11110f;
    color: #eee8dc;
    border-radius: 11px;
    padding: 12px 14px;
    font-size: 14px;
    outline: none;
  }

  .athena-question-input:focus {
    border-color: rgba(214,184,121,.55);
  }

  .athena-question-input::placeholder {
    color: #716b61;
  }

  .athena-suggestions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }

  .athena-suggestion {
    border: 1px solid rgba(214,184,121,.14);
    border-radius: 999px;
    padding: 7px 11px;
    color: #a9a091;
    background: transparent;
    font-size: 11px;
    cursor: pointer;
  }

  .athena-suggestion:hover {
    color: #e8d3a5;
    border-color: rgba(214,184,121,.4);
  }

  .athena-answer {
    margin-top: 17px;
    padding-top: 16px;
    border-top: 1px solid rgba(214,184,121,.15);
  }

  .athena-answer-question {
    color: #d6b879;
    font-size: 12px;
    font-weight: 600;
    margin-bottom: 7px;
  }

  .athena-answer p {
    color: #c1b8aa;
    font-size: 13px;
    line-height: 1.75;
    margin: 0;
  }

  .athena-message {
    color: #aaa397;
    line-height: 1.7;
    padding: 18px 0;
  }

  @media (max-width: 800px) {
    .athena-metrics {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px 0;
    }

    .athena-metric:nth-child(3) {
      border-left: 0;
      padding-left: 0;
    }
  }

  @media (max-width: 560px) {
    .athena-page {
      padding: 18px 15px 30px;
    }

    .athena-metric {
      padding: 0 12px;
    }

    .athena-metric:nth-child(odd) {
      border-left: 0;
      padding-left: 0;
    }

    .athena-metric-value {
      font-size: 20px;
    }

    .athena-detail-row {
      grid-template-columns: 1fr;
      gap: 5px;
    }

    .athena-question-form {
      flex-direction: column;
    }

    .athena-question-form .athena-button {
      width: 100%;
    }

    .athena-ask {
      padding: 18px;
    }
  }
`;

const featureItems = [
  {
    id: "prediction",
    title: "Expense Prediction",
    description: "A month-end estimate based on your current spending pace",
  },
  {
    id: "unusual",
    title: "Unusual Spending",
    description: "Spending that differs from your recent history",
  },
  {
    id: "saving",
    title: "Saving Recommendations",
    description: "Practical ideas based on your recorded activity",
  },
  {
    id: "categories",
    title: "Category-wise Spending",
    description: "See which categories account for your expenses",
  },
  {
    id: "goals",
    title: "Financial Goal Tracking",
    description: "Manage goals and track your progress",
  },
];

export default function AthenaAnalysis() {
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openFeature, setOpenFeature] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answeredQuestion, setAnsweredQuestion] = useState("");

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

  const askAthena = (event) => {
    event.preventDefault();

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || !analysis) return;

    setAnsweredQuestion(trimmedQuestion);
    setAnswer(answerFinancialQuestion(trimmedQuestion, analysis));
  };

  const askSuggestedQuestion = (suggestedQuestion) => {
    setQuestion(suggestedQuestion);
    setAnsweredQuestion(suggestedQuestion);
    setAnswer(answerFinancialQuestion(suggestedQuestion, analysis));
  };

  const summary = analysis?.summary || {};
  const prediction = analysis?.prediction;
  const categories = analysis?.categories || [];
  const unusualSpending = analysis?.unusualSpending || [];
  const recommendations = analysis?.savingRecommendations || [];

  const renderFeatureContent = (featureId) => {
    if (featureId === "prediction") {
      if (prediction?.projectedExpenses == null) {
        return (
          <p>
            Add expense transactions this month to estimate your month-end
            spending.
          </p>
        );
      }

      return (
        <>
          <div className="athena-forecast-number">
            {money(prediction.projectedExpenses)}
          </div>
          <p>
            Estimated total expenses by month-end, based on{" "}
            {money(prediction.basedOnRecordedExpenses)} recorded over{" "}
            {prediction.daysElapsed} of {prediction.daysInMonth} days.
          </p>
          <p>
            This is a pace-based estimate, not a guarantee. Actual spending may
            change as the month goes on.
          </p>
        </>
      );
    }

    if (featureId === "unusual") {
      if (!unusualSpending.length) {
        return (
          <p>
            No unusual category spending was detected from your available
            history. More recorded transactions can improve this comparison.
          </p>
        );
      }

      return unusualSpending.map((item, index) => (
        <div
          className="athena-detail-row"
          key={`${item.category}-${index}`}
        >
          <strong>{item.category}</strong>
          <p>
            {money(item.currentAmount)} recorded so far, compared with an
            estimated {money(item.expectedSpendSoFar)} for this point in the
            month based on the previous three months.
          </p>
        </div>
      ));
    }

    if (featureId === "saving") {
      if (!recommendations.length) {
        return (
          <p>
            More recorded income and expense activity will help Athena suggest
            ways to save.
          </p>
        );
      }

      return recommendations.map((item, index) => (
        <div className="athena-detail-row" key={`${item.title}-${index}`}>
          <strong>{item.title}</strong>
          <p>
            {item.message}
            {item.suggestedSaving > 0 &&
              ` Potential amount to free up: ${money(item.suggestedSaving)}.`}
          </p>
        </div>
      ));
    }

    if (featureId === "categories") {
      if (!categories.length) {
        return <p>No expense categories recorded for this month yet.</p>;
      }

      return (
        <div className="athena-category-list">
          {categories.map((category) => (
            <div key={category.name}>
              <div className="athena-category-top">
                <span>{category.name}</span>
                <strong>{money(category.amount)}</strong>
              </div>
              <div className="athena-track">
                <div
                  className="athena-bar"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, Number(category.percentage || 0))
                    )}%`,
                  }}
                />
              </div>
              <div className="athena-category-foot">
                <span>
                  {Number(category.percentage || 0).toFixed(1)}% of expenses
                </span>
                {category.name === categories[0]?.name && (
                  <span>Highest this month</span>
                )}
              </div>
            </div>
          ))}
          {analysis?.lifetimeTopCategory && (
            <p>
              Across your recorded history, your highest-spending category is{" "}
              <strong>{analysis.lifetimeTopCategory.name}</strong> (
              {money(analysis.lifetimeTopCategory.amount)}).
            </p>
          )}
        </div>
      );
    }

    if (featureId === "goals") {
      return (
        <p>
          Create goals, add or withdraw contributions, and track your progress
          in the Savings Goals section of TrackMySpend.
        </p>
      );
    }

    return null;
  };

  return (
    <main className="athena-page">
      <style>{styles}</style>

      <div className="athena-wrap">
        <button className="athena-back" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={15} />
          Back to dashboard
        </button>

        <section className="athena-hero">
          <p className="athena-eyebrow">Athena Intelligence</p>
          <h1 className="athena-heading">Your money, with perspective.</h1>
          <p className="athena-description">
            A clearer view of your spending, with details available when you
            need them.
          </p>
          <div className="athena-hero-actions">
            <button
              className="athena-button"
              onClick={loadAnalysis}
              disabled={loading}
            >
              <RefreshCw size={15} />
              {loading ? "Analysing…" : "Refresh"}
            </button>
            <span className="athena-period">
              PERIOD
              <strong>{analysis?.period?.label || "This month"}</strong>
            </span>
          </div>
        </section>

        {loading && (
          <p className="athena-message">Athena is reviewing your transactions…</p>
        )}

        {!loading && error && (
          <section className="athena-message">
            <p>{error}</p>
            <button className="athena-button" onClick={loadAnalysis}>
              Try again
            </button>
          </section>
        )}

        {!loading && !error && analysis && (
          <>
            <section className="athena-overview">
              <h2 className="athena-overview-title">This month at a glance</h2>
              <div className="athena-metrics">
                <article className="athena-metric">
                  <div className="athena-metric-label">Income</div>
                  <div className="athena-metric-value">
                    {money(summary.income)}
                  </div>
                </article>

                <article className="athena-metric">
                  <div className="athena-metric-label">Expenses</div>
                  <div className="athena-metric-value">
                    {money(summary.expenses)}
                  </div>
                </article>

                <article className="athena-metric">
                  <div className="athena-metric-label">Left after expenses</div>
                  <div className="athena-metric-value">{money(summary.net)}</div>
                </article>

                <article className="athena-metric">
                  <div className="athena-metric-label">Month-end estimate</div>
                  <div className="athena-metric-value">
                    {prediction?.projectedExpenses == null
                      ? "—"
                      : money(prediction.projectedExpenses)}
                  </div>
                </article>
              </div>
            </section>

            <section className="athena-features" aria-label="Athena features">
              {featureItems.map((feature) => {
                const isOpen = openFeature === feature.id;

                return (
                  <article className="athena-feature" key={feature.id}>
                    <button
                      className="athena-feature-toggle"
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenFeature(isOpen ? "" : feature.id)
                      }
                    >
                      <span>
                        <span className="athena-feature-title">
                          {feature.title}
                        </span>
                        <span className="athena-feature-description">
                          {feature.description}
                        </span>
                      </span>
                      <ChevronDown
                        size={18}
                        className={`athena-chevron ${isOpen ? "open" : ""}`}
                      />
                    </button>

                    {isOpen && (
                      <div className="athena-feature-content">
                        {renderFeatureContent(feature.id)}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>

            <section className="athena-ask">
              <div className="athena-ask-header">
                <span className="athena-ask-icon">
                  <Bot size={20} />
                </span>
                <div>
                  <h2>Ask Athena</h2>
                  <p>
                    Ask about the financial activity recorded in your account.
                  </p>
                </div>
              </div>

              <form className="athena-question-form" onSubmit={askAthena}>
                <input
                  className="athena-question-input"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="What would you like to know?"
                  aria-label="Ask Athena a financial question"
                />
                <button
                  className="athena-button"
                  type="submit"
                  disabled={!question.trim()}
                >
                  <Send size={15} />
                  Ask
                </button>
              </form>

              <div className="athena-suggestions">
                {[
                  "Where am I spending the most?",
                  "How can I save?",
                  "Is my spending unusual?",
                  "Predict my month-end expenses",
                ].map((suggestion) => (
                  <button
                    className="athena-suggestion"
                    type="button"
                    key={suggestion}
                    onClick={() => askSuggestedQuestion(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              {answer && (
                <article className="athena-answer">
                  <div className="athena-answer-question">
                    {answeredQuestion}
                  </div>
                  <p>{answer}</p>
                </article>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}