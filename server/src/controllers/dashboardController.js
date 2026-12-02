import { getDashboardSummary } from "../services/dashboardService.js";
import { getMonthlyComparison } from "../services/monthlyComparisonService.js";

export const getDashboard = async (req, res) => {
  const summary = await getDashboardSummary(req.user.id);

  res.status(200).json({
    success: true,
    message: "Dashboard summary fetched successfully",
    data: summary,
  });
};

export const getMonthlyComparisonData = async (req, res) => {
  const { firstMonth, secondMonth } = req.query;

  const comparison = await getMonthlyComparison(
    req.user.id,
    firstMonth,
    secondMonth
  );

  res.status(200).json({
    success: true,
    message: "Monthly comparison fetched successfully",
    data: comparison,
  });
};