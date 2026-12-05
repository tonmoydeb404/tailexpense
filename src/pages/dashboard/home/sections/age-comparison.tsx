import { format } from "date-fns";
import { Users } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import useSWR from "swr";

import { ageGroupLabel, fetchAgeComparison } from "~/api/kosis-household-api";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "~/components/ui/chart";
import { Skeleton } from "~/components/ui/skeleton";
import { useAppContext } from "~/contexts/app";
import { useCategoryStats } from "~/db/hooks";
import { paths } from "~/router/config";
import { formatCurrency } from "~/utils/currency";

const won = (v: number) =>
  formatCurrency(v, "KRW", { maximumFractionDigits: 0 });
const compact = (v: number) =>
  formatCurrency(v, "KRW", { notation: "compact", maximumFractionDigits: 1 });

const totalConfig = {
  amount: { label: "Monthly spending (per person)", color: "var(--chart-1)" },
} satisfies ChartConfig;

const categoryConfig = {
  mine: { label: "My age group", color: "var(--chart-1)" },
  all: { label: "All ages", color: "var(--chart-4)" },
} satisfies ChartConfig;

const AgeComparison = () => {
  const { ageGroup, currency, date } = useAppContext();
  const groupName = ageGroupLabel(ageGroup);
  const { data: stats, error, isLoading } = useSWR(
    groupName ? ["kosis-age-comparison", ageGroup] : null,
    () => fetchAgeComparison(ageGroup!),
    { revalidateOnFocus: false, dedupingInterval: 60 * 60 * 1000 }
  );
  const { data: categoryStats } = useCategoryStats(date);

  const myTotal = useMemo(
    () =>
      (categoryStats ?? []).reduce((acc, item) => acc + item.total, 0) / 100,
    [categoryStats]
  );

  const group = stats?.group;
  const overall = stats?.overall;

  const totalData = useMemo(() => {
    if (!group || !overall) return [];
    return [
      { name: "Me (this month)", amount: Math.round(myTotal) },
      { name: groupName ? `Avg. ${groupName}` : "My age group", amount: Math.round(group.totalPerPerson) },
      { name: "All ages", amount: Math.round(overall.totalPerPerson) },
    ];
  }, [group, overall, myTotal, groupName]);

  const categoryData = useMemo(() => {
    if (!group || !overall) return [];
    return group.categories.map((c, i) => ({
      name: c.name,
      mine: Math.round(c.perPerson),
      all: Math.round(overall.categories[i].perPerson),
      spendingIndexes: c.spendingIndexes,
    }));
  }, [group, overall]);

  const diffRate =
    group && group.totalPerPerson > 0 && myTotal > 0
      ? ((myTotal - group.totalPerPerson) / group.totalPerPerson) * 100
      : null;

  return (
    <div className="mt-10">
      <Card>
        <CardHeader className="flex gap-2 sm:items-center border-b py-5 sm:flex-row px-4 sm:px-5">
          <div className="grid flex-1 gap-1 text-left">
            <CardTitle>Peer Comparison</CardTitle>
            <CardDescription>
              {groupName
                ? `Your monthly spending vs. people in their ${groupName}`
                : "Average monthly spending by age group"}
            </CardDescription>
          </div>
          {stats && (
            <Badge variant="secondary" className="self-start sm:self-center">
              {stats.basisLabel}
            </Badge>
          )}
        </CardHeader>

        <CardContent className="pt-6 px-4 sm:px-5 space-y-6">
          {isLoading && <Skeleton className="h-48" />}

          {error && (
            <p className="text-sm text-destructive">
              Couldn’t load statistics. Please try again later.
            </p>
          )}

          {!groupName && (
            <div className="flex flex-col items-center gap-3 py-6 text-center text-sm text-muted-foreground">
              <Users />
              <p>Set your age group in Settings to compare your spending with your peers.</p>
              <Button asChild size="sm" variant="secondary">
                <Link to={paths.dashboard.settings}>Set age group</Link>
              </Button>
            </div>
          )}

          {group && overall && (
            <>
              {currency !== "KRW" && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Statistics are in Korean won (KRW). Your currency is{" "}
                  {currency ?? "not set"}, so your amounts are compared without
                  conversion.
                </p>
              )}

              <div>
                <p className="text-sm mb-2">
                  You spent{" "}
                  <span className="font-semibold">{won(myTotal)}</span>
                  {diffRate !== null && (
                    <>
                      {" "}
                      this month,{" "}
                      <span
                        className={
                          diffRate > 0
                            ? "font-semibold text-red-600 dark:text-red-400"
                            : "font-semibold text-green-700 dark:text-green-400"
                        }
                      >
                        {Math.abs(diffRate).toFixed(0)}%{" "}
                        {diffRate > 0 ? "more" : "less"}
                      </span>{" "}
                      than the average for your {groupName}
                    </>
                  )}
                  {myTotal === 0 && (
                    <span className="text-muted-foreground">
                      {" "}
                      this month. No expenses recorded yet.
                    </span>
                  )}
                </p>
                <ChartContainer config={totalConfig} className="h-[160px] w-full">
                  <BarChart
                    data={totalData}
                    layout="vertical"
                    margin={{ left: 8, right: 56 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip
                      cursor={false}
                      content={
                        <ChartTooltipContent
                          formatter={(value) => won(Number(value))}
                        />
                      }
                    />
                    <Bar dataKey="amount" fill="var(--color-amount)" radius={4}>
                      <LabelList
                        dataKey="amount"
                        position="right"
                        className="fill-foreground"
                        fontSize={12}
                        formatter={(v: number) => compact(v)}
                      />
                    </Bar>
                  </BarChart>
                </ChartContainer>
              </div>

              <div>
                <p className="text-sm mb-2">
                  Monthly spending per person by category ({groupName} vs. all ages)
                </p>
                <ChartContainer
                  config={categoryConfig}
                  className="w-full aspect-auto"
                  style={{ height: categoryData.length * 44 + 48 }}
                >
                  <BarChart
                    data={categoryData}
                    layout="vertical"
                    margin={{ left: 0, right: 8 }}
                    barGap={2}
                  >
                    <CartesianGrid horizontal={false} />
                    <XAxis
                      type="number"
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={compact}
                      fontSize={11}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      interval={0}
                      width={130}
                      fontSize={11}
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value, name) => (
                            <span>
                              {categoryConfig[name as keyof typeof categoryConfig]?.label}{" "}
                              <b>{won(Number(value))}</b>
                            </span>
                          )}
                        />
                      }
                    />
                    <ChartLegend content={<ChartLegendContent />} verticalAlign="top" />
                    <Bar dataKey="mine" fill="var(--color-mine)" radius={3} barSize={12} />
                    <Bar dataKey="all" fill="var(--color-all)" radius={3} barSize={12} />
                  </BarChart>
                </ChartContainer>
                {/* TODO: 카테고리 ↔ KOSIS 매핑이 추가되면 spendingIndexes 로 내 카테고리 지출을 합산해 막대 추가 */}
                <p className="text-xs text-muted-foreground">
                  Your own spending per category will appear here once category linking is added.
                </p>
              </div>
            </>
          )}
          {stats && (
            <p className="text-xs text-muted-foreground border-t pt-4">
              Source: Statistics Korea, {stats.sourceName}. Household spending
              is divided by average household size to get a per-person amount.
              {stats.updatedAt &&
                ` Last updated ${format(stats.updatedAt, "MMM d, yyyy")}.`}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AgeComparison;
