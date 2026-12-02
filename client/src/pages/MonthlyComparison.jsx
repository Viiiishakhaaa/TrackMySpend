import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Target,
  ShoppingBag,
  Repeat2,
  Settings,
  LogOut,
  RefreshCw,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const menu = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Transactions", icon: ArrowLeftRight, path: "/transactions" },
  { label: "Budgets", icon: Wallet, path: "/budgets" },
  { label: "Savings Goals", icon: Target, path: "/savings-goals" },
  { label: "Categories", icon: ShoppingBag, path: "/categories" },
  {
    label: "Recurring Transactions",
    icon: Repeat2,
    path: "/recurring-transactions",
  },
  {
    label: "Monthly Comparison",
    icon: CalendarDays,
    path: "/monthly-comparison",
  },
];

const getMonthValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const getMonthOptions = () => {
  const options = [];
  const now = new Date();

  for (let offset = 0; offset < 60; offset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);

    options.push({
      value: getMonthValue(date),
      label: date.toLocaleString("en-IN", {
        month: "long",
        year: "numeric",
      }),
    });
  }

  return options;
};

const monthOptions = getMonthOptions();

const chartColors = {
  first: "#8b8174",
  second: "#d6b879",
  track: "rgba(214, 184, 121, 0.12)",
  text: "#c8c0b5",
  border: "rgba(214, 184, 121, 0.18)",
};

