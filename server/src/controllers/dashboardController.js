import { getDashboardSummary } from "../services/dashboardService.js";
import { getMonthlyComparison } from "../services/monthlyComparisonService.js";
import { getAthenaSpendingAnalysis } from "../services/athenaAnalysisService.js";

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

export const getAthenaAnalysis = async (req, res) => {
  const analysis = await getAthenaSpendingAnalysis(req.user.id);

  res.status(200).json({
    success: true,
    message: "Athena spending analysis fetched successfully",
    data: analysis,
  });
};