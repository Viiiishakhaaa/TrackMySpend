import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Target,
  Settings,
  Plus,
  LogOut,
  RefreshCw,
  CalendarDays,
  ChevronRight,
  Utensils,
  Car,
  ShoppingBag,
  ArrowUpRight,
  ArrowDownLeft,
  CircleDollarSign,
  Repeat2,
  Bell,
  CheckCheck,
  X,
  Brain,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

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
  {
    label: "Athena Analysis",
    icon: Brain,
    path: "/athena-analysis",
  },
];

const CATEGORY_COLORS = [
  "#c6a66b",
  "#b97b72",
  "#8c9b91",
  "#8a9bb0",
  "#b4a0c8",
  "#c58f64",
  "#7fa7a1",
  "#a7a18b",
];

function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();

  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";

  return "Welcome back";
}

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  const [currentTime, setCurrentTime] = useState(() => new Date());

  const userName = user?.name || "My Account";
  const firstName = userName.split(" ")[0];
  const initial = userName.charAt(0).toUpperCase();

  const greeting = getTimeGreeting(currentTime);

  const today = currentTime.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const monthName = currentTime.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const formatMoney = (amount) => {
    const currency = dashboardData?.currency || "INR";

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));
  };

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/dashboard");
      setDashboardData(response.data.data);
    } catch (err) {
      console.error("Dashboard fetch failed:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load your financial data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async (showLoader = false) => {
    try {
      if (showLoader) setNotificationsLoading(true);
      setNotificationError("");

      const response = await api.get("/notifications");
      const data = response.data?.data || {};

      setNotifications(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch (err) {
      console.error("Notifications fetch failed:", err);
      setNotificationError(
        err.response?.data?.message || "Unable to load notifications."
      );
    } finally {
      if (showLoader) setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    fetchNotifications();

    const notificationInterval = setInterval(() => {
      fetchNotifications();
    }, 30000);

    const clockInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => {
      clearInterval(notificationInterval);
      clearInterval(clockInterval);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const handleMarkNotificationRead = async (notification) => {
    if (notification.isRead) return;

    try {
      await api.patch(`/notifications/${notification.id}/read`, {
        isRead: true,
      });

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item
        )
      );

      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (err) {
      console.error("Mark notification as read failed:", err);
      setNotificationError(
        err.response?.data?.message || "Unable to mark notification as read."
      );
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;

    try {
      await api.patch("/notifications/read-all");

      setNotifications((current) =>
        current.map((notification) => ({ ...notification, isRead: true }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error("Mark all notifications as read failed:", err);
      setNotificationError(
        err.response?.data?.message ||
          "Unable to mark all notifications as read."
      );
    }
  };

  const overview = dashboardData?.overview || {};

  const balance = Number(overview.balance || 0);
  const income = Number(overview.totalIncome || 0);
  const expenses = Number(overview.totalExpenses || 0);
  const monthlyCashFlow = Number(overview.savings || 0);
  const totalGoalSavings = Number(overview.totalGoalSavings || 0);

  const thisMonthIncome = Number(overview.thisMonthIncome || 0);
  const thisMonthExpenses = Number(overview.thisMonthExpenses || 0);

  const cashFlow = dashboardData?.cashFlow || [];
  const categoryExpenses = dashboardData?.categoryExpenses || [];
  const recentTransactions = dashboardData?.recentTransactions || [];

  const isActive = (path) => location.pathname === path;

  const getTransactionIcon = (categoryName, type) => {
    if (type === "INCOME") return Wallet;

    const category = (categoryName || "").toLowerCase();

    if (
      category.includes("food") ||
      category.includes("grocery") ||
      category.includes("dining")
    ) {
      return Utensils;
    }

    if (category.includes("transport") || category.includes("travel")) {
      return Car;
    }

    if (category.includes("shopping") || category.includes("retail")) {
      return ShoppingBag;
    }

    return CircleDollarSign;
  };

  const formatTransactionDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatNotificationDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const totalCategoryExpenses = categoryExpenses.reduce(
    (total, category) => total + Number(category.amount || 0),
    0
  );

  const incomeUsage =
    thisMonthIncome > 0 ? (thisMonthExpenses / thisMonthIncome) * 100 : 0;

  const netIsPositive = monthlyCashFlow >= 0;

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

            return (
              <button
                type="button"
                key={item.label}
                className={`lux-nav-item ${
                  isActive(item.path) ? "lux-nav-active" : ""
                }`}
                onClick={() => navigate(item.path)}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
                {isActive(item.path) && <span className="lux-nav-marker" />}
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
            Workspace <span>/</span> <strong>Dashboard</strong>
          </div>

          <div className="lux-topbar-right">
            <span className="lux-live-dot" />
            <span className="lux-live-label">Your finances</span>

            <div className="lux-notification-wrap" style={{ position: "relative" }}>
              <button
                type="button"
                className="lux-icon-button lux-notification-button"
                onClick={() => {
                  const nextOpen = !notificationsOpen;
                  setNotificationsOpen(nextOpen);
                  if (nextOpen) fetchNotifications(true);
                }}
                title="Notifications"
                aria-label={`Notifications${
                  unreadCount ? `, ${unreadCount} unread` : ""
                }`}
                aria-expanded={notificationsOpen}
                style={{ position: "relative" }}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "-4px",
                      right: "-4px",
                      minWidth: "17px",
                      height: "17px",
                      padding: "0 4px",
                      borderRadius: "999px",
                      background: "#b97b72",
                      color: "#fff",
                      fontSize: "10px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "2px solid #171a18",
                    }}
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  className="lux-notification-dropdown"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 12px)",
                    right: 0,
                    width: "min(380px, calc(100vw - 32px))",
                    maxHeight: "min(520px, 75vh)",
                    overflowY: "auto",
                    zIndex: 1000,
                    background: "#202321",
                    border: "1px solid #444941",
                    borderRadius: "12px",
                    boxShadow: "0 18px 50px rgba(0,0,0,0.4)",
                    color: "#f2eee5",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      padding: "16px",
                      borderBottom: "1px solid #303431",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: "14px" }}>Notifications</strong>
                      <p
                        style={{
                          margin: "4px 0 0",
                          color: "#8d938d",
                          fontSize: "12px",
                        }}
                      >
                        {unreadCount
                          ? `${unreadCount} unread`
                          : "You're all caught up"}
                      </p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          title="Mark all as read"
                          aria-label="Mark all notifications as read"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            border: 0,
                            background: "transparent",
                            color: "#c6a66b",
                            fontSize: "11px",
                            cursor: "pointer",
                            padding: "5px",
                          }}
                        >
                          <CheckCheck size={14} />
                          Mark all read
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        title="Close notifications"
                        aria-label="Close notifications"
                        style={{
                          display: "inline-flex",
                          border: 0,
                          background: "transparent",
                          color: "#8d938d",
                          cursor: "pointer",
                          padding: "5px",
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {notificationError && (
                    <p
                      role="alert"
                      style={{
                        margin: "12px 16px",
                        color: "#d89b91",
                        fontSize: "12px",
                      }}
                    >
                      {notificationError}
                    </p>
                  )}

                  {notificationsLoading ? (
                    <p
                      style={{
                        padding: "22px 16px",
                        margin: 0,
                        color: "#8d938d",
                        fontSize: "13px",
                        textAlign: "center",
                      }}
                    >
                      Loading notifications…
                    </p>
                  ) : notifications.length === 0 ? (
                    <p
                      style={{
                        padding: "24px 16px",
                        margin: 0,
                        color: "#8d938d",
                        fontSize: "13px",
                        textAlign: "center",
                      }}
                    >
                      No notifications yet.
                    </p>
                  ) : (
                    <div>
                      {notifications.map((notification) => (
                        <div
                          key={notification.id}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "10px",
                            padding: "14px 16px",
                            borderBottom: "1px solid #303431",
                            background: notification.isRead
                              ? "transparent"
                              : "rgba(198,166,107,0.07)",
                          }}
                        >
                          <span
                            style={{
                              width: "7px",
                              height: "7px",
                              minWidth: "7px",
                              borderRadius: "50%",
                              marginTop: "6px",
                              background: notification.isRead
                                ? "transparent"
                                : "#c6a66b",
                              border: notification.isRead
                                ? "1px solid #555b53"
                                : "none",
                            }}
                          />

                          <div style={{ minWidth: 0, flex: 1 }}>
                            <strong
                              style={{
                                display: "block",
                                fontSize: "13px",
                                lineHeight: 1.4,
                                color: "#f2eee5",
                              }}
                            >
                              {notification.title}
                            </strong>

                            <p
                              style={{
                                margin: "5px 0 7px",
                                color: "#b5b8b0",
                                fontSize: "12px",
                                lineHeight: 1.5,
                                overflowWrap: "anywhere",
                              }}
                            >
                              {notification.message}
                            </p>

                            <span
                              style={{
                                color: "#858b83",
                                fontSize: "10px",
                              }}
                            >
                              {formatNotificationDate(notification.createdAt)}
                            </span>
                          </div>

                          {!notification.isRead && (
                            <button
                              type="button"
                              onClick={() =>
                                handleMarkNotificationRead(notification)
                              }
                              title="Mark as read"
                              aria-label={`Mark "${notification.title}" as read`}
                              style={{
                                flexShrink: 0,
                                border: "1px solid #444941",
                                borderRadius: "6px",
                                background: "transparent",
                                color: "#c6a66b",
                                fontSize: "10px",
                                cursor: "pointer",
                                padding: "5px 7px",
                              }}
                            >
                              Read
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lux-top-avatar" title={userName}>
              {initial}
            </div>
          </div>
        </header>

        <section className="lux-dashboard">
          <div className="lux-welcome-row">
            <div>
              <p className="lux-eyebrow">{today}</p>
              <h1>
                {greeting}, {firstName}
              </h1>
              <p className="lux-subtitle">
                Your financial picture, thoughtfully organized.
              </p>
            </div>

            <div className="lux-dashboard-actions">
              <button
                type="button"
                className="lux-icon-button lux-refresh-button"
                onClick={fetchDashboard}
                disabled={loading}
                title="Refresh dashboard"
                aria-label="Refresh dashboard"
              >
                <RefreshCw size={17} className={loading ? "lux-spin" : ""} />
              </button>

              <button
                type="button"
                className="lux-primary-button"
                onClick={() => navigate("/transactions")}
              >
                <Plus size={17} />
                Add transaction
              </button>
            </div>
          </div>

          {error && (
            <div className="lux-error" role="alert">
              <span>{error}</span>
              <button type="button" onClick={fetchDashboard}>
                Try again
              </button>
            </div>
          )}

          <section className="lux-hero lux-command-hero">
            <div className="lux-hero-main">
              <div className="lux-hero-label">
                <span className="lux-gold-dot" />
                CURRENT BALANCE
              </div>

              <h2>{loading ? "Loading..." : formatMoney(balance)}</h2>

              <p>Recorded income minus recorded expenses</p>

              <button
                type="button"
                className="lux-hero-link"
                onClick={() => navigate("/transactions")}
              >
                Explore your money history <ArrowUpRight size={16} />
              </button>
            </div>

            <div className="lux-hero-divider" />

            <div className="lux-hero-stats">
              <div className="lux-hero-stat">
                <span>Total income</span>
                <strong>{loading ? "—" : formatMoney(income)}</strong>
                <i className="lux-stat-rule lux-rule-income" />
              </div>

              <div className="lux-hero-stat">
                <span>Total expenses</span>
                <strong>{loading ? "—" : formatMoney(expenses)}</strong>
                <i className="lux-stat-rule lux-rule-expense" />
              </div>

              <div className="lux-hero-stat">
                <span>Saved in goals</span>
                <strong>{loading ? "—" : formatMoney(totalGoalSavings)}</strong>
                <i className="lux-stat-rule lux-rule-goals" />
              </div>
            </div>

            <div className="lux-hero-watermark">
              <CircleDollarSign size={150} strokeWidth={0.6} />
            </div>
          </section>

          <div className="lux-section-heading">
            <div>
              <p className="lux-eyebrow">YOUR FINANCIAL PULSE</p>
              <h3>{monthName}</h3>
            </div>
            <div className="lux-period-chip">
              <CalendarDays size={15} />
              Month to date
            </div>
          </div>

          <section className="lux-monthly-grid lux-pulse-grid">
            <article className="lux-monthly-card">
              <div className="lux-monthly-card-top">
                <span className="lux-metric-icon lux-icon-income">
                  <ArrowDownLeft size={18} />
                </span>
                <span className="lux-metric-caption">MONEY IN</span>
              </div>
              <strong>{loading ? "Loading..." : formatMoney(thisMonthIncome)}</strong>
              <span className="lux-metric-foot">Income received this month</span>
            </article>

            <article className="lux-monthly-card">
              <div className="lux-monthly-card-top">
                <span className="lux-metric-icon lux-icon-expense">
                  <ArrowUpRight size={18} />
                </span>
                <span className="lux-metric-caption">MONEY OUT</span>
              </div>
              <strong>{loading ? "Loading..." : formatMoney(thisMonthExpenses)}</strong>
              <span className="lux-metric-foot">Expenses recorded this month</span>
            </article>

            <article className="lux-monthly-card lux-monthly-card-featured">
              <div className="lux-monthly-card-top">
                <span className="lux-metric-icon lux-icon-cashflow">
                  {netIsPositive ? (
                    <TrendingUp size={18} />
                  ) : (
                    <TrendingDown size={18} />
                  )}
                </span>
                <span className="lux-metric-caption">NET MOVEMENT</span>
              </div>
              <strong
                className={netIsPositive ? "lux-positive" : "lux-negative"}
              >
                {loading ? "Loading..." : formatMoney(monthlyCashFlow)}
              </strong>
              <span className="lux-metric-foot">Income minus expenses</span>
            </article>
          </section>

          <section className="lux-panel lux-comparison-panel">
            <div className="lux-panel-heading">
              <div>
                <p className="lux-eyebrow">MONTH-TO-MONTH</p>
                <h3>Monthly comparison</h3>
                <p className="lux-panel-subtitle">
                  Compare income, expenses, and category-wise spending across
                  months.
                </p>
              </div>

              <button
                type="button"
                className="lux-primary-button"
                onClick={() => navigate("/monthly-comparison")}
              >
                Open comparison <ChevronRight size={16} />
              </button>
            </div>
          </section>

          <section className="lux-panel lux-athena-card">
            <div className="lux-panel-heading">
              <div>
                <p className="lux-eyebrow">ATHENA ANALYSIS</p>
                <h3>Explore your spending patterns</h3>
                <p className="lux-panel-subtitle">
                  Review category breakdowns and observations based on your
                  recorded transactions.
                </p>
              </div>

              <button
                type="button"
                className="lux-primary-button"
                onClick={() => navigate("/athena-analysis")}
              >
                View analysis <ChevronRight size={16} />
              </button>
            </div>
          </section>

          <div className="lux-content-grid">
            <section className="lux-panel lux-chart-panel">
              <div className="lux-panel-heading">
                <div>
                  <p className="lux-eyebrow">FINANCIAL TRENDS</p>
                  <h3>Cash-flow timeline</h3>
                  <p className="lux-panel-subtitle">
                    Income and expenses across the last six months
                  </p>
                </div>
                <div className="lux-chart-legend">
                  <span>
                    <i className="lux-legend-income" /> Income
                  </span>
                  <span>
                    <i className="lux-legend-expense" /> Expenses
                  </span>
                </div>
              </div>

              <div className="lux-chart-container">
                {loading ? (
                  <p className="lux-chart-state">Loading cash flow...</p>
                ) : cashFlow.length === 0 ? (
                  <p className="lux-chart-state">
                    No cash-flow data available yet.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={cashFlow}
                      margin={{ top: 12, right: 8, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="luxIncomeGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#c6a66b"
                            stopOpacity={0.22}
                          />
                          <stop
                            offset="100%"
                            stopColor="#c6a66b"
                            stopOpacity={0}
                          />
                        </linearGradient>
                        <linearGradient
                          id="luxExpenseGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#b97b72"
                            stopOpacity={0.18}
                          />
                          <stop
                            offset="100%"
                            stopColor="#b97b72"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 5"
                        vertical={false}
                        stroke="#303431"
                      />

                      <XAxis
                        dataKey="month"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#8d938d", fontSize: 11 }}
                        tickMargin={12}
                      />

                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#8d938d", fontSize: 10 }}
                        tickFormatter={(value) => `₹${value / 1000}k`}
                        width={48}
                      />

                      <Tooltip
                        formatter={(value) => formatMoney(value)}
                        contentStyle={{
                          background: "#202321",
                          border: "1px solid #444941",
                          borderRadius: 8,
                          color: "#f2eee5",
                          fontSize: 12,
                        }}
                        labelStyle={{ color: "#c6a66b" }}
                      />

                      <Area
                        type="monotone"
                        dataKey="income"
                        name="Income"
                        stroke="#c6a66b"
                        strokeWidth={2.2}
                        fill="url(#luxIncomeGradient)"
                        activeDot={{
                          r: 4,
                          fill: "#c6a66b",
                          strokeWidth: 0,
                        }}
                      />

                      <Area
                        type="monotone"
                        dataKey="expenses"
                        name="Expenses"
                        stroke="#b97b72"
                        strokeWidth={2.2}
                        fill="url(#luxExpenseGradient)"
                        activeDot={{
                          r: 4,
                          fill: "#b97b72",
                          strokeWidth: 0,
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>

            <section className="lux-panel lux-summary-panel">
              <div className="lux-panel-heading">
                <div>
                  <p className="lux-eyebrow">MONTHLY HEALTH</p>
                  <h3>Income usage</h3>
                  <p className="lux-panel-subtitle">
                    How much of this month’s income has been spent
                  </p>
                </div>
              </div>

              <div className="lux-summary-total">
                <span>Net cash flow</span>
                <strong
                  className={netIsPositive ? "lux-positive" : "lux-negative"}
                >
                  {loading ? "Loading..." : formatMoney(monthlyCashFlow)}
                </strong>
              </div>

              <p className="lux-summary-description">
                {loading
                  ? "Calculating your monthly position…"
                  : thisMonthIncome <= 0 && thisMonthExpenses <= 0
                  ? "No income or expenses have been recorded this month."
                  : netIsPositive
                  ? "You have more recorded income than expenses this month."
                  : "Your recorded expenses are higher than your income this month."}
              </p>

              <div className="lux-usage-row">
                <span>Income spent</span>
                <strong>
                  {loading || thisMonthIncome <= 0
                    ? "—"
                    : `${incomeUsage.toFixed(1)}%`}
                </strong>
              </div>

              <div className="lux-usage-track">
                <div
                  className="lux-usage-fill"
                  style={{
                    width:
                      loading || thisMonthIncome <= 0
                        ? "0%"
                        : `${Math.min(incomeUsage, 100)}%`,
                  }}
                />
              </div>

              <button
                type="button"
                className="lux-text-link"
                onClick={() => navigate("/transactions")}
              >
                Review transactions <ChevronRight size={15} />
              </button>
            </section>
          </div>

          <section className="lux-panel lux-chart-panel">
            <div className="lux-panel-heading">
              <div>
                <p className="lux-eyebrow">SPENDING MIX</p>
                <h3>Where your money went</h3>
                <p className="lux-panel-subtitle">
                  Category-wise distribution of this month’s expenses
                </p>
              </div>
              <div className="lux-period-chip">
                {loading ? "—" : formatMoney(totalCategoryExpenses)}
              </div>
            </div>

            {loading ? (
              <div className="lux-chart-container">
                <p className="lux-chart-state">Loading category expenses...</p>
              </div>
            ) : categoryExpenses.length === 0 ? (
              <div className="lux-chart-container">
                <p className="lux-chart-state">
                  No categorized expenses recorded this month yet.
                </p>
              </div>
            ) : (
              <div
                className="lux-category-chart-layout"
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(220px, 1fr) minmax(220px, 1fr)",
                  alignItems: "center",
                  gap: "24px",
                  minHeight: "280px",
                }}
              >
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryExpenses}
                        dataKey="amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        innerRadius={58}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {categoryExpenses.map((category, index) => (
                          <Cell
                            key={`${category.name}-${index}`}
                            fill={
                              CATEGORY_COLORS[index % CATEGORY_COLORS.length]
                            }
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        formatter={(value, name) => [formatMoney(value), name]}
                        contentStyle={{
                          background: "#202321",
                          border: "1px solid #444941",
                          borderRadius: 8,
                          color: "#f2eee5",
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="lux-category-legend">
                  {categoryExpenses.map((category, index) => {
                    const percentage =
                      totalCategoryExpenses > 0
                        ? (Number(category.amount || 0) /
                            totalCategoryExpenses) *
                          100
                        : 0;

                    return (
                      <div
                        key={`${category.name}-${index}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "14px",
                          padding: "12px 0",
                          borderBottom: "1px solid #303431",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            minWidth: 0,
                          }}
                        >
                          <span
                            style={{
                              display: "inline-block",
                              width: 9,
                              height: 9,
                              minWidth: 9,
                              borderRadius: "50%",
                              background:
                                CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                            }}
                          />
                          <span
                            style={{
                              color: "#d9d5cb",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {category.name}
                          </span>
                        </div>

                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          <strong
                            style={{
                              display: "block",
                              color: "#f2eee5",
                              fontSize: 13,
                            }}
                          >
                            {formatMoney(category.amount)}
                          </strong>
                          <span style={{ color: "#8d938d", fontSize: 11 }}>
                            {percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <section className="lux-panel lux-transactions-panel">
            <div className="lux-panel-heading lux-transactions-heading">
              <div>
                <p className="lux-eyebrow">LATEST ACTIVITY</p>
                <h3>Recent transactions</h3>
                <p className="lux-panel-subtitle">
                  The latest movements in your financial timeline
                </p>
              </div>

              <button
                type="button"
                className="lux-text-link"
                onClick={() => navigate("/transactions")}
              >
                View all <ChevronRight size={15} />
              </button>
            </div>

            <div className="lux-transaction-list">
              {loading ? (
                <p className="lux-transaction-state">Loading transactions...</p>
              ) : recentTransactions.length === 0 ? (
                <div className="lux-transaction-state">
                  <p>No transactions yet.</p>
                  <button
                    type="button"
                    className="lux-primary-button"
                    onClick={() => navigate("/transactions")}
                  >
                    <Plus size={15} />
                    Add your first transaction
                  </button>
                </div>
              ) : (
                recentTransactions.map((transaction) => {
                  const isIncome = transaction.type === "INCOME";
                  const categoryName =
                    transaction.category?.name ||
                    (isIncome ? "Income" : "Uncategorized");

                  const TransactionIcon = getTransactionIcon(
                    categoryName,
                    transaction.type
                  );

                  return (
                    <div className="lux-transaction-row" key={transaction.id}>
                      <div
                        className={`lux-transaction-icon ${
                          isIncome
                            ? "lux-transaction-income"
                            : "lux-transaction-expense"
                        }`}
                      >
                        <TransactionIcon size={17} strokeWidth={1.8} />
                      </div>

                      <div className="lux-transaction-details">
                        <strong>
                          {transaction.description || categoryName}
                        </strong>
                        <span>{categoryName}</span>
                      </div>

                      <span className="lux-transaction-date">
                        {formatTransactionDate(transaction.transactionDate)}
                      </span>

                      <strong
                        className={`lux-transaction-amount ${
                          isIncome ? "lux-positive" : ""
                        }`}
                      >
                        {isIncome ? "+" : "−"}
                        {formatMoney(transaction.amount)}
                      </strong>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <p className="lux-footer-note">
            TRACKMYSPEND <span>·</span> Your financial data, at a glance
          </p>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;