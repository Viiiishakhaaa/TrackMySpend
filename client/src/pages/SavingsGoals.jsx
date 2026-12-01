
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
          setError("Please enter a valid contribution amount.");
          return;
        }

        await api.post(
          `/savings-goals/${editingId}/contributions`,
          { amount }
        );

        setSuccess("Money added to your savings goal successfully.");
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
    if (status === "COMPLETED") return "#22a06b";
    if (status === "PAUSED") return "#f59e0b";
    return "#8065df";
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
              Savings Goals
            </h1>

            <p style={{ color: "#9292a3", margin: 0 }}>
              Set savings targets and track your progress.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            style={styles.primaryButton}
          >
            <Plus size={18} />
            Create Goal
          </button>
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
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "17px",
            marginBottom: "24px",
          }}
        >
          <SummaryCard
            title="Total Target"
            value={loading ? "Loading..." : currency(totalTarget)}
            icon={<Target size={21} />}
            color="#8065df"
          />

          <SummaryCard
            title="Total Saved"
            value={loading ? "Loading..." : currency(totalSaved)}
            icon={<Wallet size={21} />}
            color="#22b58a"
          />

          <SummaryCard
            title="Active Goals"
            value={loading ? "Loading..." : activeGoals}
            icon={<TrendingUp size={21} />}
            color="#f59e0b"
          />
        </div>

        {/* GOALS LIST */}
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
                Your Savings Goals
              </h2>
              <p style={{ color: "#9292a3", margin: "6px 0 0" }}>
                Monitor how close you are to reaching each target.
              </p>
            </div>

            <button
              onClick={fetchGoals}
              disabled={loading}
              style={styles.secondaryButton}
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
              <Target size={40} color="#9292a3" />
              <h3 style={{ color: "#26243a" }}>No savings goals yet</h3>
              <p>
                Create your first goal and start tracking the money
                you save towards it.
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
                  <div
                    key={goal.id}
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
                      <div style={{ flex: 1, minWidth: "180px" }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "9px",
                            flexWrap: "wrap",
                          }}
                        >
                          <h3 style={{ margin: 0, fontSize: "17px" }}>
                            {goal.name}
                          </h3>

                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              color: statusColor,
                              background: `${statusColor}18`,
                              padding: "5px 9px",
                              borderRadius: "20px",
                            }}
                          >
                            {goal.status}
                          </span>
                        </div>

                        <p
                          style={{
                            margin: "8px 0 0",
                            color: "#9292a3",
                            fontSize: "13px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <CalendarDays size={14} />
                          {formatDeadline(goal.deadline)}
                        </p>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: "5px",
                          flexWrap: "wrap",
                        }}
                      >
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
                          style={{ ...actionButton, color: "#e05252" }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "10px",
                        flexWrap: "wrap",
                        marginTop: "22px",
                      }}
                    >
                      <div>
                        <p style={smallLabel}>Saved so far</p>
                        <h2 style={{ margin: "4px 0 0", fontSize: "22px" }}>
                          {currency(saved)}
                        </h2>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <p style={smallLabel}>Target amount</p>
                        <h2 style={{ margin: "4px 0 0", fontSize: "22px" }}>
                          {currency(target)}
                        </h2>
                      </div>
                    </div>

                    <div
                      style={{
                        height: "10px",
                        background: "#f0eff5",
                        borderRadius: "20px",
                        overflow: "hidden",
                        margin: "17px 0 10px",
                      }}
                    >
                      <div
                        style={{
                          width: `${percentage}%`,
                          height: "100%",
                          background:
                            goal.status === "COMPLETED"
                              ? "#22b58a"
                              : "#8065df",
                          borderRadius: "20px",
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "10px",
                        flexWrap: "wrap",
                        fontSize: "13px",
                      }}
                    >
                      <span style={{ color: "#8065df", fontWeight: 600 }}>
                        {percentage.toFixed(1)}% completed
                      </span>

                      {goal.status === "COMPLETED" ? (
                        <span
                          style={{
                            color: "#22a06b",
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          <CheckCircle size={15} />
                          Goal achieved!
                        </span>
                      ) : (
                        <span style={{ color: "#77758a" }}>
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

      {/* CREATE / EDIT / CONTRIBUTION MODAL */}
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
                  {modalType === "create"
                    ? "Create Savings Goal"
                    : modalType === "edit"
                      ? "Edit Savings Goal"
                      : "Add Money"}
                </h2>

                <p style={{ color: "#9292a3", fontSize: "13px" }}>
                  {modalType === "contribute"
                    ? "Add an amount to your saved balance."
                    : "Enter the details of your savings target."}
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

            {modalType !== "contribute" ? (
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

                <label style={{ ...styles.label, marginTop: "18px" }}>
                  Target Amount (₹)
                </label>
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

                <label style={{ ...styles.label, marginTop: "18px" }}>
                  Target Date (Optional)
                </label>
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
                <p style={{ color: "#666579", marginTop: 0 }}>
                  Adding money to:{" "}
                  <strong>
                    {goals.find((goal) => goal.id === editingId)?.name}
                  </strong>
                </p>

                <label style={styles.label}>Contribution Amount (₹)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  autoFocus
                  placeholder="Enter amount to add"
                  value={form.contributionAmount}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      contributionAmount: event.target.value,
                    })
                  }
                  style={styles.input}
                />
              </>
            )}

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
                  : modalType === "create"
                    ? "Create Goal"
                    : modalType === "edit"
                      ? "Save Changes"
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

const smallLabel = {
  color: "#9292a3",
  margin: 0,
  fontSize: "12px",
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

export default SavingsGoals;
