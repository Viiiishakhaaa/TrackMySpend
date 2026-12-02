import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowDownRight,
  Plus,
  Pencil,
  Trash2,
  Wallet,
  ShoppingBag,
  Utensils,
  Car,
  GraduationCap,
  Heart,
  Home,
  Coffee,
  Briefcase,
  X,
  RefreshCw,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import api from "../services/api";

const iconOptions = [
  "Wallet",
  "ShoppingBag",
  "Utensils",
  "Car",
  "GraduationCap",
  "Heart",
  "Home",
  "Coffee",
  "Briefcase",
];

const iconMap = {
  Wallet,
  ShoppingBag,
  Utensils,
  Car,
  GraduationCap,
  Heart,
  Home,
  Coffee,
  Briefcase,
};

const colors = [
  "#C5A46D",
  "#AFC49A",
  "#D6A36B",
  "#8FA9C7",
  "#C58FA5",
  "#D58F7C",
  "#8FB8AE",
  "#A99BCB",
];

const initialForm = {
  name: "",
  type: "EXPENSE",
  icon: "Wallet",
  color: "#C5A46D",
};

function Categories() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [filter, setFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(initialForm);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/categories");

      setCategories(response.data.data.categories || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load categories."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (category) => {
    setEditingId(category.id);

    setForm({
      name: category.name,
      type: category.type,
      icon: category.icon || "Wallet",
      color: category.color || "#C5A46D",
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      setError("Please enter a category name.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        name: form.name.trim(),
        type: form.type,
        icon: form.icon,
        color: form.color,
      };

      if (editingId) {
        await api.patch(`/categories/${editingId}`, {
          name: payload.name,
          icon: payload.icon,
          color: payload.color,
        });

        setSuccess("Category updated successfully.");
      } else {
        await api.post("/categories", payload);
        setSuccess("Category created successfully.");
      }

      closeModal();
      await fetchCategories();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Delete "${category.name}"? Existing transactions will be kept without this category.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/categories/${category.id}`);

      setCategories((previous) =>
        previous.filter((item) => item.id !== category.id)
      );

      setSuccess("Category deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete category."
      );
    }
  };

  const filteredCategories =
    filter === "ALL"
      ? categories
      : categories.filter((item) => item.type === filter);

  const incomeCount = categories.filter(
    (item) => item.type === "INCOME"
  ).length;

  const expenseCount = categories.filter(
    (item) => item.type === "EXPENSE"
  ).length;

  return (
    <div style={page}>
      <div style={container}>
        {/* HEADER */}
        <div style={header}>
          <div>
            <button
              onClick={() => navigate("/dashboard")}
              style={secondaryButton}
            >
              <ArrowLeft size={16} />
              Dashboard
            </button>

            <h1 style={pageTitle}>Categories</h1>

            <p style={subtitle}>
              Organise and manage your income and expenses.
            </p>
          </div>

          <button onClick={openCreateModal} style={primaryButton}>
            <Plus size={18} />
            Add Category
          </button>
        </div>

        {/* SUMMARY */}
        <div style={summaryGrid}>
          <SummaryCard
            title="Total Categories"
            value={categories.length}
            icon={<Wallet size={21} />}
            color="#C5A46D"
          />

          <SummaryCard
            title="Income Categories"
            value={incomeCount}
            icon={<ArrowIncome />}
            color="#AFC49A"
          />

          <SummaryCard
            title="Expense Categories"
            value={expenseCount}
            icon={<ShoppingBag size={21} />}
            color="#D6A36B"
          />
        </div>

        {/* NOTIFICATIONS */}
        {success && <div style={successBox}>{success}</div>}

        {error && !modalOpen && (
          <div style={errorBox}>
            <span>{error}</span>
            <button onClick={fetchCategories} style={retryButton}>
              Retry
            </button>
          </div>
        )}

        {/* CATEGORY LIST */}
        <section style={panel}>
          <div style={sectionHeader}>
            <div>
              <h2 style={sectionTitle}>Your Categories</h2>
              <p style={sectionSubtitle}>
                Manage your personal financial categories.
              </p>
            </div>

            <div style={filterContainer}>
              {["ALL", "INCOME", "EXPENSE"].map((item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  style={{
                    ...filterButton,
                    ...(filter === item ? activeFilterButton : {}),
                  }}
                >
                  {item === "ALL"
                    ? "All"
                    : item === "INCOME"
                      ? "Income"
                      : "Expenses"}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div style={emptyState}>
              <RefreshCw size={25} />
              <p>Loading categories...</p>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div style={emptyState}>
              <Wallet size={34} color="#96958B" />
              <h3 style={emptyTitle}>No categories found</h3>
              <p style={emptyText}>
                Create your first category to get started.
              </p>
              <button onClick={openCreateModal} style={primaryButton}>
                <Plus size={17} />
                Create Category
              </button>
            </div>
          ) : (
            <div style={categoryGrid}>
              {filteredCategories.map((category) => {
                const CategoryIcon = iconMap[category.icon] || Wallet;
                const categoryColor = category.color || "#C5A46D";

                return (
                  <div key={category.id} style={categoryCard}>
                    <div
                      style={{
                        ...categoryIconStyle,
                        background: `${categoryColor}18`,
                        color: categoryColor,
                      }}
                    >
                      <CategoryIcon size={23} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={categoryName}>
                        {category.name}
                      </strong>

                      <span style={categoryType}>
                        {category.type === "INCOME" ? "Income" : "Expense"}
                      </span>
                    </div>

                    <div style={actionGroup}>
                      <button
                        title="Edit category"
                        onClick={() => openEditModal(category)}
                        style={actionButton}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        title="Delete category"
                        onClick={() => handleDelete(category)}
                        style={{
                          ...actionButton,
                          color: "#D58F7C",
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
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
        <div style={overlay}>
          <form onSubmit={handleSubmit} style={modal}>
            <div style={modalHeader}>
              <div>
                <h2 style={modalTitle}>
                  {editingId ? "Edit Category" : "Create Category"}
                </h2>

                <p style={modalSubtitle}>
                  Add details for your category.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                style={closeButton}
              >
                <X size={20} />
              </button>
            </div>

            {error && <div style={errorBox}>{error}</div>}

            <label style={labelStyle}>Category Name</label>

            <input
              required
              minLength={2}
              maxLength={60}
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              placeholder="e.g. Food & Groceries"
              style={inputStyle}
            />

            <label style={labelStyle}>Category Type</label>

            <select
              value={form.type}
              disabled={Boolean(editingId)}
              onChange={(e) =>
                setForm({ ...form, type: e.target.value })
              }
              style={{
                ...inputStyle,
                ...(editingId ? disabledInputStyle : {}),
              }}
            >
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>

            <label style={labelStyle}>Choose Icon</label>

            <div style={iconGrid}>
              {iconOptions.map((name) => {
                const Icon = iconMap[name];
                const selected = form.icon === name;

                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setForm({ ...form, icon: name })}
                    style={{
                      ...iconChoice,
                      ...(selected ? selectedIconChoice : {}),
                    }}
                  >
                    <Icon size={21} />
                  </button>
                );
              })}
            </div>

            <label style={labelStyle}>Choose Color</label>

            <div style={colorGrid}>
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Choose ${color}`}
                  onClick={() => setForm({ ...form, color })}
                  style={{
                    ...colorChoice,
                    background: color,
                    ...(form.color === color ? selectedColorChoice : {}),
                  }}
                />
              ))}
            </div>

            <div style={modalActions}>
              <button
                type="button"
                onClick={closeModal}
                style={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                style={{
                  ...primaryButton,
                  ...(saving ? disabledButton : {}),
                }}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Category"}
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
          ...categoryIconStyle,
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

function ArrowIncome() {
  return <ArrowDownRightIcon />;
}

function ArrowDownRightIcon() {
  return <ArrowDownRight size={21} />;
}

const page = {
  minHeight: "100vh",
  background: "#111210",
  padding: "30px",
  color: "#F3EFE6",
  boxSizing: "border-box",
};

const container = {
  maxWidth: "1150px",
  margin: "0 auto",
};

const header = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "20px",
  marginBottom: "30px",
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

const primaryButton = {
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
  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
  gap: "16px",
  marginBottom: "25px",
};

const summaryCard = {
  background: "#191A17",
  border: "1px solid #30312B",
  borderRadius: "12px",
  padding: "22px",
  display: "flex",
  alignItems: "center",
  gap: "17px",
};

const summaryLabel = {
  color: "#96958B",
  margin: "0 0 5px",
  fontSize: "13px",
};

const summaryValue = {
  margin: 0,
  fontSize: "25px",
  fontWeight: 700,
  color: "#F3EFE6",
};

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
  marginBottom: "25px",
};

