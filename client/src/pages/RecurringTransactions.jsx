import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Repeat2,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const initialForm = {
  categoryId: "",
  amount: "",
  type: "EXPENSE",
  description: "",
  frequency: "MONTHLY",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: "",
};

const frequencyLabels = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
};

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

function RecurringTransactions() {
  const navigate = useNavigate();

  const [rules, setRules] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const availableCategories = useMemo(
    () => categories.filter((category) => category.type === form.type),
    [categories, form.type]
  );

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [rulesResponse, categoriesResponse] = await Promise.all([
        api.get("/recurring-transactions"),
        api.get("/categories"),
      ]);

      setRules(rulesResponse.data.data.recurringTransactions || []);
      setCategories(categoriesResponse.data.data.categories || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load recurring transactions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...initialForm,
      startDate: new Date().toISOString().slice(0, 10),
    });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (rule) => {
    setEditingId(rule.id);
    setForm({
      categoryId: rule.categoryId || "",
      amount: String(rule.amount ?? ""),
      type: rule.type,
      description: rule.description || "",
      frequency: rule.frequency,
      startDate: String(rule.startDate).slice(0, 10),
      endDate: rule.endDate ? String(rule.endDate).slice(0, 10) : "",
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  const handleTypeChange = (type) => {
    setForm((current) => ({
      ...current,
      type,
      categoryId: "",
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.categoryId) {
      setError("Please choose a category matching the transaction type.");
      return;
    }

    if (!form.amount || Number(form.amount) <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    if (form.endDate && form.endDate < form.startDate) {
      setError("End date cannot be before start date.");
      return;
    }

    const payload = {
      categoryId: form.categoryId,
      amount: Number(form.amount),
      type: form.type,
      description: form.description.trim() || null,
      frequency: form.frequency,
      startDate: form.startDate,
      endDate: form.endDate || null,
    };

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingId) {
        await api.patch(`/recurring-transactions/${editingId}`, payload);
        setSuccess("Recurring transaction updated.");
      } else {
        await api.post("/recurring-transactions", payload);
        setSuccess("Recurring transaction created.");
      }

      closeModal();
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save recurring transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePauseResume = async (rule) => {
    try {
      setError("");
      setSuccess("");

      if (rule.isActive) {
        await api.delete(`/recurring-transactions/${rule.id}`);
        setSuccess("Recurring transaction paused. Existing transactions are kept.");
      } else {
        await api.patch(`/recurring-transactions/${rule.id}`, {
          isActive: true,
        });
        setSuccess("Recurring transaction resumed.");
      }

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update recurring transaction."
      );
    }
  };

  const filteredRules =
    filter === "ALL"
      ? rules
      : rules.filter((rule) =>
          filter === "ACTIVE" ? rule.isActive : !rule.isActive
        );

  const activeCount = rules.filter((rule) => rule.isActive).length;
  const pausedCount = rules.length - activeCount;

  return (
    <div style={page}>
      <main style={container}>
        <header style={header}>
          <div>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              style={secondaryButton}
            >
              <ArrowLeft size={16} />
              Dashboard
            </button>

            <h1 style={pageTitle}>Recurring Transactions</h1>
            <p style={subtitle}>
              Set up repeated income or expenses and catch up missed dates when
              you open TrackMySpend.
            </p>
          </div>

          <button type="button" onClick={openCreateModal} style={primaryButton}>
            <Plus size={17} />
            Add Recurring
          </button>
        </header>

        <section style={summaryGrid}>
          <SummaryCard
            label="Total Rules"
            value={rules.length}
            icon={<Repeat2 size={20} />}
          />
          <SummaryCard
            label="Active"
            value={activeCount}
            icon={<Play size={19} />}
          />
          <SummaryCard
            label="Paused"
            value={pausedCount}
            icon={<Pause size={19} />}
          />
        </section>

        {success && <div style={successBox}>{success}</div>}

        {error && !modalOpen && (
          <div style={errorBox}>
            <span>{error}</span>
            <button type="button" onClick={fetchData} style={retryButton}>
              Retry
            </button>
          </div>
        )}

        <section style={panel}>
          <div style={sectionHeader}>
            <div>
              <h2 style={sectionTitle}>Your recurring rules</h2>
              <p style={sectionSubtitle}>
                Pausing a rule stops future generation; existing transactions
                remain in your history.
              </p>
            </div>

            <div style={filterContainer}>
              {[
                ["ALL", "All"],
                ["ACTIVE", "Active"],
                ["PAUSED", "Paused"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  style={{
                    ...filterButton,
                    ...(filter === value ? activeFilterButton : {}),
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={emptyState}>
              <RefreshCw size={24} />
              <p>Loading recurring transactions...</p>
            </div>
          ) : filteredRules.length === 0 ? (
            <div style={emptyState}>
              <CalendarClock size={34} />
              <h3 style={emptyTitle}>No recurring transactions found</h3>
              <p style={emptyText}>
                Add rent, subscriptions, salary, or any other repeated
                transaction.
              </p>
              <button type="button" onClick={openCreateModal} style={primaryButton}>
                <Plus size={16} />
                Create a Rule
              </button>
            </div>
          ) : (
            <div style={ruleList}>
              {filteredRules.map((rule) => (
                <article key={rule.id} style={ruleCard}>
                  <div style={ruleIcon}>
                    <Repeat2 size={21} />
                  </div>

                  <div style={ruleDetails}>
                    <strong style={ruleTitle}>
                      {rule.description?.trim() ||
                        rule.category?.name ||
                        "Recurring transaction"}
                    </strong>
                    <span style={mutedText}>
                      {rule.category?.name || "Category"} ·{" "}
                      {frequencyLabels[rule.frequency] || rule.frequency}
                    </span>
                    <span style={mutedText}>
                      Next occurrence: {formatDate(rule.nextOccurrence)}
                      {rule.endDate ? ` · Ends ${formatDate(rule.endDate)}` : ""}
                    </span>
                  </div>

                  <div style={amountColumn}>
                    <strong
                      style={{
                        ...amountText,
                        color: rule.type === "INCOME" ? "#AFC49A" : "#D8BC8B",
                      }}
                    >
                      {rule.type === "INCOME" ? "+" : "−"}
                      {formatAmount(rule.amount)}
                    </strong>
                    <span
                      style={{
                        ...statusPill,
                        ...(rule.isActive ? activePill : pausedPill),
                      }}
                    >
                      {rule.isActive ? "Active" : "Paused"}
                    </span>
                  </div>

                  <div style={actions}>
                    <button
                      type="button"
                      title="Edit recurring transaction"
                      onClick={() => openEditModal(rule)}
                      style={actionButton}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      title={rule.isActive ? "Pause rule" : "Resume rule"}
                      onClick={() => handlePauseResume(rule)}
                      style={actionButton}
                    >
                      {rule.isActive ? <Pause size={16} /> : <Play size={16} />}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {modalOpen && (
        <div style={overlay}>
          <form onSubmit={handleSubmit} style={modal}>
            <div style={modalHeader}>
              <div>
                <h2 style={modalTitle}>
                  {editingId ? "Edit Recurring Rule" : "Create Recurring Rule"}
                </h2>
                <p style={modalSubtitle}>
                  Choose what repeats and how often.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                style={closeButton}
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            {error && <div style={errorBox}>{error}</div>}

            <label style={labelStyle}>Transaction Type</label>
            <select
              value={form.type}
              onChange={(event) => handleTypeChange(event.target.value)}
              style={inputStyle}
            >
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>

            <label style={labelStyle}>Category</label>
            <select
              required
              value={form.categoryId}
              onChange={(event) =>
                setForm({ ...form, categoryId: event.target.value })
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
            {availableCategories.length === 0 && (
              <p style={fieldHint}>
                No {form.type.toLowerCase()} categories exist yet. Create one
                from the Categories page first.
              </p>
            )}

            <label style={labelStyle}>Amount (₹)</label>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(event) =>
                setForm({ ...form, amount: event.target.value })
              }
              placeholder="e.g. 1500"
              style={inputStyle}
            />

            <label style={labelStyle}>Description (optional)</label>
            <input
              maxLength={500}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="e.g. Monthly rent"
              style={inputStyle}
            />

            <label style={labelStyle}>Repeat</label>
            <select
              value={form.frequency}
              onChange={(event) =>
                setForm({ ...form, frequency: event.target.value })
              }
              style={inputStyle}
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </select>

            <div style={dateGrid}>
              <div>
                <label style={labelStyle}>Start Date</label>
                <input
                  required
                  type="date"
                  value={form.startDate}
                  onChange={(event) =>
                    setForm({ ...form, startDate: event.target.value })
                  }
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>End Date (optional)</label>
                <input
                  type="date"
                  value={form.endDate}
                  min={form.startDate}
                  onChange={(event) =>
                    setForm({ ...form, endDate: event.target.value })
                  }
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={modalActions}>
              <button type="button" onClick={closeModal} style={secondaryButton}>
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || availableCategories.length === 0}
                style={{
                  ...primaryButton,
                  ...(saving || availableCategories.length === 0
                    ? disabledButton
                    : {}),
                }}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Rule"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, icon }) {
  return (
    <div style={summaryCard}>
      <div style={summaryIcon}>{icon}</div>
      <div>
        <p style={summaryLabel}>{label}</p>
        <h2 style={summaryValue}>{value}</h2>
      </div>
    </div>
  );
}

const page = {
  minHeight: "100vh",
  background: "#111210",
  color: "#F3EFE6",
  padding: "30px",
  boxSizing: "border-box",
};
const container = { maxWidth: "1150px", margin: "0 auto" };
const header = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "20px",
  marginBottom: "28px",
};
const pageTitle = {
  margin: "20px 0 7px",
  fontSize: "30px",
  fontWeight: 700,
  letterSpacing: "-0.8px",
};
const subtitle = {
  color: "#96958B",
  margin: 0,
  fontSize: "14px",
  maxWidth: "650px",
  lineHeight: 1.6,
};
const primaryButton = {
  background: "#C5A46D",
  color: "#171713",
  border: "1px solid #C5A46D",
  padding: "12px 16px",
  borderRadius: "8px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  cursor: "pointer",
  fontWeight: 700,
  fontSize: "13px",
};
const secondaryButton = {
  background: "#191A17",
  color: "#D8D2C5",
  border: "1px solid #30312B",
  padding: "10px 14px",
  borderRadius: "8px",
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  cursor: "pointer",
  fontSize: "13px",
  fontWeight: 600,
};
const summaryGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
  gap: "15px",
  marginBottom: "24px",
};
const summaryCard = {
  background: "#191A17",
  border: "1px solid #30312B",
  borderRadius: "12px",
  padding: "21px",
  display: "flex",
  alignItems: "center",
  gap: "15px",
};
const summaryIcon = {
  width: "43px",
  height: "43px",
  borderRadius: "10px",
  background: "#C5A46D18",
  color: "#C5A46D",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};
const summaryLabel = { color: "#96958B", margin: "0 0 5px", fontSize: "13px" };
const summaryValue = { margin: 0, fontSize: "25px", color: "#F3EFE6" };
const panel = {
  background: "#191A17",
  border: "1px solid #30312B",
  borderRadius: "13px",
  padding: "25px",
};
const sectionHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "15px",
  marginBottom: "22px",
};
const sectionTitle = { margin: 0, fontSize: "19px" };
const sectionSubtitle = {
  color: "#96958B",
  margin: "6px 0 0",
  fontSize: "13px",
  lineHeight: 1.5,
};
const filterContainer = {
  display: "flex",
  background: "#111210",
  border: "1px solid #30312B",
  padding: "4px",
  borderRadius: "8px",
  gap: "3px",
};
const filterButton = {
  border: "1px solid transparent",
  background: "transparent",
  color: "#96958B",
  padding: "9px 12px",
  borderRadius: "6px",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "12px",
};
const activeFilterButton = {
  background: "#C5A46D",
  color: "#171713",
  borderColor: "#C5A46D",
};
const ruleList = { display: "grid", gap: "12px" };
const ruleCard = {
  background: "#151613",
  border: "1px solid #30312B",
  borderRadius: "10px",
  padding: "16px",
  display: "flex",
  alignItems: "center",
  gap: "14px",
  flexWrap: "wrap",
};
const ruleIcon = {
  width: "44px",
  height: "44px",
  borderRadius: "10px",
  background: "#C5A46D18",
  color: "#C5A46D",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};
const ruleDetails = { flex: "1 1 220px", minWidth: 0, display: "grid", gap: "5px" };
const ruleTitle = { fontSize: "14px", overflowWrap: "anywhere" };
const mutedText = { color: "#96958B", fontSize: "12px", lineHeight: 1.5 };
const amountColumn = {
  display: "grid",
  justifyItems: "end",
  gap: "7px",
  marginLeft: "auto",
};
const amountText = { fontSize: "14px", whiteSpace: "nowrap" };
const statusPill = {
  fontSize: "11px",
  padding: "4px 8px",
  borderRadius: "20px",
  fontWeight: 600,
};
const activePill = {
  background: "#263126",
  color: "#AFC49A",
  border: "1px solid #3A4B39",
};
const pausedPill = {
  background: "#2B2923",
  color: "#B8B4A9",
  border: "1px solid #454137",
};
const actions = { display: "flex", gap: "4px" };
const actionButton = {
  border: "1px solid #30312B",
  background: "#191A17",
  color: "#96958B",
  padding: "9px",
  borderRadius: "7px",
  cursor: "pointer",
};
const emptyState = {
  textAlign: "center",
  padding: "45px 15px",
  color: "#96958B",
};
const emptyTitle = { color: "#F3EFE6", fontSize: "16px", margin: "14px 0 6px" };
const emptyText = {
  color: "#96958B",
  fontSize: "13px",
  margin: "0 0 20px",
  lineHeight: 1.6,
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
const modal = {
  width: "100%",
  maxWidth: "520px",
  maxHeight: "90vh",
  overflowY: "auto",
  background: "#191A17",
  border: "1px solid #3A3A32",
  borderRadius: "13px",
  padding: "25px",
  boxSizing: "border-box",
};
const modalHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "15px",
  marginBottom: "8px",
};
const modalTitle = { margin: 0, fontSize: "20px" };
const modalSubtitle = { color: "#96958B", fontSize: "13px", margin: "7px 0 0" };
const closeButton = {
  border: "1px solid #30312B",
  background: "#151613",
  color: "#B8B4A9",
  padding: "8px",
  borderRadius: "7px",
  cursor: "pointer",
};
const labelStyle = {
  display: "block",
  color: "#D8D2C5",
  fontWeight: 600,
  fontSize: "13px",
  marginTop: "18px",
  marginBottom: "8px",
};
const inputStyle = {
  width: "100%",
  padding: "12px",
  border: "1px solid #383931",
  borderRadius: "8px",
  outline: "none",
  boxSizing: "border-box",
  background: "#111210",
  color: "#F3EFE6",
  fontSize: "13px",
};
const fieldHint = {
  color: "#D8BC8B",
  fontSize: "12px",
  lineHeight: 1.5,
  margin: "8px 0 0",
};
const dateGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: "12px",
};
const modalActions = {
  display: "flex",
  justifyContent: "flex-end",
  flexWrap: "wrap",
  gap: "10px",
  marginTop: "28px",
};
const disabledButton = { opacity: 0.55, cursor: "not-allowed" };
const successBox = {
  background: "#1D2A20",
  border: "1px solid #344936",
  color: "#AFC49A",
  padding: "13px",
  borderRadius: "8px",
  marginBottom: "18px",
  fontSize: "13px",
};
const errorBox = {
  background: "#2B1D1A",
  border: "1px solid #55332D",
  color: "#D58F7C",
  padding: "13px",
  borderRadius: "8px",
  marginBottom: "18px",
  fontSize: "13px",
};
const retryButton = {
  border: 0,
  background: "transparent",
  color: "#D8BC8B",
  cursor: "pointer",
  fontWeight: 600,
  marginLeft: "12px",
};

export default RecurringTransactions;