function BarPair({ firstValue, secondValue, maxValue, formatMoney }) {
  const safeMax = maxValue > 0 ? maxValue : 1;
  const firstWidth = Math.max(0, (Number(firstValue || 0) / safeMax) * 100);
  const secondWidth = Math.max(0, (Number(secondValue || 0) / safeMax) * 100);

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 5,
            color: chartColors.text,
            fontSize: 12,
          }}
        >
          <span>First month</span>
          <strong>{formatMoney(firstValue)}</strong>
        </div>

        <div
          style={{
            height: 10,
            background: chartColors.track,
            borderRadius: 20,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${Math.min(firstWidth, 100)}%`,
              height: "100%",
              background: chartColors.first,
              borderRadius: 20,
              transition: "width 250ms ease",
            }}
          />
        </div>
      </div>

      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 5,
            color: chartColors.text,
            fontSize: 12,
          }}
        >
          <span>Second month</span>
          <strong>{formatMoney(secondValue)}</strong>
        </div>

        <div
          style={{
            height: 10,
            background: chartColors.track,
            borderRadius: 20,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${Math.min(secondWidth, 100)}%`,
              height: "100%",
              background: chartColors.second,
              borderRadius: 20,
              transition: "width 250ms ease",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function MonthlyComparison() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [firstMonth, setFirstMonth] = useState(
    monthOptions[1]?.value || monthOptions[0].value
  );
  const [secondMonth, setSecondMonth] = useState(monthOptions[0].value);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const userName = user?.name || "My Account";
  const initial = userName.charAt(0).toUpperCase();

  const formatMoney = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: comparison?.currency || "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));

  const fetchComparison = async () => {
    if (!firstMonth || !secondMonth) {
      setError("Please select both months.");
      return;
    }

    if (firstMonth === secondMonth) {
      setError("Please select two different months to compare.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get("/dashboard/monthly-comparison", {
        params: { firstMonth, secondMonth },
      });

      setComparison(response.data.data);
    } catch (err) {
      console.error("Monthly comparison fetch failed:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load the comparison. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComparison();
    // Fetch when the selected months change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstMonth, secondMonth]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const getChangeIcon = (amount) => {
    if (amount > 0) return TrendingUp;
    if (amount < 0) return TrendingDown;
    return Minus;
  };

  const getTone = (amount, metric) => {
    if (Number(amount) === 0) return "lux-comparison-neutral";

    const favorable =
      metric === "expenses" ? Number(amount) < 0 : Number(amount) > 0;

    return favorable
      ? "lux-comparison-positive"
      : "lux-comparison-negative";
  };

  const formatChange = (change) => {
    if (!change) return "No comparison available";

    const amount = Number(change.amount || 0);
    const percentage = change.percentage;

    const amountText =
      amount > 0
        ? `+${formatMoney(amount)}`
        : amount < 0
          ? `−${formatMoney(Math.abs(amount))}`
          : formatMoney(0);

    if (percentage === null || percentage === undefined) {
      return `${amountText} · No previous-month baseline`;
    }

    const percentageText =
      percentage > 0
        ? `+${Number(percentage).toFixed(1)}%`
        : `${Number(percentage).toFixed(1)}%`;

    return `${amountText} · ${percentageText}`;
  };

  const first = comparison?.firstMonth;
  const second = comparison?.secondMonth;

  const metrics = [
    {
      key: "income",
      label: "Income",
      firstValue: first?.income,
      secondValue: second?.income,
      change: comparison?.changes?.income,
    },
    {
      key: "expenses",
      label: "Expenses",
      firstValue: first?.expenses,
      secondValue: second?.expenses,
      change: comparison?.changes?.expenses,
    },
    {
      key: "netCashFlow",
      label: "Net cash flow",
      firstValue: first?.netCashFlow,
      secondValue: second?.netCashFlow,
      change: comparison?.changes?.netCashFlow,
    },
  ];

  const firstCategories = first?.categoryExpenses || [];
  const secondCategories = second?.categoryExpenses || [];

  const categoryNames = Array.from(
    new Set([
      ...firstCategories.map((item) => item.name),
      ...secondCategories.map((item) => item.name),
    ])
  );

  const firstCategoryMap = new Map(
    firstCategories.map((item) => [item.name, Number(item.amount || 0)])
  );

  const secondCategoryMap = new Map(
    secondCategories.map((item) => [item.name, Number(item.amount || 0)])
  );

  const metricMax = Math.max(
    0,
    ...metrics.flatMap((metric) => [
      Number(metric.firstValue || 0),
      Number(metric.secondValue || 0),
    ])
  );

  const categoryMax = Math.max(
    0,
    ...categoryNames.flatMap((name) => [
      firstCategoryMap.get(name) || 0,
      secondCategoryMap.get(name) || 0,
    ])
  );

  const chartPanelStyle = {
    border: `1px solid ${chartColors.border}`,
    borderRadius: 12,
    padding: 18,
    background: "rgba(255, 255, 255, 0.015)",
  };

  const chartTitleStyle = {
    margin: "0 0 14px",
    color: "#eee5d8",
    fontSize: 14,
    fontWeight: 600,
  };

  const legendItemStyle = {
    display: "flex",
    alignItems: "center",
    gap: 7,
    color: chartColors.text,
    fontSize: 12,
  };

  const legendDotStyle = (color) => ({
    width: 9,
    height: 9,
    borderRadius: "50%",
    background: color,
    display: "inline-block",
  });

  return (
    <div className="lux-app">
      <aside className="lux-sidebar">
        <div className="lux-brand">
          <div className="lux-brand-mark">
            <Wallet size={21} strokeWidth={1.8} />
          </div>
          <div>
            <h2>TrackMySpend</h2>
            <span>PRIVATE FINANCE</span>
          </div>
        </div>

        <div className="lux-nav-label">WORKSPACE</div>

        <nav className="lux-navigation" aria-label="Main navigation">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = item.path === "/monthly-comparison";

            return (
              <button
                type="button"
                key={item.label}
                className={`lux-nav-item ${active ? "lux-nav-active" : ""}`}
                onClick={() => navigate(item.path)}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
                {active && <span className="lux-nav-marker" />}
              </button>
            );
          })}
        </nav>

        <div className="lux-sidebar-bottom">
          <button
            type="button"
            className="lux-nav-item"
            onClick={() => navigate("/settings")}
          >
            <Settings size={18} strokeWidth={1.8} />
            <span>Settings</span>
          </button>

          <div className="lux-profile">
            <div className="lux-avatar">{initial}</div>
            <div className="lux-profile-info">
              <strong>{userName}</strong>
              <span>Personal workspace</span>
            </div>
            <button
              type="button"
              className="lux-icon-button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="lux-main">
        <header className="lux-topbar">
          <div className="lux-breadcrumb">
            Workspace <span>/</span> <strong>Monthly Comparison</strong>
          </div>
          <div className="lux-topbar-right">
            <span className="lux-live-dot" />
            <span className="lux-live-label">Your finances</span>
            <div className="lux-top-avatar" title={userName}>
              {initial}
            </div>
          </div>
        </header>

        <section className="lux-dashboard">
          <div className="lux-welcome-row">
            <div>
              <p className="lux-eyebrow">FINANCIAL ANALYSIS</p>
              <h1>Monthly comparison</h1>
              <p className="lux-subtitle">
                Compare income, expenses, cash flow, and category spending
                across any two months.
              </p>
            </div>

            <button
              type="button"
              className="lux-icon-button lux-refresh-button"
              onClick={fetchComparison}
              disabled={loading}
              title="Refresh comparison"
              aria-label="Refresh comparison"
            >
              <RefreshCw size={17} className={loading ? "lux-spin" : ""} />
            </button>
          </div>

          <section className="lux-panel">
            <div className="lux-panel-heading">
              <div>
                <p className="lux-eyebrow">SELECT PERIODS</p>
                <h3>Choose months to compare</h3>
              </div>
            </div>

            <div className="lux-comparison-periods">
              <label>
                <span className="lux-comparison-period-label">FIRST MONTH</span>
                <select
                  value={firstMonth}
                  onChange={(event) => setFirstMonth(event.target.value)}
                >
                  {monthOptions.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className="lux-comparison-period-label">SECOND MONTH</span>
                <select
                  value={secondMonth}
                  onChange={(event) => setSecondMonth(event.target.value)}
                >
                  {monthOptions.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {error && (
              <div className="lux-error" role="alert">
                <span>{error}</span>
                <button type="button" onClick={fetchComparison}>
                  Try again
                </button>
              </div>
            )}
          </section>

          {loading ? (
            <section className="lux-panel">
              <p className="lux-chart-state">Loading monthly comparison...</p>
            </section>
          ) : comparison ? (
            <>
              <section className="lux-panel lux-comparison-panel">
                <div className="lux-panel-heading">
                  <div>
                    <p className="lux-eyebrow">MONTH-OVER-MONTH</p>
                    <h3>
                      {first?.label} vs. {second?.label}
                    </h3>
                    <p className="lux-panel-subtitle">
                      Changes below are calculated from the first selected month
                      to the second.
                    </p>
                  </div>
                </div>

                <div className="lux-comparison-grid">
                  {metrics.map((metric) => {
                    const changeAmount = Number(metric.change?.amount || 0);
                    const ChangeIcon = getChangeIcon(changeAmount);

                    return (
                      <article
                        className="lux-comparison-card"
                        key={metric.key}
                      >
                        <div className="lux-comparison-card-heading">
                          <span>{metric.label}</span>
                          <span className="lux-comparison-change-icon">
                            <ChangeIcon size={16} />
                          </span>
                        </div>

                        <strong className="lux-comparison-current">
                          {formatMoney(metric.secondValue)}
                        </strong>

                        <div className="lux-comparison-previous">
                          <span>{first?.label}</span>
                          <strong>{formatMoney(metric.firstValue)}</strong>
                        </div>

                        <div
                          className={`lux-comparison-change ${getTone(
                            changeAmount,
                            metric.key
                          )}`}
                        >
                          {formatChange(metric.change)}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              <section className="lux-panel">
                <div className="lux-panel-heading">
                  <div>
                    <p className="lux-eyebrow">VISUAL COMPARISON</p>
                    <h3>Income, expenses & cash flow</h3>
                    <p className="lux-panel-subtitle">
                      Compare the recorded amounts for each selected month.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 18,
                    marginBottom: 18,
                  }}
                >
                  <div style={legendItemStyle}>
                    <span style={legendDotStyle(chartColors.first)} />
                    <span>{first?.label}</span>
                  </div>
                  <div style={legendItemStyle}>
                    <span style={legendDotStyle(chartColors.second)} />
                    <span>{second?.label}</span>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 14,
                  }}
                >
                  {metrics.map((metric) => (
                    <article style={chartPanelStyle} key={metric.key}>
                      <h4 style={chartTitleStyle}>{metric.label}</h4>
                      <BarPair
                        firstValue={metric.firstValue}
                        secondValue={metric.secondValue}
                        maxValue={metricMax}
                        formatMoney={formatMoney}
                      />
                    </article>
                  ))}
                </div>
              </section>

              <section className="lux-panel">
                <div className="lux-panel-heading">
                  <div>
                    <p className="lux-eyebrow">CATEGORY VISUALISATION</p>
                    <h3>Category-wise expense comparison</h3>
                    <p className="lux-panel-subtitle">
                      Compare spending in each category across the selected
                      months.
                    </p>
                  </div>
                </div>

                {categoryNames.length === 0 ? (
                  <p className="lux-chart-state">
                    No expenses recorded in either selected month.
                  </p>
                ) : (
                  <>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 18,
                        marginBottom: 18,
                      }}
                    >
                      <div style={legendItemStyle}>
                        <span style={legendDotStyle(chartColors.first)} />
                        <span>{first?.label}</span>
                      </div>
                      <div style={legendItemStyle}>
                        <span style={legendDotStyle(chartColors.second)} />
                        <span>{second?.label}</span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(240px, 1fr))",
                        gap: 14,
                      }}
                    >
                      {categoryNames.map((name) => {
                        const firstAmount = firstCategoryMap.get(name) || 0;
                        const secondAmount = secondCategoryMap.get(name) || 0;
                        const difference = secondAmount - firstAmount;

                        return (
                          <article style={chartPanelStyle} key={name}>
                            <h4 style={chartTitleStyle}>{name}</h4>

                            <BarPair
                              firstValue={firstAmount}
                              secondValue={secondAmount}
                              maxValue={categoryMax}
                              formatMoney={formatMoney}
                            />

                            <div
                              className={`lux-comparison-change ${getTone(
                                difference,
                                "expenses"
                              )}`}
                              style={{ marginTop: 14 }}
                            >
                              {difference > 0 ? "+" : difference < 0 ? "−" : ""}
                              {formatMoney(Math.abs(difference))}
                              {" · "}
                              {difference > 0
                                ? "Higher spending"
                                : difference < 0
                                  ? "Lower spending"
                                  : "No change"}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>

              <section className="lux-panel">
                <div className="lux-panel-heading">
                  <div>
                    <p className="lux-eyebrow">SPENDING BREAKDOWN</p>
                    <h3>Category-wise expenses</h3>
                    <p className="lux-panel-subtitle">
                      Exact amounts for each category in both months.
                    </p>
                  </div>
                </div>

                {categoryNames.length === 0 ? (
                  <p className="lux-chart-state">
                    No expenses recorded in either selected month.
                  </p>
                ) : (
                  <div className="lux-comparison-grid">
                    {categoryNames.map((name) => {
                      const firstAmount = firstCategoryMap.get(name) || 0;
                      const secondAmount = secondCategoryMap.get(name) || 0;
                      const difference = secondAmount - firstAmount;

                      return (
                        <article className="lux-comparison-card" key={name}>
                          <div className="lux-comparison-card-heading">
                            <span>{name}</span>
                          </div>

                          <div className="lux-comparison-previous">
                            <span>{first?.label}</span>
                            <strong>{formatMoney(firstAmount)}</strong>
                          </div>

                          <div className="lux-comparison-previous">
                            <span>{second?.label}</span>
                            <strong>{formatMoney(secondAmount)}</strong>
                          </div>

                          <div
                            className={`lux-comparison-change ${getTone(
                              difference,
                              "expenses"
                            )}`}
                          >
                            {difference > 0 ? "+" : difference < 0 ? "−" : ""}
                            {formatMoney(Math.abs(difference))}
                            {" · "}
                            {difference > 0
                              ? "Higher spending"
                              : difference < 0
                                ? "Lower spending"
                                : "No change"}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          ) : null}

          <p className="lux-footer-note">
            TRACKMYSPEND <span>·</span> Your financial data, at a glance
          </p>
        </section>
      </main>
    </div>
  );
}

export default MonthlyComparison;