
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

      const response = await api.get("/budgets", {
        params: { month: selectedMonth },
      });

      const data = response.data?.data || {};

      setBudgets(
        Array.isArray(data.budgets) ? data.budgets : []
      );

      setSummary({
        totalBudget: Number(data.summary?.totalBudget || 0),
        totalSpent: Number(data.summary?.totalSpent || 0),
        remaining: Number(data.summary?.remaining || 0),
      });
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
      const fetchedCategories =
        response.data?.data?.categories || [];

      setCategories(
        fetchedCategories.filter(
          (category) => category.type === "EXPENSE"
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load expense categories."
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
    (category) =>
      !alreadyBudgetedCategoryIds.includes(category.id)
  );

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
        await api.patch(`/budgets/${editingId}`, {
          amount,
        });

        setSuccess("Budget updated successfully.");
      } else {
        await api.post("/budgets", {
          categoryId: form.categoryId,
          amount,
          month,
        });

        setSuccess("Budget created successfully.");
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
    const categoryName =
      budget.category?.name || "this category";

    const confirmed = window.confirm(
      `Delete the budget for "${categoryName}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(budget.id);
      setError("");
      setSuccess("");

      await api.delete(`/budgets/${budget.id}`);

      setSuccess("Budget deleted successfully.");
      await fetchBudgets(month);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete budget."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const monthLabel = new Date(
    `${month}-01T12:00:00`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const getProgressColor = (percentage) => {
    if (percentage >= 100) return "#e05252";
    if (percentage >= 80) return "#f59e0b";
    return "#22b58a";
  };

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#f7f7fb",
      padding: "30px",
      color: "#26243a",
    },
    container: {
      maxWidth: "1150px",
      margin: "0 auto",
    },
    primaryButton: {
      background: "#8065df",
      color: "#fff",
      border: "none",
      padding: "12px 17px",
      borderRadius: "9px",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      cursor: "pointer",
      fontWeight: 600,
    },
    secondaryButton: {
      background: "#fff",
      color: "#55536a",
      border: "1px solid #e8e7ef",
      padding: "10px 14px",
      borderRadius: "8px",
      display: "inline-flex",
      alignItems: "center",
      gap: "8px",
      cursor: "pointer",
    },
    panel: {
      background: "#fff",
      border: "1px solid #eeedf3",
      borderRadius: "14px",
      padding: "24px",
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      padding: "12px",
      border: "1px solid #e5e4ed",
      borderRadius: "8px",
      outlineColor: "#8065df",
      background: "#fff",
      color: "#26243a",
    },
    label: {
      display: "block",
      fontWeight: 600,
      fontSize: "13px",
      marginBottom: "8px",
      color: "#666579",
    },
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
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
              style={styles.secondaryButton}
            >
              <ArrowLeft size={16} />
              Dashboard
            </button>

            <h1 style={{ margin: "20px 0 6px", fontSize: "30px" }}>
              Budgets
            </h1>

            <p style={{ color: "#9292a3", margin: 0 }}>
              Set spending limits and keep track of your expenses.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            disabled={
              availableCategories.length === 0 &&
              categories.length > 0
            }
            style={{
              ...styles.primaryButton,
              opacity:
                availableCategories.length === 0 &&
                categories.length > 0
                  ? 0.55
                  : 1,
            }}
          >
            <Plus size={18} />
            Create Budget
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
            <p style={{ color: "#9292a3", margin: "5px 0 0" }}>
              Your budgets and spending for the selected month.
            </p>
          </div>

          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            style={{
              ...styles.input,
              width: "auto",
              minWidth: "170px",
            }}
          />
        </div>

        {/* NOTIFICATIONS */}
        {error && (
          <div
            style={{
              padding: "13px",
              background: "#fff0f0",
              color: "#c0392b",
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
              padding: "13px",
              background: "#e9f8f0",
              color: "#16804a",
              borderRadius: "8px",
              marginBottom: "16px",
            }}
          >
            {success}
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "17px",
            marginBottom: "24px",
          }}
        >
          <SummaryCard
            title="Total Budget"
            value={loading ? "Loading..." : currency(summary.totalBudget)}
            icon={<Wallet size={21} />}
            color="#8065df"
          />

          <SummaryCard
            title="Total Spent"
            value={loading ? "Loading..." : currency(summary.totalSpent)}
            icon={<TrendingUp size={21} />}
            color="#f59e0b"
          />

          <SummaryCard
            title="Remaining"
            value={loading ? "Loading..." : currency(summary.remaining)}
            icon={<Target size={21} />}
            color={summary.remaining < 0 ? "#e05252" : "#22b58a"}
          />
        </div>

        {/* BUDGET LIST */}
        <section style={styles.panel}>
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
              <h2 style={{ fontSize: "19px", margin: 0 }}>
                Category Budgets
              </h2>
              <p style={{ color: "#9292a3", margin: "6px 0 0" }}>
                See how much you've spent against each limit.
              </p>
            </div>

            <button
              onClick={() => fetchBudgets(month)}
              disabled={loading}
              style={styles.secondaryButton}
              title="Refresh budgets"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div style={emptyState}>
              <RefreshCw size={25} />
              <p>Loading budgets...</p>
            </div>
          ) : budgets.length === 0 ? (
            <div style={emptyState}>
              <Wallet size={38} color="#9292a3" />
              <h3>No budgets for {monthLabel}</h3>
              <p>
                Create a budget for an expense category to start tracking
                your spending.
              </p>

              {categories.length === 0 ? (
                <button
                  onClick={() => navigate("/categories")}
                  style={styles.primaryButton}
                >
                  Create Expense Category
                </button>
              ) : availableCategories.length > 0 ? (
                <button
                  onClick={openCreateModal}
                  style={styles.primaryButton}
                >
                  <Plus size={17} />
                  Create Your First Budget
                </button>
              ) : (
                <p>All your expense categories already have a budget.</p>
              )}
            </div>
          ) : (
            <div style={{ display: "grid", gap: "16px" }}>
              {budgets.map((budget) => {
                const spent = Number(budget.spent || 0);
                const limit = Number(budget.amount || 0);
                const remaining = Number(
                  budget.remaining ?? limit - spent
                );
                const percentage =
                  limit > 0
                    ? Math.min((spent / limit) * 100, 100)
                    : 0;
                const progressColor =
                  getProgressColor(Number(budget.percentage ?? percentage));
                const exceeded =
                  budget.exceeded || spent > limit;

                return (
                  <div
                    key={budget.id}
                    style={{
                      border: "1px solid #eeedf3",
                      borderRadius: "12px",
                      padding: "19px",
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
                        <h3 style={{ margin: "0 0 6px", fontSize: "16px" }}>
                          {budget.category?.name || "Category"}
                        </h3>

                        <p
                          style={{
                            margin: 0,
                            color: "#9292a3",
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
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(budget)}
                          disabled={deletingId === budget.id}
                          title="Delete budget"
                          style={{
                            ...actionButton,
                            color: "#e05252",
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        height: "10px",
                        background: "#f0eff5",
                        borderRadius: "20px",
                        overflow: "hidden",
                        margin: "17px 0 12px",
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
                        justifyContent: "space-between",
                        gap: "12px",
                        flexWrap: "wrap",
                        fontSize: "13px",
                      }}
                    >
                      <span style={{ color: progressColor, fontWeight: 600 }}>
                        {Number(budget.percentage ?? percentage).toFixed(1)}% used
                      </span>

                      <span
                        style={{
                          color: exceeded ? "#e05252" : "#77758a",
                          fontWeight: 600,
                        }}
                      >
                        {exceeded ? (
                          <>
                            <AlertTriangle
                              size={14}
                              style={{
                                verticalAlign: "middle",
                                marginRight: "4px",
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

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeModal();
            }
          }}
          style={overlay}
        >
          <form onSubmit={handleSubmit} style={modal}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>
                  {editingId ? "Edit Budget" : "Create Budget"}
                </h2>
                <p style={{ color: "#9292a3", fontSize: "13px" }}>
                  {editingId
                    ? "Change the spending limit for this category."
                    : `Set a spending limit for ${monthLabel}.`}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={actionButton}
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <div
                style={{
                  padding: "11px",
                  background: "#fff0f0",
                  color: "#c0392b",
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
                <label style={styles.label}>Expense Category</label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      categoryId: event.target.value,
                    })
                  }
                  style={styles.input}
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
                  background: "#f7f6fb",
                  borderRadius: "8px",
                  marginBottom: "17px",
                  fontWeight: 600,
                }}
              >
                {budgets.find((item) => item.id === editingId)?.category
                  ?.name || "Selected category"}
              </div>
            )}

            <label style={{ ...styles.label, marginTop: "20px" }}>
              Monthly Budget Amount (₹)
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
              style={styles.input}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "25px",
              }}
            >
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={styles.secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                style={{
                  ...styles.primaryButton,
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

function SummaryCard({ title, value, icon, color }) {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #eeedf3",
        borderRadius: "13px",
        padding: "22px",
        display: "flex",
        alignItems: "center",
        gap: "16px",
      }}
    >
      <div
        style={{
          width: "45px",
          height: "45px",
          borderRadius: "11px",
          background: `${color}18`,
          color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </div>

      <div>
        <p style={{ color: "#9292a3", margin: "0 0 5px", fontSize: "13px" }}>
          {title}
        </p>
        <h2 style={{ margin: 0, fontSize: "22px" }}>{value}</h2>
      </div>
    </div>
  );
}

const actionButton = {
  border: "none",
  background: "transparent",
  color: "#77758a",
  padding: "8px",
  cursor: "pointer",
};

const emptyState = {
  textAlign: "center",
  padding: "45px 15px",
  color: "#9292a3",
};

const overlay = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  background: "rgba(20, 18, 35, 0.55)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "15px",
};

const modal = {
  width: "100%",
  maxWidth: "460px",
  maxHeight: "90vh",
  overflowY: "auto",
  background: "#fff",
  borderRadius: "15px",
  padding: "25px",
  boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
};

export default Budgets;
