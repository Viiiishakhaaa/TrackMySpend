import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";
import api from "./services/api";

import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Categories from "./pages/Categories";
import Budgets from "./pages/Budgets";
import SavingsGoals from "./pages/SavingsGoals";
import RecurringTransactions from "./pages/RecurringTransactions";
import MonthlyComparison from "./pages/MonthlyComparison";
import AthenaAnalysis from "./pages/AthenaAnalysis";

import Login from "./pages/Login";
import Register from "./pages/Register";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="auth-loading">Loading TrackMySpend...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function RecurringTransactionCatchUp() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading || !user) return;

    api.post("/recurring-transactions/process-due").catch((error) => {
      console.error("Could not process due recurring transactions:", error);
    });
  }, [user, loading]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <RecurringTransactionCatchUp />

      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/athena-analysis"
          element={
            <ProtectedRoute>
              <AthenaAnalysis />
            </ProtectedRoute>
          }
        />

        <Route
          path="/monthly-comparison"
          element={
            <ProtectedRoute>
              <MonthlyComparison />
            </ProtectedRoute>
          }
        />

        <Route
          path="/transactions"
          element={
            <ProtectedRoute>
              <Transactions />
            </ProtectedRoute>
          }
        />

        <Route
          path="/categories"
          element={
            <ProtectedRoute>
              <Categories />
            </ProtectedRoute>
          }
        />

        <Route
          path="/budgets"
          element={
            <ProtectedRoute>
              <Budgets />
            </ProtectedRoute>
          }
        />

        <Route
          path="/savings-goals"
          element={
            <ProtectedRoute>
              <SavingsGoals />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recurring-transactions"
          element={
            <ProtectedRoute>
              <RecurringTransactions />
            </ProtectedRoute>
          }
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;