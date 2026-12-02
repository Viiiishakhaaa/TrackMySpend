import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Wallet,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Target,
  TrendingUp,
  AlertTriangle,
  Save,
} from "lucide-react";

import api from "../services/api";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const initialForm = {
  categoryId: "",
  amount: "",
};

const colors = {
  page: "#111210",
  panel: "#191A17",
  panelAlt: "#151612",
  border: "#30312B",
  text: "#F3EFE6",
  muted: "#96958B",
  ivoryMuted: "#B8B3A8",
  gold: "#C5A46D",
  goldText: "#D8BC8B",
  goldBg: "#30291E",
  green: "#AFC49A",
  greenBg: "#20251D",
  red: "#D58F7C",
  redBg: "#2A211E",
};

const primaryButton = {
  background: colors.gold,
  color: "#171611",
  border: `1px solid ${colors.gold}`,
  padding: "11px 16px",
  borderRadius: "9px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  cursor: "pointer",
  fontWeight: 600,
};

const secondaryButton = {
  background: "#1B1C19",
  color: "#D9D4C9",
  border: "1px solid #393A33",
  padding: "10px 14px",
  borderRadius: "8px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  cursor: "pointer",
};

const panel = {
  background: colors.panel,
  border: `1px solid ${colors.border}`,
  borderRadius: "13px",
  padding: "22px",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 12px",
  border: "1px solid #393A33",
  borderRadius: "8px",
  outlineColor: colors.gold,
  background: "#141512",
  color: colors.text,
  colorScheme: "dark",
};

const labelStyle = {
  display: "block",
  fontWeight: 600,
  fontSize: "13px",
  marginBottom: "8px",
  color: colors.ivoryMuted,
};

const actionButton = {
  border: "1px solid #393A33",
  background: "#20211D",
  color: "#C8C2B6",
  borderRadius: "7px",
  padding: "7px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};

const emptyState = {
  textAlign: "center",
  padding: "42px 15px",
  color: colors.muted,
};

const overlay = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  background: "rgba(0, 0, 0, 0.72)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "15px",
};

const modalStyle = {
  width: "100%",
  maxWidth: "460px",
  maxHeight: "90vh",
  overflowY: "auto",
  background: colors.panel,
  color: colors.text,
  border: "1px solid #393A33",
  borderRadius: "14px",
  padding: "24px",
  boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
};

