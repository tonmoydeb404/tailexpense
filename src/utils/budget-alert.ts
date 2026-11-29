import { toast } from "sonner";
import { getBudgets } from "~/db/services/budget";
import { getExpenses } from "~/db/services/expense";

export const BUDGET_WARNING_RATE = 80;
export const BUDGET_DANGER_RATE = 100;

export type BudgetLevel = "safe" | "warning" | "danger";

export const getBudgetLevel = (usageRate: number): BudgetLevel => {
  if (usageRate >= BUDGET_DANGER_RATE) return "danger";
  if (usageRate >= BUDGET_WARNING_RATE) return "warning";
  return "safe";
};

export const BUDGET_LEVEL_COLOR: Record<BudgetLevel, string> = {
  safe: "var(--chart-2)",
  warning: "#f59e0b", 
  danger: "var(--destructive)",
};

const getMonthRange = (targetDate: Date) => {
  const start = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
  const end = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  );
  return { start: start.toISOString(), end: end.toISOString() };
};

export const checkBudgetThreshold = async (date: Date) => {
  try {
    const { start, end } = getMonthRange(date);
    const [budgets, expenses] = await Promise.all([
      getBudgets(start, end),
      getExpenses(start, end),
    ]);

    const totalBudget = budgets.reduce((sum, b) => sum + b.amount, 0);
    if (totalBudget <= 0) return;

    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const usageRate = (totalSpent / totalBudget) * 100;
    const level = getBudgetLevel(usageRate);

    if (level === "danger") {
      const overAmount = ((totalSpent - totalBudget) / 100).toLocaleString();
      toast.error(
        `예산 초과 경고! 이번 달 예산의 ${usageRate.toFixed(1)}%를 사용했습니다. (초과 금액: ${overAmount})`,
        { duration: 5000 }
      );
    } else if (level === "warning") {
      toast.warning(
        `예산 주의 알림! 이번 달 예산의 ${usageRate.toFixed(1)}%에 도달했습니다.`,
        { duration: 4000 }
      );
    }
  } catch (err) {
    console.error("예산 임계치 확인 중 오류 발생:", err);
  }
};