const sectionTitle = {
  fontSize: "19px",
  margin: 0,
  color: "#F3EFE6",
  fontWeight: 700,
};

const sectionSubtitle = {
  color: "#96958B",
  margin: "6px 0 0",
  fontSize: "13px",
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
  padding: "9px 13px",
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

const categoryGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: "14px",
};

const categoryCard = {
  background: "#151613",
  border: "1px solid #30312B",
  borderRadius: "10px",
  padding: "16px",
  display: "flex",
  alignItems: "center",
  gap: "13px",
  minWidth: 0,
};

const categoryIconStyle = {
  width: "45px",
  height: "45px",
  borderRadius: "10px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const categoryName = {
  display: "block",
  fontSize: "14px",
  fontWeight: 600,
  color: "#F3EFE6",
  overflowWrap: "anywhere",
};

const categoryType = {
  fontSize: "12px",
  color: "#96958B",
  display: "block",
  marginTop: "5px",
};

const actionGroup = {
  display: "flex",
  gap: "4px",
};

const actionButton = {
  border: "1px solid transparent",
  background: "transparent",
  color: "#96958B",
  padding: "8px",
  borderRadius: "6px",
  cursor: "pointer",
};

const emptyState = {
  textAlign: "center",
  padding: "45px 15px",
  color: "#96958B",
};

