import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Target,
  TrendingUp,
  Wallet,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Pause,
  Play,
  CheckCircle,
  CalendarDays,
} from "lucide-react";

import api from "../services/api";

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const initialForm = {
  name: "",
  targetAmount: "",
  deadline: "",
  contributionAmount: "",
};

function SavingsGoals() {
  const navigate = useNavigate();

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState("create");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  const fetchGoals = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/savings-goals");
      const fetchedGoals = response.data?.data?.goals || [];

      setGoals(Array.isArray(fetchedGoals) ? fetchedGoals : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load savings goals. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const totalTarget = goals.reduce(
    (sum, goal) => sum + Number(goal.targetAmount || 0),
    0
  );

  const totalSaved = goals.reduce(
    (sum, goal) => sum + Number(goal.currentAmount || 0),
    0
  );

  const activeGoals = goals.filter(
    (goal) => goal.status === "ACTIVE"
  ).length;

  const openCreateModal = () => {
    setModalType("create");
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEditModal = (goal) => {
    setModalType("edit");
    setEditingId(goal.id);
    setForm({
      name: goal.name,
      targetAmount: String(goal.targetAmount),
      deadline: goal.deadline
        ? String(goal.deadline).slice(0, 10)
        : "",
      contributionAmount: "",
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openContributionModal = (goal) => {
    setModalType("contribute");
    setEditingId(goal.id);
    setForm({
      ...initialForm,
      contributionAmount: "",
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openWithdrawalModal = (goal) => {
    setModalType("withdraw");
    setEditingId(goal.id);
    setForm({
      ...initialForm,
      contributionAmount: "",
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

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (modalType === "create" || modalType === "edit") {
        const targetAmount = Number(form.targetAmount);

        if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
          setError("Please enter a valid target amount.");
          return;
        }

        if (form.name.trim().length < 2) {
          setError("Goal name must contain at least 2 characters.");
          return;
        }

        const payload = {
          name: form.name.trim(),
          targetAmount,
          deadline: form.deadline || null,
        };

        if (modalType === "create") {
          await api.post("/savings-goals", payload);
          setSuccess("Savings goal created successfully.");
        } else {
          await api.patch(`/savings-goals/${editingId}`, payload);
          setSuccess("Savings goal updated successfully.");
        }
      } else {
        const amount = Number(form.contributionAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
          setError("Please enter a valid amount.");
          return;
        }

        const goal = goals.find((item) => item.id === editingId);

        if (!goal) {
          setError("Savings goal not found. Please refresh and try again.");
          return;
        }

        if (modalType === "withdraw") {
          if (amount > Number(goal.currentAmount || 0)) {
            setError(
              "You cannot withdraw more than the amount saved in this goal."
            );
            return;
          }

          await api.post(`/savings-goals/${editingId}/withdrawals`, {
            amount,
          });

          setSuccess(
            "Money withdrawn successfully and returned to your available balance."
          );
        } else {
          await api.post(`/savings-goals/${editingId}/contributions`, {
            amount,
          });

          setSuccess("Money added to your savings goal successfully.");
        }
      }

      closeModal();
      await fetchGoals();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save changes. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (goal) => {
    const newStatus =
      goal.status === "PAUSED" ? "ACTIVE" : "PAUSED";

    try {
      setError("");
      setSuccess("");

      await api.patch(`/savings-goals/${goal.id}/status`, {
        status: newStatus,
      });

      setSuccess(
        newStatus === "PAUSED"
          ? "Savings goal paused."
          : "Savings goal resumed."
      );

      await fetchGoals();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update goal status."
      );
    }
  };

  const handleDelete = async (goal) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${goal.name}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(goal.id);
      setError("");
      setSuccess("");

      await api.delete(`/savings-goals/${goal.id}`);

      setSuccess("Savings goal deleted successfully.");
      await fetchGoals();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete savings goal."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const formatDeadline = (deadline) => {
    if (!deadline) return "No deadline";

    const date = new Date(`${String(deadline).slice(0, 10)}T12:00:00`);

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusColor = (status) => {
    if (status === "COMPLETED") return "#AFC49A";
    if (status === "PAUSED") return "#D6A36B";
    return "#C5A46D";
  };

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#111210",
      padding: "30px",
      color: "#F3EFE6",
      boxSizing: "border-box",
    },
    container: {
      maxWidth: "1150px",
      margin: "0 auto",
    },
    primaryButton: {
      background: "#C5A46D",
      color: "#171713",
      border: "1px solid #C5A46D",
      padding: "12px 17px",
      borderRadius: "8px",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      cursor: "pointer",
      fontWeight: 700,
      fontSize: "13px",
    },
    secondaryButton: {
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
    },
    panel: {
      background: "#191A17",
      border: "1px solid #30312B",
      borderRadius: "13px",
      padding: "24px",
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      padding: "12px",
      border: "1px solid #383931",
      borderRadius: "8px",
      outlineColor: "#C5A46D",
      background: "#111210",
      color: "#F3EFE6",
      fontSize: "13px",
    },
    label: {
      display: "block",
      fontWeight: 600,
      fontSize: "13px",
      marginBottom: "8px",
      color: "#D8D2C5",
    },
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={header}>
          <div>
            <button
              onClick={() => navigate("/dashboard")}
              style={styles.secondaryButton}
            >
              <ArrowLeft size={16} />
              Dashboard
            </button>

            <h1 style={pageTitle}>Savings Goals</h1>

            <p style={subtitle}>
              Set savings targets and track your progress.
            </p>
          </div>

          <button onClick={openCreateModal} style={styles.primaryButton}>
            <Plus size={18} />
            Create Goal
          </button>
        </div>

        {error && (
          <div style={errorBox}>
            {error}
          </div>
        )}

        {success && (
          <div style={successBox}>
            {success}
          </div>
        )}

        <div style={summaryGrid}>
          <SummaryCard
            title="Total Target"
            value={loading ? "Loading..." : currency(totalTarget)}
            icon={<Target size={21} />}
            color="#C5A46D"
          />

          <SummaryCard
            title="Total Saved"
            value={loading ? "Loading..." : currency(totalSaved)}
            icon={<Wallet size={21} />}
            color="#AFC49A"
          />

          <SummaryCard
            title="Active Goals"
            value={loading ? "Loading..." : activeGoals}
            icon={<TrendingUp size={21} />}
            color="#D6A36B"
          />
        </div>

        <section style={styles.panel}>
          <div style={sectionHeader}>
            <div>
              <h2 style={sectionTitle}>Your Savings Goals</h2>
              <p style={sectionSubtitle}>
                Monitor how close you are to reaching each target.
              </p>
            </div>

            <button
              onClick={fetchGoals}
              disabled={loading}
              style={{
                ...styles.secondaryButton,
                ...(loading ? disabledButton : {}),
              }}
              title="Refresh goals"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div style={emptyState}>
              <RefreshCw size={25} />
              <p>Loading savings goals...</p>
            </div>
          ) : goals.length === 0 ? (
            <div style={emptyState}>
              <Target size={40} color="#96958B" />
              <h3 style={emptyTitle}>No savings goals yet</h3>
              <p style={emptyText}>
                Create your first goal and start tracking the money you save
                towards it.
              </p>
              <button
                onClick={openCreateModal}
                style={styles.primaryButton}
              >
                <Plus size={17} />
                Create Your First Goal
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "16px" }}>
              {goals.map((goal) => {
                const target = Number(goal.targetAmount || 0);
                const saved = Number(goal.currentAmount || 0);
                const remaining = Math.max(target - saved, 0);
                const percentage =
                  target > 0
                    ? Math.min((saved / target) * 100, 100)
                    : 0;

                const statusColor = getStatusColor(goal.status);

                return (
                  <div key={goal.id} style={goalCard}>
                    <div style={goalHeader}>
                      <div style={{ flex: 1, minWidth: "180px" }}>
                        <div style={goalTitleRow}>
                          <h3 style={goalTitle}>{goal.name}</h3>

                          <span
                            style={{
                              ...statusBadge,
                              color: statusColor,
                              background: `${statusColor}18`,
                              borderColor: `${statusColor}45`,
                            }}
                          >
                            {goal.status}
                          </span>
                        </div>

                        <p style={deadlineText}>
                          <CalendarDays size={14} />
                          {formatDeadline(goal.deadline)}
                        </p>
                      </div>

                      <div style={goalActions}>
                        {goal.status !== "COMPLETED" && (
                          <>
                            <button
                              onClick={() => openContributionModal(goal)}
                              style={{
                                ...styles.primaryButton,
                                padding: "8px 11px",
                                fontSize: "12px",
                              }}
                            >
                              <Plus size={15} />
                              Add Money
                            </button>

                            <button
                              onClick={() => handleStatusChange(goal)}
                              title={
                                goal.status === "PAUSED"
                                  ? "Resume goal"
                                  : "Pause goal"
                              }
                              style={actionButton}
                            >
                              {goal.status === "PAUSED" ? (
                                <Play size={17} />
                              ) : (
                                <Pause size={17} />
                              )}
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => openWithdrawalModal(goal)}
                          disabled={saved <= 0}
                          title="Withdraw money"
                          style={{
                            ...styles.secondaryButton,
                            padding: "8px 11px",
                            fontSize: "12px",
                            opacity: saved <= 0 ? 0.5 : 1,
                            cursor: saved <= 0 ? "not-allowed" : "pointer",
                          }}
                        >
                          Withdraw
                        </button>

                        <button
                          onClick={() => openEditModal(goal)}
                          title="Edit goal"
                          style={actionButton}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(goal)}
                          disabled={deletingId === goal.id}
                          title="Delete goal"
                          style={{
                            ...actionButton,
                            color: "#D58F7C",
                            ...(deletingId === goal.id ? disabledButton : {}),
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div style={amountRow}>
                      <div>
                        <p style={smallLabel}>Saved so far</p>
                        <h2 style={amountValue}>{currency(saved)}</h2>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <p style={smallLabel}>Target amount</p>
                        <h2 style={amountValue}>{currency(target)}</h2>
                      </div>
                    </div>

                    <div style={progressTrack}>
                      <div
                        style={{
                          ...progressFill,
                          width: `${percentage}%`,
                          background:
                            goal.status === "COMPLETED"
                              ? "#AFC49A"
                              : "#C5A46D",
                        }}
                      />
                    </div>

                    <div style={progressFooter}>
                      <span style={percentageText}>
                        {percentage.toFixed(1)}% completed
                      </span>

                      {goal.status === "COMPLETED" ? (
                        <span style={completedText}>
                          <CheckCircle size={15} />
                          Goal achieved!
                        </span>
                      ) : (
                        <span style={remainingText}>
                          {currency(remaining)} remaining
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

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
            <div style={modalHeader}>
              <div>
                <h2 style={modalTitle}>
                  {modalType === "create"
                    ? "Create Savings Goal"
                    : modalType === "edit"
                      ? "Edit Savings Goal"
                      : modalType === "withdraw"
                        ? "Withdraw Money"
                        : "Add Money"}
                </h2>

                <p style={modalSubtitle}>
                  {modalType === "withdraw"
                    ? "Return money from this goal to your available balance."
                    : modalType === "contribute"
                      ? "Add an amount to your saved balance."
                      : "Enter the details of your savings target."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={closeButton}
              >
                <X size={20} />
              </button>
            </div>

            {error && <div style={errorBox}>{error}</div>}

            {modalType !== "contribute" && modalType !== "withdraw" ? (
              <>
                <label style={styles.label}>Goal Name</label>
                <input
                  type="text"
                  required
                  minLength="2"
                  maxLength="100"
                  placeholder="e.g. Buy a new laptop"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  style={styles.input}
                />

                <label style={modalLabel}>Target Amount (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="Enter target amount"
                  value={form.targetAmount}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      targetAmount: event.target.value,
                    })
                  }
                  style={styles.input}
                />

                <label style={modalLabel}>Target Date (Optional)</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(event) =>
                    setForm({ ...form, deadline: event.target.value })
                  }
                  style={styles.input}
                />
              </>
            ) : (
              <>
                <p style={contributionDescription}>
                  {modalType === "withdraw"
                    ? "Withdrawing from: "
                    : "Adding money to: "}
                  <strong style={{ color: "#F3EFE6" }}>
                    {goals.find((goal) => goal.id === editingId)?.name}
                  </strong>
                </p>

                <label style={styles.label}>
                  {modalType === "withdraw"
                    ? "Withdrawal Amount (₹)"
                    : "Contribution Amount (₹)"}
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={
                    modalType === "withdraw"
                      ? goals.find((goal) => goal.id === editingId)?.currentAmount
                      : undefined
                  }
                  required
                  autoFocus
                  placeholder={
                    modalType === "withdraw"
                      ? "Enter amount to withdraw"
                      : "Enter amount to add"
                  }
                  value={form.contributionAmount}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      contributionAmount: event.target.value,
                    })
                  }
                  style={styles.input}
                />

                {modalType === "withdraw" && (
                  <p style={availableText}>
                    Available to withdraw:{" "}
                    {currency(
                      goals.find((goal) => goal.id === editingId)?.currentAmount
                    )}
                  </p>
                )}
              </>
            )}

            <div style={modalActions}>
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
                  ...(saving ? disabledButton : {}),
                }}
              >
                {saving
                  ? "Saving..."
                  : modalType === "create"
                    ? "Create Goal"
                    : modalType === "edit"
                      ? "Save Changes"
                      : modalType === "withdraw"
                        ? "Withdraw Money"
                        : "Add Money"}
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
    <div style={summaryCard}>
      <div
        style={{
          ...summaryIcon,
          background: `${color}18`,
          color,
        }}
      >
        {icon}
      </div>

      <div>
        <p style={summaryLabel}>{title}</p>
        <h2 style={summaryValue}>{value}</h2>
      </div>
    </div>
  );
}

const header = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "16px",
  marginBottom: "28px",
};

const pageTitle = {
  margin: "20px 0 6px",
  fontSize: "30px",
  fontWeight: 700,
  letterSpacing: "-0.8px",
  color: "#F3EFE6",
};

const subtitle = {
  color: "#96958B",
  margin: 0,
  fontSize: "14px",
};

const summaryGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
  gap: "16px",
  marginBottom: "24px",
};

const summaryCard = {
  background: "#191A17",
  border: "1px solid #30312B",
  borderRadius: "12px",
  padding: "22px",
  display: "flex",
  alignItems: "center",
  gap: "16px",
};

const summaryIcon = {
  width: "45px",
  height: "45px",
  borderRadius: "10px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const summaryLabel = {
  color: "#96958B",
  margin: "0 0 5px",
  fontSize: "13px",
};

const summaryValue = {
  margin: 0,
  fontSize: "22px",
  fontWeight: 700,
  color: "#F3EFE6",
};

const sectionHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "12px",
  flexWrap: "wrap",
  marginBottom: "22px",
};

const sectionTitle = {
  fontSize: "19px",
  margin: 0,
  color: "#F3EFE6",
};

const sectionSubtitle = {
  color: "#96958B",
  margin: "6px 0 0",
  fontSize: "13px",
};

const goalCard = {
  background: "#151613",
  border: "1px solid #30312B",
  borderRadius: "11px",
  padding: "19px",
};

const goalHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "14px",
  flexWrap: "wrap",
};

const goalTitleRow = {
  display: "flex",
  alignItems: "center",
  gap: "9px",
  flexWrap: "wrap",
};

const goalTitle = {
  margin: 0,
  fontSize: "17px",
  color: "#F3EFE6",
};

const statusBadge = {
  fontSize: "11px",
  fontWeight: 700,
  border: "1px solid",
  padding: "5px 9px",
  borderRadius: "20px",
};

const deadlineText = {
  margin: "8px 0 0",
  color: "#96958B",
  fontSize: "13px",
  display: "flex",
  alignItems: "center",
  gap: "6px",
};

const goalActions = {
  display: "flex",
  gap: "5px",
  flexWrap: "wrap",
  alignItems: "center",
};

const actionButton = {
  border: "1px solid #30312B",
  background: "#191A17",
  color: "#B8B4A9",
  padding: "8px",
  borderRadius: "7px",
  cursor: "pointer",
};

const amountRow = {
  display: "flex",
  justifyContent: "space-between",
  gap: "10px",
  flexWrap: "wrap",
  marginTop: "22px",
};

const smallLabel = {
  color: "#96958B",
  margin: 0,
  fontSize: "12px",
};

const amountValue = {
  margin: "4px 0 0",
  fontSize: "22px",
  color: "#F3EFE6",
};

const progressTrack = {
  height: "8px",
  background: "#30312B",
  borderRadius: "20px",
  overflow: "hidden",
  margin: "17px 0 10px",
};

const progressFill = {
  height: "100%",
  borderRadius: "20px",
  transition: "width 0.3s ease",
};

const progressFooter = {
  display: "flex",
  justifyContent: "space-between",
  gap: "10px",
  flexWrap: "wrap",
  fontSize: "13px",
};

const percentageText = {
  color: "#D8BC8B",
  fontWeight: 600,
};

const completedText = {
  color: "#AFC49A",
  fontWeight: 600,
  display: "flex",
  alignItems: "center",
  gap: "5px",
};

const remainingText = {
  color: "#96958B",
};

const emptyState = {
  textAlign: "center",
  padding: "45px 15px",
  color: "#96958B",
};

const emptyTitle = {
  color: "#F3EFE6",
  margin: "14px 0 6px",
  fontSize: "16px",
};

const emptyText = {
  color: "#96958B",
  fontSize: "13px",
  maxWidth: "420px",
  margin: "0 auto 20px",
};

const errorBox = {
  padding: "13px",
  background: "#2B1D1A",
  border: "1px solid #55332D",
  color: "#D58F7C",
  borderRadius: "8px",
  marginBottom: "16px",
  fontSize: "13px",
};

const successBox = {
  padding: "13px",
  background: "#1D2A20",
  border: "1px solid #344936",
  color: "#AFC49A",
  borderRadius: "8px",
  marginBottom: "16px",
  fontSize: "13px",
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
  maxWidth: "460px",
  maxHeight: "90vh",
  overflowY: "auto",
  background: "#191A17",
  border: "1px solid #3A3A32",
  borderRadius: "13px",
  padding: "25px",
  boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
  boxSizing: "border-box",
};

const modalHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "15px",
  marginBottom: "20px",
};

const modalTitle = {
  margin: 0,
  color: "#F3EFE6",
  fontSize: "20px",
};

const modalSubtitle = {
  color: "#96958B",
  fontSize: "13px",
  margin: "7px 0 0",
};

const closeButton = {
  border: "1px solid #30312B",
  background: "#151613",
  color: "#B8B4A9",
  padding: "8px",
  borderRadius: "7px",
  cursor: "pointer",
};

const modalLabel = {
  ...{
    display: "block",
    fontWeight: 600,
    fontSize: "13px",
    marginBottom: "8px",
    color: "#D8D2C5",
  },
  marginTop: "18px",
};

const contributionDescription = {
  color: "#96958B",
  marginTop: 0,
  fontSize: "13px",
};

const availableText = {
  color: "#96958B",
  fontSize: "13px",
};

const modalActions = {
  display: "flex",
  justifyContent: "flex-end",
  gap: "10px",
  flexWrap: "wrap",
  marginTop: "25px",
};

const disabledButton = {
  opacity: 0.55,
  cursor: "not-allowed",
};

export default SavingsGoals;