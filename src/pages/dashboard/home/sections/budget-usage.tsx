import { Bar, BarChart, CartesianGrid, Cell, XAxis } from "recharts";

import { Card, CardContent } from "~/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "~/components/ui/chart";
import { useAppContext } from "~/contexts/app";
import { useYearlyStats } from "~/db/hooks";
import { BUDGET_LEVEL_COLOR, getBudgetLevel } from "~/utils/budget-alert";

const chartConfig: ChartConfig = {
  budget: {
    label: "Budget",
    color: "var(--chart-3)",
  },
  expense: {
    label: "Expense",
    color: "var(--chart-2)",
  },
};

const BudgetUsage = () => {
  const { date } = useAppContext();
  const { data } = useYearlyStats(new Date(date).getFullYear());

  const report = data?.monthlyBreakdown
    ? data.monthlyBreakdown.map((item) => ({
        month: item.month,
        budget: item.budgets / 100,
        expense: item.expenses / 100,
        // 예산 소진율에 따라 지출 막대 색상 결정 (80% 주황, 100% 빨강)
        level: getBudgetLevel(
          item.budgets > 0 ? (item.expenses / item.budgets) * 100 : 0
        ),
      }))
    : [];

  return (
    <div>
      <h3 className="text-sm uppercase mb-3 font-medium text-muted-foreground">
        Budget Usage
      </h3>
      <Card>
        <CardContent className="py-5 px-2 sm:px-4">
          <ChartContainer config={chartConfig} className="max-h-[400px] w-full">
            <BarChart accessibilityLayer data={report}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="month"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
                tickFormatter={(value) => value.slice(0, 3)}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dashed" />}
              />
              <Bar dataKey="budget" fill="var(--color-budget)" radius={4} />
              <Bar dataKey="expense" fill="var(--color-expense)" radius={4}>
                {report.map((entry) => (
                  <Cell key={entry.month} fill={BUDGET_LEVEL_COLOR[entry.level]} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default BudgetUsage;
