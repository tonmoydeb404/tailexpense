import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchConsumerPriceIndex, type CpiCategoryData } from "~/api/kosis-api";
import { getCategories } from "~/db/services/category";
import { getExpenses } from "~/db/services/expense";
import { resolveKosisCode } from "~/utils/cpi-category-mapping";

interface ChartRow {
  category: string;
  cpiName: string;
  cpiRate: number;
  lastMonth: number;        // 지난달 기본 지출 (회색)
  inflationPart: number;    // 물가 상승 탓 증가분 (노란색)
  overspendingPart: number; // 순수 과소비 증가분 (빨간색)
  thisMonthTotal: number;   // 이번 달 실제 총 지출
}

export function CpiComparisonChart({ selectedDate }: { selectedDate?: Date }) {
  const [chartData, setChartData] = useState<ChartRow[]>([]);
  const [periodLabel, setPeriodLabel] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);

  // 객체 참조가 아닌 "연-월" 문자열로 고정해서 무한 리렌더링 방지
  const targetDate = selectedDate ?? new Date();
  const year = targetDate.getFullYear();
  const month = targetDate.getMonth();
  const monthKey = `${year}-${month}`;

  useEffect(() => {
    const loadComparisonData = async () => {
      setLoading(true);
      try {
        const thisStart = new Date(year, month, 1, 0, 0, 0, 0).toISOString();
        const thisEnd = new Date(year, month + 1, 0, 23, 59, 59, 999).toISOString();
        const lastStart = new Date(year, month - 1, 1, 0, 0, 0, 0).toISOString();
        const lastEnd = new Date(year, month, 0, 23, 59, 59, 999).toISOString();

        const [cpiList, categories, thisExpenses, lastExpenses] = await Promise.all([
          fetchConsumerPriceIndex(),
          getCategories(),
          getExpenses(thisStart, thisEnd),
          getExpenses(lastStart, lastEnd),
        ]);

        if (cpiList.length > 0) {
          const p = cpiList[0].latestPeriod;
          setPeriodLabel(`${p.slice(0, 4)}.${p.slice(4)}`);
        }

        const cpiMap = new Map<string, CpiCategoryData>();
        cpiList.forEach((item) => cpiMap.set(item.categoryCode, item));

        // 카테고리 ID -> 이름 매핑 (ICategory 필드명이 title 또는 name일 수 있음)
        const catMap = new Map<string, string>();
        categories.forEach((c: any) => {
          const id = c.id ?? c._id;
          const label = c.title || c.name || c.label;
          if (id !== undefined && label) {
            catMap.set(String(id), label);
          }
        });

        // IExpense 구조에 맞게 카테고리명 안전하게 추출
        const extractCategoryName = (expense: any): string => {
          if (expense.category && typeof expense.category === "object") {
            return expense.category.title || expense.category.name || "미분류";
          }
          if (typeof expense.category === "string") {
            return catMap.get(expense.category) || expense.category;
          }
          if (expense.categoryId !== undefined) {
            return catMap.get(String(expense.categoryId)) || "미분류";
          }
          return "미분류";
        };

        const thisSumByCat = new Map<string, number>();
        const lastSumByCat = new Map<string, number>();

        thisExpenses.forEach((e: any) => {
          const catName = extractCategoryName(e);
          thisSumByCat.set(catName, (thisSumByCat.get(catName) || 0) + e.amount / 100);
        });

        lastExpenses.forEach((e: any) => {
          const catName = extractCategoryName(e);
          lastSumByCat.set(catName, (lastSumByCat.get(catName) || 0) + e.amount / 100);
        });

        const allCatNames = Array.from(new Set([...thisSumByCat.keys(), ...lastSumByCat.keys()]));

        const rows: ChartRow[] = allCatNames.map((catName) => {
          const lastVal = Math.round(lastSumByCat.get(catName) || 0);
          const thisVal = Math.round(thisSumByCat.get(catName) || 0);
          const kosisCode = resolveKosisCode(catName);
          const cpiInfo = cpiMap.get(kosisCode) || cpiMap.get("0");
          const rate = cpiInfo ? cpiInfo.momRate : 0;

          const inflationCost = lastVal > 0 && rate > 0 ? Math.round(lastVal * (rate / 100)) : 0;
          const expectedLimit = lastVal + inflationCost;
          const overspend = thisVal > expectedLimit ? thisVal - expectedLimit : 0;

          return {
            category: catName,
            cpiName: cpiInfo?.categoryName || "총지수",
            cpiRate: rate,
            lastMonth: lastVal,
            inflationPart: inflationCost,
            overspendingPart: overspend,
            thisMonthTotal: thisVal,
          };
        });

        setChartData(rows);
      } catch (err) {
        console.error("물가 비교 차트 데이터 생성 실패:", err);
      } finally {
        setLoading(false);
      }
    };

    loadComparisonData();
  }, [monthKey]);

  const worstCategory = [...chartData]
    .filter((d) => d.overspendingPart > 0)
    .sort((a, b) => b.overspendingPart - a.overspendingPart)[0];

  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">물가 상승 탓 vs 내 순수 과소비 분석</h3>
          <p className="text-xs text-muted-foreground">
            지난달 지출에 국가 물가 상승률을 반영한 적정선과 이번 달 실제 지출을 비교합니다.
          </p>
        </div>
        {periodLabel && (
          <span className="text-xs rounded-md bg-muted px-2.5 py-1 text-muted-foreground self-start">
            출처: 통계청 KOSIS ({periodLabel} 기준)
          </span>
        )}
      </div>

      {!loading && chartData.length > 0 && (
        <div
          className={`rounded-lg p-3 text-xs font-medium ${
            worstCategory
              ? "bg-red-500/10 text-red-600 border border-red-500/20"
              : "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
          }`}
        >
          {worstCategory ? (
            <>
              🚨 <strong>[{worstCategory.category}]</strong> 항목에서 물가 상승분(
              {worstCategory.inflationPart.toLocaleString()}원)을 제외하고도{" "}
              <strong>{worstCategory.overspendingPart.toLocaleString()}원을 더 소비</strong>했습니다. 이번 주는 이 항목 지출을 줄여보세요!
            </>
          ) : (
            <>
              ✅ 모든 카테고리에서 물가 상승률 이내로 소비를 안정적으로 방어하고 있습니다!
            </>
          )}
        </div>
      )}

      {loading ? (
        <div className="h-64 flex items-center justify-center text-xs text-muted-foreground">
          소비자물가지수와 내 지출 내역을 분석하는 중...
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-xs text-muted-foreground">
          비교할 지출 내역이 없습니다. 지출을 등록하면 물가 대비 분석 차트가 표시됩니다.
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
              <XAxis dataKey="category" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${Number(v).toLocaleString()}원`} />
              <Tooltip
                formatter={(value: any, name: any) => [`${Number(value).toLocaleString()}원`, String(name)]}
                labelFormatter={(label) => {
                  const item = chartData.find((d) => d.category === label);
                  return item
                    ? `${label} (연동 물가: ${item.cpiName} ${item.cpiRate > 0 ? `+${item.cpiRate}%` : `${item.cpiRate}%`})`
                    : String(label);
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="lastMonth" name="지난달 기본 지출" stackId="a" fill="#94a3b8" />
              <Bar dataKey="inflationPart" name="물가 상승 탓 (불가피)" stackId="a" fill="#f59e0b" />
              <Bar
                dataKey="overspendingPart"
                name="순수 과소비 (줄여야 할 금액)"
                stackId="a"
                fill="#ef4444"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}