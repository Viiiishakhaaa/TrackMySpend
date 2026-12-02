import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Pencil,
  Trash2,
  X,
  Receipt,
  RefreshCw,
  CalendarDays,
  FileDown,
} from "lucide-react";

import api from "../services/api";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const emptyForm = {
  amount: "",
  type: "EXPENSE",
  categoryId: "",
  description: "",
  transactionDate: new Date().toISOString().slice(0, 10),
};

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

function Transactions() {
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const theme = {
    page: {
      minHeight: "100vh",
      background: "#111210",
      padding: "28px",
      color: "#F3EFE6",
      fontFamily: "inherit",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "16px",
      flexWrap: "wrap",
      marginBottom: "28px",
    },
    button: {
      border: "1px solid #C5A46D",
      borderRadius: "9px",
      padding: "11px 16px",
      background: "#C5A46D",
      color: "#171611",
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      fontWeight: 600,
    },
    secondaryButton: {
      border: "1px solid #383831",
      borderRadius: "9px",
      padding: "10px 14px",
      background: "#1B1C19",
      color: "#D9D4C9",
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      fontWeight: 500,
    },
    card: {
      background: "#191A17",
      border: "1px solid #30312B",
      borderRadius: "13px",
      padding: "20px",
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      border: "1px solid #393A33",
      borderRadius: "8px",
      padding: "11px 12px",
      fontSize: "14px",
      background: "#141512",
      color: "#F3EFE6",
      outlineColor: "#C5A46D",
      colorScheme: "dark",
    },
    label: {
      display: "block",
      marginBottom: "7px",
      fontSize: "13px",
      fontWeight: 600,
      color: "#B8B3A8",
    },
    muted: {
      color: "#96958B",
    },
    divider: {
      borderBottom: "1px solid #30312B",
    },
  };

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/transactions?limit=100");
      const fetchedTransactions = response.data?.data?.transactions;

      setTransactions(
        Array.isArray(fetchedTransactions) ? fetchedTransactions : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load transactions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get("/categories");
      const fetchedCategories = response.data?.data?.categories;

      setCategories(
        Array.isArray(fetchedCategories) ? fetchedCategories : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load categories."
      );
    }
  };

  useEffect(() => {
    fetchTransactions();
    fetchCategories();
  }, []);

  const availableCategories = useMemo(() => {
    return categories.filter((category) => category.type === form.type);
  }, [categories, form.type]);

  const dateFilteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const transactionDate = new Date(transaction.transactionDate)
        .toISOString()
        .slice(0, 10);

      const matchesStartDate =
        !startDate || transactionDate >= startDate;

      const matchesEndDate =
        !endDate || transactionDate <= endDate;

      return matchesStartDate && matchesEndDate;
    });
  }, [transactions, startDate, endDate]);

  const filteredTransactions = useMemo(() => {
    return dateFilteredTransactions.filter((transaction) => {
      const matchesType =
        filter === "ALL" || transaction.type === filter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        (transaction.description || "").toLowerCase().includes(searchText) ||
        (transaction.category?.name || "").toLowerCase().includes(searchText);

      return matchesType && matchesSearch;
    });
  }, [dateFilteredTransactions, filter, search]);

  const totalIncome = dateFilteredTransactions
    .filter((item) => item.type === "INCOME")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalExpense = dateFilteredTransactions
    .filter((item) => item.type === "EXPENSE")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const handleExportReport = async () => {
    try {
      setError("");
      const reportMonth = (
        endDate || startDate || new Date().toISOString().slice(0, 10)
      ).slice(0, 7);
      let budgets = [];

      try {
        const budgetResponse = await api.get(`/budgets?month=${reportMonth}`);
        const budgetData = budgetResponse.data?.data;
        budgets = Array.isArray(budgetData?.budgets)
          ? budgetData.budgets
          : Array.isArray(budgetData)
            ? budgetData
            : [];
      } catch {
        // Budget data is optional; transaction reporting should still work.
      }

      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const reportTransactions = dateFilteredTransactions;
      const income = reportTransactions
        .filter((item) => item.type === "INCOME")
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const expenses = reportTransactions
        .filter((item) => item.type === "EXPENSE")
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const categoryTotals = {};
      reportTransactions
        .filter((item) => item.type === "EXPENSE")
        .forEach((item) => {
          const name = item.category?.name || "Uncategorized";
          categoryTotals[name] =
            (categoryTotals[name] || 0) + Number(item.amount || 0);
        });

      // Use ASCII currency text in PDFs. jsPDF's default font does not reliably
      // contain the rupee glyph, which was appearing as stray characters.
      const pdfMoney = (value) =>
        `INR ${new Intl.NumberFormat("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(Number(value || 0))}`;
      const gold = [197, 164, 109];
      const ink = [35, 34, 30];
      const muted = [105, 103, 95];
      const line = [222, 219, 211];
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 14;
      const contentWidth = pageWidth - margin * 2;

      // Clean editorial header and restrained TrackMySpend gold accent.
      doc.setFillColor(...ink);
      doc.rect(0, 0, pageWidth, 39, "F");
      doc.setFillColor(...gold);
      doc.rect(margin, 12, 1.5, 16, "F");
      doc.setTextColor(248, 245, 237);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(17);
      doc.text("TrackMySpend", margin + 6, 18);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(220, 215, 204);
      doc.text("FINANCIAL REPORT", margin + 6, 25);
      doc.setFontSize(10);
      doc.text(
        `Period: ${startDate || "All dates"} — ${endDate || "Present"}`,
        pageWidth - margin,
        18,
        { align: "right" }
      );
      doc.text(
        `Generated ${new Date().toLocaleDateString("en-IN")}`,
        pageWidth - margin,
        25,
        { align: "right" }
      );

      // Four compact summary metrics.
      const metrics = [
        ["TRANSACTIONS", String(reportTransactions.length)],
        ["TOTAL INCOME", pdfMoney(income)],
        ["TOTAL EXPENSES", pdfMoney(expenses)],
        ["NET CASH FLOW", pdfMoney(income - expenses)],
      ];
      const metricGap = 3;
      const metricWidth = (contentWidth - metricGap * 3) / 4;
      let metricY = 46;
      metrics.forEach(([label, value], index) => {
        const x = margin + index * (metricWidth + metricGap);
        doc.setDrawColor(...line);
        doc.setFillColor(250, 249, 246);
        doc.roundedRect(x, metricY, metricWidth, 23, 2, 2, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(...muted);
        doc.text(label, x + 3, metricY + 6);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(index === 0 ? 12 : 9);
        doc.setTextColor(...ink);
        doc.text(value, x + 3, metricY + 15);
      });

      const tableTheme = {
        theme: "grid",
        styles: {
          font: "helvetica",
          fontSize: 8.5,
          textColor: ink,
          lineColor: line,
          lineWidth: 0.15,
          cellPadding: { top: 3, right: 3, bottom: 3, left: 3 },
          overflow: "linebreak",
        },
        headStyles: {
          fillColor: ink,
          textColor: [248, 245, 237],
          fontStyle: "bold",
          fontSize: 8,
        },
        alternateRowStyles: { fillColor: [250, 249, 246] },
        margin: { left: margin, right: margin },
      };

      let y = 77;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...ink);
      doc.text("Category summary", margin, y);
      autoTable(doc, {
        ...tableTheme,
        startY: y + 4,
        head: [["Category", "Total expenses"]],
        body: Object.entries(categoryTotals).map(([name, amount]) => [
          name,
          pdfMoney(amount),
        ]),
        columnStyles: { 1: { halign: "right", cellWidth: 48 } },
      });

      y = (doc.lastAutoTable?.finalY || y + 8) + 9;
      if (y > 245) {
        doc.addPage();
        y = 20;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...ink);
      doc.text("Budget information", margin, y);
      autoTable(doc, {
        ...tableTheme,
        startY: y + 4,
        head: [["Budget", "Limit", "Spent", "Remaining"]],
        body: budgets.length
          ? budgets.map((budget) => {
              const limit = Number(
                budget.limit ?? budget.amount ?? budget.budgetAmount ?? 0
              );
              const spent = Number(
                budget.spent ?? budget.totalSpent ?? budget.usedAmount ?? 0
              );
              return [
                budget.category?.name ||
                  budget.categoryName ||
                  "Overall monthly budget",
                pdfMoney(limit),
                pdfMoney(spent),
                pdfMoney(limit - spent),
              ];
            })
          : [["Budget data unavailable", "—", "—", "—"]],
        columnStyles: {
          1: { halign: "right", cellWidth: 38 },
          2: { halign: "right", cellWidth: 38 },
          3: { halign: "right", cellWidth: 38 },
        },
      });

      y = (doc.lastAutoTable?.finalY || y + 8) + 9;
      if (y > 245) {
        doc.addPage();
        y = 20;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...ink);
      doc.text("Transaction history", margin, y);
      autoTable(doc, {
        ...tableTheme,
        startY: y + 4,
        head: [["Date", "Description", "Category", "Type", "Amount"]],
        body: reportTransactions.map((item) => [
          new Date(item.transactionDate).toLocaleDateString("en-IN"),
          item.description?.trim() || "No description",
          item.category?.name || "Uncategorized",
          item.type === "INCOME" ? "Income" : "Expense",
          pdfMoney(item.amount),
        ]),
        styles: {
          ...tableTheme.styles,
          fontSize: 8,
          cellPadding: { top: 2.8, right: 2.5, bottom: 2.8, left: 2.5 },
        },
        columnStyles: {
          0: { cellWidth: 25 },
          1: { cellWidth: 58 },
          2: { cellWidth: 42 },
          3: { cellWidth: 22 },
          4: { halign: "right" },
        },
      });

      // Consistent, quiet footer on every page.
      const pageCount = doc.getNumberOfPages();
      for (let page = 1; page <= pageCount; page += 1) {
        doc.setPage(page);
        const pageHeight = doc.internal.pageSize.getHeight();
        doc.setDrawColor(...line);
        doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(...muted);
        doc.text("TrackMySpend • Personal financial overview", margin, pageHeight - 7);
        doc.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 7, {
          align: "right",
        });
      }

      doc.save(`TrackMySpend-Report-${reportMonth}.pdf`);
    } catch (err) {
      setError("Unable to generate the PDF report. Please try again.");
    }
  };

  const clearDateFilters = () => {
    setStartDate("");
    setEndDate("");
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      transactionDate: new Date().toISOString().slice(0, 10),
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEditModal = (transaction) => {
    setEditingId(transaction.id);

    setForm({
      amount: String(transaction.amount),
      type: transaction.type,
      categoryId: transaction.categoryId || "",
      description: transaction.description || "",
      transactionDate: new Date(transaction.transactionDate)
        .toISOString()
        .slice(0, 10),
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleTypeChange = (type) => {
    setForm((previous) => ({
      ...previous,
      type,
      categoryId: "",
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.amount || Number(form.amount) <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    if (!form.transactionDate) {
      setError("Please select a transaction date.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        amount: Number(form.amount),
        type: form.type,
        categoryId: form.categoryId || null,
        description: form.description.trim() || null,
        transactionDate: new Date(
          `${form.transactionDate}T12:00:00`
        ).toISOString(),
      };

      if (editingId) {
        await api.patch(`/transactions/${editingId}`, payload);
        setSuccess("Transaction updated successfully!");
      } else {
        await api.post("/transactions", payload);
        setSuccess("Transaction added successfully!");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      await fetchTransactions();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      await api.delete(`/transactions/${id}`);
      setSuccess("Transaction deleted successfully!");

      await fetchTransactions();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete transaction."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div style={theme.page}>
      <div style={theme.header}>
        <div>
          <button
            onClick={() => navigate("/dashboard")}
            style={{
              border: "none",
              background: "transparent",
              color: "#A9A69C",
              cursor: "pointer",
              display: "flex",
              gap: "7px",
              alignItems: "center",
              marginBottom: "13px",
              padding: 0,
            }}
          >
            <ArrowLeft size={17} />
            Dashboard
          </button>

          <h1 style={{ margin: 0, fontSize: "27px", fontWeight: 650 }}>
            Transactions
          </h1>

          <p style={{ ...theme.muted, marginTop: "7px", marginBottom: 0 }}>
            Manage your income and expenses.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button onClick={handleExportReport} style={theme.secondaryButton}>
            <FileDown size={16} />
            Export PDF
          </button>

          <button style={theme.button} onClick={openAddModal}>
            <Plus size={18} />
            Add Transaction
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: "12px 14px",
            background: "#2A1C1A",
            border: "1px solid #59342D",
            color: "#E6A18E",
            borderRadius: "8px",
            marginBottom: "18px",
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            padding: "12px 14px",
            background: "#20251D",
            border: "1px solid #3B4930",
            color: "#B8C99C",
            borderRadius: "8px",
            marginBottom: "18px",
          }}
        >
          {success}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "15px",
          marginBottom: "22px",
        }}
      >
        <div style={theme.card}>
          <div style={{ ...theme.muted, fontSize: "13px" }}>Total Income</div>
          <h2
            style={{
              color: "#C5A46D",
              margin: "10px 0 5px",
              fontSize: "23px",
              fontWeight: 600,
            }}
          >
            {currency(totalIncome)}
          </h2>
          <ArrowDownRight color="#C5A46D" size={19} />
        </div>

        <div style={theme.card}>
          <div style={{ ...theme.muted, fontSize: "13px" }}>Total Expenses</div>
          <h2
            style={{
              color: "#D58F7C",
              margin: "10px 0 5px",
              fontSize: "23px",
              fontWeight: 600,
            }}
          >
            {currency(totalExpense)}
          </h2>
          <ArrowUpRight color="#D58F7C" size={19} />
        </div>

        <div style={theme.card}>
          <div style={{ ...theme.muted, fontSize: "13px" }}>Net Cash Flow</div>
          <h2
            style={{
              color: totalIncome - totalExpense >= 0 ? "#C5A46D" : "#D58F7C",
              margin: "10px 0 5px",
              fontSize: "23px",
              fontWeight: 600,
            }}
          >
            {currency(totalIncome - totalExpense)}
          </h2>
          <Receipt color="#C5A46D" size={19} />
        </div>
      </div>

      <div style={theme.card}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "20px",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 600 }}>
            All Transactions
          </h3>

          <button
            onClick={fetchTransactions}
            disabled={loading}
            style={theme.secondaryButton}
            title="Refresh transactions"
          >
            <RefreshCw size={16} />
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom: "16px",
          }}
        >
          <div
            style={{
              ...theme.input,
              display: "flex",
              alignItems: "center",
              gap: "9px",
              flex: "1 1 220px",
            }}
          >
            <Search size={17} color="#96958B" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              style={{
                border: "none",
                outline: "none",
                flex: 1,
                minWidth: 0,
                background: "transparent",
                color: "#F3EFE6",
                fontSize: "14px",
              }}
            />
          </div>

          {["ALL", "INCOME", "EXPENSE"].map((type) => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              style={{
                border: "1px solid",
                borderColor: filter === type ? "#8E754B" : "#393A33",
                background: filter === type ? "#30291E" : "#191A17",
                color: filter === type ? "#D8BC8B" : "#A9A69C",
                borderRadius: "8px",
                padding: "10px 15px",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              {type === "ALL"
                ? "All"
                : type === "INCOME"
                  ? "Income"
                  : "Expenses"}
            </button>
          ))}
        </div>

        <div
          style={{
            background: "#151612",
            border: "1px solid #30312B",
            borderRadius: "10px",
            padding: "15px",
            marginBottom: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "13px",
              color: "#C5A46D",
              fontWeight: 600,
              fontSize: "14px",
            }}
          >
            <CalendarDays size={17} />
            Filter by Date
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "end",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: "1 1 180px" }}>
              <label style={theme.label}>From Date</label>
              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => setStartDate(e.target.value)}
                style={theme.input}
              />
            </div>

            <div style={{ flex: "1 1 180px" }}>
              <label style={theme.label}>To Date</label>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                style={theme.input}
              />
            </div>

            <button
              onClick={clearDateFilters}
              disabled={!startDate && !endDate}
              style={{
                ...theme.secondaryButton,
                color: "#D8BC8B",
                borderColor: "#51432D",
                opacity: !startDate && !endDate ? 0.45 : 1,
              }}
            >
              <X size={16} />
              Clear Dates
            </button>
          </div>

          <p
            style={{
              ...theme.muted,
              fontSize: "12px",
              marginBottom: 0,
              marginTop: "11px",
            }}
          >
            {startDate || endDate
              ? `Showing transactions ${
                  startDate ? `from ${startDate}` : "from beginning"
                } ${endDate ? `to ${endDate}` : "onwards"}.`
              : "Select a date range to view transactions from a specific period."}
          </p>
        </div>

        {loading ? (
          <p
            style={{
              textAlign: "center",
              padding: "35px",
              color: "#96958B",
            }}
          >
            Loading transactions...
          </p>
        ) : filteredTransactions.length === 0 ? (
          <div style={{ textAlign: "center", padding: "42px 15px" }}>
            <Receipt size={34} color="#77776D" />
            <h3 style={{ color: "#E7E1D6", fontSize: "16px" }}>
              No transactions found
            </h3>
            <p style={{ color: "#96958B", fontSize: "14px" }}>
              Try changing your search or date filters.
            </p>
            <button style={theme.button} onClick={openAddModal}>
              <Plus size={17} />
              Add Transaction
            </button>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                minWidth: "600px",
              }}
            >
              <thead>
                <tr
                  style={{
                    color: "#96958B",
                    fontSize: "11px",
                    letterSpacing: "0.06em",
                    borderBottom: "1px solid #30312B",
                  }}
                >
                  <th style={{ padding: "12px 8px" }}>DESCRIPTION</th>
                  <th style={{ padding: "12px 8px" }}>DATE</th>
                  <th style={{ padding: "12px 8px" }}>TYPE</th>
                  <th style={{ padding: "12px 8px" }}>AMOUNT</th>
                  <th style={{ padding: "12px 8px" }}>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((transaction) => (
                  <tr
                    key={transaction.id}
                    style={{ borderBottom: "1px solid #292A25" }}
                  >
                    <td style={{ padding: "15px 8px" }}>
                      <strong style={{ color: "#EAE5DB", fontWeight: 550 }}>
                        {transaction.description || "Untitled transaction"}
                      </strong>
                      <div
                        style={{
                          color: "#96958B",
                          fontSize: "12px",
                          marginTop: "5px",
                        }}
                      >
                        {transaction.category?.name || "Uncategorized"}
                      </div>
                    </td>

                    <td style={{ padding: "15px 8px", color: "#A9A69C" }}>
                      {new Date(
                        transaction.transactionDate
                      ).toLocaleDateString("en-IN")}
                    </td>

                    <td style={{ padding: "15px 8px" }}>
                      <span
                        style={{
                          background:
                            transaction.type === "INCOME"
                              ? "#29271F"
                              : "#2A211E",
                          color:
                            transaction.type === "INCOME"
                              ? "#C5A46D"
                              : "#D58F7C",
                          border: `1px solid ${
                            transaction.type === "INCOME"
                              ? "#51432D"
                              : "#55372E"
                          }`,
                          borderRadius: "20px",
                          padding: "5px 9px",
                          fontSize: "11px",
                          fontWeight: 600,
                        }}
                      >
                        {transaction.type}
                      </span>
                    </td>

                    <td
                      style={{
                        padding: "15px 8px",
                        fontWeight: 600,
                        color:
                          transaction.type === "INCOME"
                            ? "#C5A46D"
                            : "#D58F7C",
                      }}
                    >
                      {transaction.type === "INCOME" ? "+" : "-"}
                      {currency(transaction.amount)}
                    </td>

                    <td style={{ padding: "15px 8px" }}>
                      <div style={{ display: "flex", gap: "7px" }}>
                        <button
                          title="Edit"
                          onClick={() => openEditModal(transaction)}
                          style={{
                            border: "1px solid #393A33",
                            background: "#20211D",
                            color: "#C8C2B6",
                            borderRadius: "7px",
                            padding: "7px",
                            cursor: "pointer",
                          }}
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          title="Delete"
                          disabled={deletingId === transaction.id}
                          onClick={() => handleDelete(transaction.id)}
                          style={{
                            border: "1px solid #50332D",
                            background: "#281F1C",
                            color: "#D58F7C",
                            borderRadius: "7px",
                            padding: "7px",
                            cursor: "pointer",
                            opacity: deletingId === transaction.id ? 0.5 : 1,
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) {
              closeModal();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0, 0, 0, 0.72)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "18px",
          }}
        >
          <div
            style={{
              background: "#191A17",
              border: "1px solid #393A33",
              color: "#F3EFE6",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "470px",
              padding: "24px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "21px",
              }}
            >
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>
                {editingId ? "Edit Transaction" : "Add Transaction"}
              </h2>

              <button
                onClick={closeModal}
                disabled={saving}
                style={{
                  border: "1px solid #393A33",
                  background: "#20211D",
                  color: "#C8C2B6",
                  borderRadius: "7px",
                  padding: "6px",
                  cursor: "pointer",
                }}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: "16px" }}>
                <label style={theme.label}>Transaction Type</label>
                <select
                  style={theme.input}
                  value={form.type}
                  onChange={(e) => handleTypeChange(e.target.value)}
                >
                  <option value="EXPENSE">Expense</option>
                  <option value="INCOME">Income</option>
                </select>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={theme.label}>Category</label>
                <select
                  style={theme.input}
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm({ ...form, categoryId: e.target.value })
                  }
                >
                  <option value="">No category</option>
                  {availableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={theme.label}>Amount (₹)</label>
                <input
                  style={theme.input}
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="Enter amount"
                  value={form.amount}
                  onChange={(e) =>
                    setForm({ ...form, amount: e.target.value })
                  }
                />
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={theme.label}>Description</label>
                <input
                  style={theme.input}
                  type="text"
                  maxLength={500}
                  placeholder="e.g. Grocery shopping"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>

              <div style={{ marginBottom: "21px" }}>
                <label style={theme.label}>Transaction Date</label>
                <input
                  style={theme.input}
                  type="date"
                  required
                  value={form.transactionDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      transactionDate: e.target.value,
                    })
                  }
                />
              </div>

              {error && (
                <p style={{ color: "#D58F7C", fontSize: "13px" }}>{error}</p>
              )}

              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  style={{
                    ...theme.secondaryButton,
                    flex: 1,
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    ...theme.button,
                    flex: 1,
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update"
                      : "Save Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Transactions;