function Budgets() {
  const navigate = useNavigate();

  const [month, setMonth] = useState(getCurrentMonth());
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({
    totalBudget: 0,
    totalSpent: 0,
    remaining: 0,
  });

  const [monthlyBudget, setMonthlyBudget] = useState(null);
  const [monthlySpent, setMonthlySpent] = useState(0);
  const [monthlyRemaining, setMonthlyRemaining] = useState(null);
  const [monthlyPercentage, setMonthlyPercentage] = useState(null);
  const [monthlyExceeded, setMonthlyExceeded] = useState(false);
  const [monthlyAmount, setMonthlyAmount] = useState("");
  const [monthlySaving, setMonthlySaving] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  const fetchBudgets = async (selectedMonth = month) => {
    try {
      setLoading(true);
      setError("");

      const [categoryResponse, monthlyResponse] = await Promise.all([
        api.get("/budgets", { params: { month: selectedMonth } }),
        api.get("/budgets/monthly", { params: { month: selectedMonth } }),
      ]);

      const categoryData = categoryResponse.data?.data || {};
      const monthlyData = monthlyResponse.data?.data || {};

      setBudgets(
        Array.isArray(categoryData.budgets) ? categoryData.budgets : []
      );

      setSummary({
        totalBudget: Number(categoryData.summary?.totalBudget || 0),
        totalSpent: Number(categoryData.summary?.totalSpent || 0),
        remaining: Number(categoryData.summary?.remaining || 0),
      });

      const savedMonthlyBudget = monthlyData.budget;
      setMonthlyBudget(savedMonthlyBudget);
      setMonthlyAmount(
        savedMonthlyBudget?.amount != null
          ? String(savedMonthlyBudget.amount)
          : ""
      );
      setMonthlySpent(Number(monthlyData.spent || 0));
      setMonthlyRemaining(
        monthlyData.remaining == null ? null : Number(monthlyData.remaining)
      );
      setMonthlyPercentage(
        monthlyData.percentage == null
          ? null
          : Number(monthlyData.percentage)
      );
      setMonthlyExceeded(Boolean(monthlyData.exceeded));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load budgets. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get("/categories");
      const fetchedCategories = response.data?.data?.categories || [];

      setCategories(
        fetchedCategories.filter((category) => category.type === "EXPENSE")
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load expense categories."
      );
    }
  };

  useEffect(() => {
    fetchBudgets(month);
  }, [month]);

  useEffect(() => {
    fetchCategories();
  }, []);

  const alreadyBudgetedCategoryIds = useMemo(
    () => budgets.map((budget) => budget.categoryId),
    [budgets]
  );

  const availableCategories = categories.filter(
    (category) => !alreadyBudgetedCategoryIds.includes(category.id)
  );

  const monthLabel = new Date(`${month}-01T12:00:00`).toLocaleDateString(
    "en-IN",
    {
      month: "long",
      year: "numeric",
    }
  );

  const getProgressColor = (percentage) => {
    if (percentage >= 100) return colors.red;
    if (percentage >= 80) return colors.gold;
    return colors.green;
  };

  const handleSaveMonthlyBudget = async (event) => {
    event.preventDefault();

    const amount = Number(monthlyAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid monthly spending limit greater than zero.");
      return;
    }

    try {
      setMonthlySaving(true);
      setError("");
      setSuccess("");

      await api.put("/budgets/monthly", {
        month,
        amount,
      });

      setSuccess(`Overall monthly budget saved for ${monthLabel}.`);
      await fetchBudgets(month);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save the monthly budget. Please try again."
      );
    } finally {
      setMonthlySaving(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...initialForm,
      categoryId: availableCategories[0]?.id || "",
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEditModal = (budget) => {
    setEditingId(budget.id);
    setForm({
      categoryId: budget.categoryId,
      amount: String(budget.amount),
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid budget amount.");
      return;
    }

    if (!editingId && !form.categoryId) {
      setError("Please select an expense category.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId) {
        await api.patch(`/budgets/${editingId}`, { amount });
        setSuccess("Category budget updated successfully.");
      } else {
        await api.post("/budgets", {
          categoryId: form.categoryId,
          amount,
          month,
        });
        setSuccess("Category budget created successfully.");
      }

      closeModal();
      await fetchBudgets(month);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save budget. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (budget) => {
    const categoryName = budget.category?.name || "this category";

    const confirmed = window.confirm(
      `Delete the budget for "${categoryName}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(budget.id);
      setError("");
      setSuccess("");

      await api.delete(`/budgets/${budget.id}`);

      setSuccess("Category budget deleted successfully.");
      await fetchBudgets(month);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete budget.");
    } finally {
      setDeletingId(null);
    }
  };

  const monthlyProgress = Math.min(
    Math.max(Number(monthlyPercentage || 0), 0),
    100
  );
  const monthlyProgressColor = getProgressColor(
    Number(monthlyPercentage || 0)
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: colors.page,
        padding: "30px",
        color: colors.text,
      }}
    >
      <div style={{ maxWidth: "1150px", margin: "0 auto" }}>
        {/* HEADER */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "28px",
          }}
        >
          <div>
            <button
              onClick={() => navigate("/dashboard")}
              style={secondaryButton}
            >
              <ArrowLeft size={16} />
              Dashboard
            </button>

            <h1 style={{ margin: "20px 0 6px", fontSize: "28px" }}>
              Budgets
            </h1>

            <p style={{ color: colors.muted, margin: 0 }}>
              Set spending limits and keep track of your expenses.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            disabled={availableCategories.length === 0}
            style={{
              ...primaryButton,
              opacity: availableCategories.length === 0 ? 0.55 : 1,
            }}
          >
            <Plus size={18} />
            Create Category Budget
          </button>
        </div>

        {/* MONTH SELECTOR */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "14px",
            marginBottom: "22px",
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: "19px" }}>
              {monthLabel} Overview
            </h2>
            <p style={{ color: colors.muted, margin: "5px 0 0" }}>
              Your overall and category budgets for this month.
            </p>
          </div>

          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            style={{ ...inputStyle, width: "auto", minWidth: "170px" }}
          />
        </div>

        {/* NOTIFICATIONS */}
        {error && (
          <div
            style={{
              padding: "12px 14px",
              background: "#2A1C1A",
              border: "1px solid #59342D",
              color: "#E6A18E",
              borderRadius: "8px",
              marginBottom: "16px",
            }}
          >
            {error}
          </div>
        )}

        {success && (
          <div
            style={{
              padding: "12px 14px",
              background: colors.greenBg,
              border: "1px solid #3B4930",
              color: colors.green,
              borderRadius: "8px",
              marginBottom: "16px",
            }}
          >
            {success}
          </div>
        )}

        {/* OVERALL MONTHLY BUDGET */}
        <section style={{ ...panel, marginBottom: "22px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: "18px",
              marginBottom: "20px",
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: "18px" }}>
                Overall Monthly Spending Limit
              </h2>
              <p style={{ color: colors.muted, margin: "6px 0 0" }}>
                One limit for all expenses in {monthLabel}, across every
                category.
              </p>
            </div>

            <div
              style={{
                color: colors.goldText,
                background: colors.goldBg,
                border: "1px solid #51432D",
                borderRadius: "8px",
                padding: "8px 11px",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              {monthlyBudget ? "MONTHLY LIMIT SET" : "NO LIMIT SET"}
            </div>
          </div>

          <form
            onSubmit={handleSaveMonthlyBudget}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) auto",
              gap: "12px",
              alignItems: "end",
              marginBottom: "22px",
            }}
          >
            <div>
              <label style={labelStyle}>
                Overall spending limit (₹)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="Enter total monthly limit"
                value={monthlyAmount}
                onChange={(event) => setMonthlyAmount(event.target.value)}
                style={inputStyle}
              />
            </div>

            <button
              type="submit"
              disabled={monthlySaving || loading}
              style={{
                ...primaryButton,
                opacity: monthlySaving || loading ? 0.6 : 1,
                whiteSpace: "nowrap",
              }}
            >
              <Save size={16} />
              {monthlySaving
                ? "Saving..."
                : monthlyBudget
                  ? "Update Limit"
                  : "Set Limit"}
            </button>
          </form>

          {loading ? (
            <p style={{ color: colors.muted, margin: 0 }}>
              Loading monthly spending...
            </p>
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                  gap: "14px",
                  marginBottom: "18px",
                }}
              >
                <MonthlyMetric
                  label="Monthly Limit"
                  value={monthlyBudget ? currency(monthlyBudget.amount) : "Not set"}
                />
                <MonthlyMetric
                  label="Total Expenses"
                  value={currency(monthlySpent)}
                />
                <MonthlyMetric
                  label={monthlyBudget ? "Remaining" : "Limit Status"}
                  value={
                    monthlyBudget
                      ? currency(monthlyRemaining)
                      : "Set a limit"
                  }
                  valueColor={
                    monthlyExceeded ? colors.red : colors.green
                  }
                />
              </div>

              {monthlyBudget && (
                <>
                  <div
                    style={{
                      height: "9px",
                      background: "#30312B",
                      borderRadius: "20px",
                      overflow: "hidden",
                      marginBottom: "10px",
                    }}
                  >
                    <div
                      style={{
                        width: `${monthlyProgress}%`,
                        height: "100%",
                        background: monthlyProgressColor,
                        borderRadius: "20px",
                        transition: "width 0.3s ease",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: "6px",
                      fontSize: "13px",
                      lineHeight: 1.6,
                    }}
                  >
                    <span
                      style={{
                        color: monthlyProgressColor,
                        fontWeight: 600,
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      {Number(monthlyPercentage || 0).toFixed(1)}% used
                    </span>

                    <span
                      style={{
                        color: monthlyExceeded ? colors.red : colors.muted,
                        fontWeight: 600,
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      {monthlyExceeded ? (
                        <>
                          <AlertTriangle
                            size={14}
                            style={{
                              flexShrink: 0,
                              marginRight: "5px",
                            }}
                          />
                          Over limit by {currency(Math.abs(monthlyRemaining))}
                        </>
                      ) : (
                        `${currency(monthlyRemaining)} remaining`
                      )}
                    </span>
                  </div>
                </>
              )}
            </>
          )}
        </section>

        {/* CATEGORY SUMMARY CARDS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "15px",
            marginBottom: "22px",
          }}
        >
          <SummaryCard
            title="Category Budget Total"
            value={loading ? "Loading..." : currency(summary.totalBudget)}
            icon={<Wallet size={20} />}
            color={colors.gold}
          />

          <SummaryCard
            title="Spent in Budgeted Categories"
            value={loading ? "Loading..." : currency(summary.totalSpent)}
            icon={<TrendingUp size={20} />}
            color={colors.red}
          />

          <SummaryCard
            title="Category Budget Remaining"
            value={loading ? "Loading..." : currency(summary.remaining)}
            icon={<Target size={20} />}
            color={summary.remaining < 0 ? colors.red : colors.green}
          />
        </div>

        {/* CATEGORY BUDGET LIST */}
        <section style={panel}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
              marginBottom: "22px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "18px", margin: 0 }}>
                Category Budgets
              </h2>
              <p style={{ color: colors.muted, margin: "6px 0 0" }}>
                Track spending against individual expense-category limits.
              </p>
            </div>

            <button
              onClick={() => fetchBudgets(month)}
              disabled={loading}
              style={secondaryButton}
              title="Refresh budgets"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div style={emptyState}>
              <RefreshCw size={24} />
              <p>Loading budgets...</p>
            </div>
          ) : budgets.length === 0 ? (
            <div style={emptyState}>
              <Wallet size={36} color="#77776D" />
              <h3 style={{ color: colors.text, fontSize: "16px" }}>
                No category budgets for {monthLabel}
              </h3>
              <p>
                You can still use the overall monthly spending limit above.
                Create category budgets when you want more detailed tracking.
              </p>

              {categories.length === 0 ? (
                <button
                  onClick={() => navigate("/categories")}
                  style={primaryButton}
                >
                  Create Expense Category
                </button>
              ) : availableCategories.length > 0 ? (
                <button onClick={openCreateModal} style={primaryButton}>
                  <Plus size={17} />
                  Create Your First Category Budget
                </button>
              ) : (
                <p>All your expense categories already have a budget.</p>
              )}
            </div>
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {budgets.map((budget) => {
                const spent = Number(budget.spent || 0);
                const limit = Number(budget.amount || 0);
                const remaining = Number(budget.remaining ?? limit - spent);
                const percentage =
                  limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
                const reportedPercentage = Number(
                  budget.percentage ?? percentage
                );
                const progressColor = getProgressColor(reportedPercentage);
                const exceeded = budget.exceeded || spent > limit;

                return (
                  <div
                    key={budget.id}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: "11px",
                      padding: "18px",
                      background: "#171814",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "14px",
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            margin: "0 0 6px",
                            fontSize: "16px",
                            fontWeight: 600,
                          }}
                        >
                          {budget.category?.name || "Category"}
                        </h3>

                        <p
                          style={{
                            margin: 0,
                            color: colors.muted,
                            fontSize: "13px",
                          }}
                        >
                          {currency(spent)} spent of {currency(limit)}
                        </p>
                      </div>

                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          onClick={() => openEditModal(budget)}
                          title="Edit budget"
                          style={actionButton}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => handleDelete(budget)}
                          disabled={deletingId === budget.id}
                          title="Delete budget"
                          style={{
                            ...actionButton,
                            color: colors.red,
                            borderColor: "#50332D",
                            background: "#281F1C",
                            opacity: deletingId === budget.id ? 0.5 : 1,
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        height: "8px",
                        background: "#30312B",
                        borderRadius: "20px",
                        overflow: "hidden",
                        margin: "16px 0 12px",
                      }}
                    >
                      <div
                        style={{
                          width: `${percentage}%`,
                          height: "100%",
                          background: progressColor,
                          borderRadius: "20px",
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: "6px",
                        fontSize: "13px",
                        lineHeight: 1.6,
                      }}
                    >
                      <span
                        style={{
                          color: progressColor,
                          fontWeight: 600,
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        {reportedPercentage.toFixed(1)}% used
                      </span>

                      <span
                        style={{
                          color: exceeded ? colors.red : colors.muted,
                          fontWeight: 600,
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        {exceeded ? (
                          <>
                            <AlertTriangle
                              size={14}
                              style={{
                                flexShrink: 0,
                                marginRight: "5px",
                              }}
                            />
                            Over budget by {currency(Math.abs(remaining))}
                          </>
                        ) : (
                          `${currency(remaining)} remaining`
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* CREATE / EDIT CATEGORY BUDGET MODAL */}
      {modalOpen && (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeModal();
            }
          }}
          style={overlay}
        >
          <form onSubmit={handleSubmit} style={modalStyle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "20px" }}>
                  {editingId ? "Edit Category Budget" : "Create Category Budget"}
                </h2>
                <p
                  style={{
                    color: colors.muted,
                    fontSize: "13px",
                    marginBottom: 0,
                  }}
                >
                  {editingId
                    ? "Change the spending limit for this category."
                    : `Set a category spending limit for ${monthLabel}.`}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={actionButton}
              >
                <X size={19} />
              </button>
            </div>

            {error && (
              <div
                style={{
                  padding: "11px",
                  background: "#2A1C1A",
                  border: "1px solid #59342D",
                  color: "#E6A18E",
                  borderRadius: "8px",
                  marginBottom: "14px",
                  fontSize: "13px",
                }}
              >
                {error}
              </div>
            )}

            {!editingId && (
              <>
                <label style={labelStyle}>Expense Category</label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      categoryId: event.target.value,
                    })
                  }
                  style={inputStyle}
                >
                  <option value="">Select a category</option>
                  {availableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </>
            )}

            {editingId && (
              <div
                style={{
                  padding: "12px",
                  background: colors.panelAlt,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "8px",
                  marginBottom: "17px",
                  fontWeight: 600,
                }}
              >
                {budgets.find((item) => item.id === editingId)?.category
                  ?.name || "Selected category"}
              </div>
            )}

            <label style={{ ...labelStyle, marginTop: "20px" }}>
              Category Budget Amount (₹)
            </label>

            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              placeholder="Enter budget amount"
              value={form.amount}
              onChange={(event) =>
                setForm({ ...form, amount: event.target.value })
              }
              style={inputStyle}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "24px",
              }}
            >
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                style={{
                  ...primaryButton,
                  opacity: saving ? 0.6 : 1,
                }}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Budget"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function MonthlyMetric({ label, value, valueColor = colors.text }) {
  return (
    <div
      style={{
        background: colors.panelAlt,
        border: `1px solid ${colors.border}`,
        borderRadius: "10px",
        padding: "15px",
      }}
    >
      <p
        style={{
          color: colors.muted,
          margin: "0 0 7px",
          fontSize: "12px",
        }}
      >
        {label}
      </p>
      <h3
        style={{
          color: valueColor,
          margin: 0,
          fontSize: "18px",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </h3>
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  return (
    <div
      style={{
        background: colors.panel,
        border: `1px solid ${colors.border}`,
        borderRadius: "12px",
        padding: "20px",
        display: "flex",
        alignItems: "center",
        gap: "15px",
      }}
    >
      <div
        style={{
          width: "43px",
          height: "43px",
          borderRadius: "10px",
          background:
            color === colors.gold
              ? colors.goldBg
              : color === colors.red
                ? colors.redBg
                : colors.greenBg,
          color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </div>

      <div style={{ minWidth: 0 }}>
        <p
          style={{
            color: colors.muted,
            margin: "0 0 5px",
            fontSize: "13px",
          }}
        >
          {title}
        </p>
        <h2
          style={{
            margin: 0,
            fontSize: "21px",
            fontWeight: 600,
            color: colors.text,
            overflowWrap: "anywhere",
          }}
        >
          {value}
        </h2>
      </div>
    </div>
  );
}

export default Budgets;