const emptyTitle = {
  color: "#F3EFE6",
  fontSize: "16px",
  margin: "14px 0 6px",
};

const emptyText = {
  color: "#96958B",
  fontSize: "13px",
  margin: "0 0 20px",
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

const labelStyle = {
  display: "block",
  color: "#D8D2C5",
  fontWeight: 600,
  fontSize: "13px",
  marginTop: "20px",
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

const disabledInputStyle = {
  color: "#77766D",
  cursor: "not-allowed",
};

const iconGrid = {
  display: "flex",
  flexWrap: "wrap",
  gap: "9px",
};

const iconChoice = {
  width: "43px",
  height: "43px",
  borderRadius: "8px",
  border: "1px solid #383931",
  background: "#111210",
  color: "#96958B",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};

const selectedIconChoice = {
  border: "1px solid #C5A46D",
  background: "#C5A46D18",
  color: "#D8BC8B",
};

const colorGrid = {
  display: "flex",
  gap: "12px",
  flexWrap: "wrap",
};

const colorChoice = {
  width: "30px",
  height: "30px",
  borderRadius: "50%",
  border: "2px solid transparent",
  cursor: "pointer",
};

const selectedColorChoice = {
  border: "3px solid #F3EFE6",
  boxShadow: "0 0 0 2px #C5A46D",
};

const modalActions = {
  display: "flex",
  justifyContent: "flex-end",
  flexWrap: "wrap",
  gap: "10px",
  marginTop: "30px",
};

const disabledButton = {
  opacity: 0.6,
  cursor: "not-allowed",
};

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

export default Categories;