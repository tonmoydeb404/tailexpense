// 연령대별 평균 소비지출 (통계청 KOSIS, orgId=101)
//
// 20대·30대는 가계동향조사에 구분이 없어(39세 이하로 묶임) 가계금융복지조사를 쓴다.
//  - 가계동향조사 DT_1L9U108 (분기, 원/월, 12대 분류): 40대 이상
//  - 가계금융복지조사 DT_1HDAAB07 소비지출 + DT_1HDAAA06 가구원수 (연간, 만원/년, 7개 비목): 20대·30대
// 비교 기준(전체 평균)은 항상 같은 조사의 값을 쓴다.

const API_KEY = import.meta.env.VITE_KOSIS_API_KEY;

type Source = "household" | "finance";

export type AgeGroupCode = "Y20" | "Y30" | "G2" | "G3" | "G9" | "G8";

type AgeGroupDef = {
  code: AgeGroupCode;
  label: string;
  source: Source;
  kosisCode: string; // 해당 조사의 연령 분류 코드
};

export const AGE_GROUPS: AgeGroupDef[] = [
  { code: "Y20", label: "20s", source: "finance", kosisCode: "021" },
  { code: "Y30", label: "30s", source: "finance", kosisCode: "022" },
  { code: "G2", label: "40s", source: "household", kosisCode: "G2" },
  { code: "G3", label: "50s", source: "household", kosisCode: "G3" },
  { code: "G9", label: "60s", source: "household", kosisCode: "G9" },
  { code: "G8", label: "70+", source: "household", kosisCode: "G8" },
];

export const AGE_GROUP_OPTIONS = AGE_GROUPS;

const findAgeGroup = (code: string | null | undefined) =>
  AGE_GROUPS.find((g) => g.code === code);

export const ageGroupLabel = (code: string | null | undefined) =>
  findAgeGroup(code)?.label ?? null;

/**
 * 소비지출 12대 분류. `index`(1~12)는 소비자물가지수(DT_1J22001) 대분류
 * A~L 과 같은 순서라서, 카테고리 ↔ KOSIS 매핑 하나로 두 통계를 모두 쓸 수 있다.
 */
export const SPENDING_CATEGORIES = [
  { index: 1, code: "H", cpiCode: "A", name: "Food & Beverages" },
  { index: 2, code: "J", cpiCode: "B", name: "Alcohol & Tobacco" },
  { index: 3, code: "K", cpiCode: "C", name: "Clothing & Footwear" },
  { index: 4, code: "L", cpiCode: "D", name: "Housing & Utilities" },
  { index: 5, code: "M", cpiCode: "E", name: "Household Goods" },
  { index: 6, code: "N", cpiCode: "F", name: "Health" },
  { index: 7, code: "O", cpiCode: "G", name: "Transport" },
  { index: 8, code: "P", cpiCode: "H", name: "Communication" },
  { index: 9, code: "Q", cpiCode: "I", name: "Recreation & Culture" },
  { index: 10, code: "S", cpiCode: "J", name: "Education" },
  { index: 11, code: "T", cpiCode: "K", name: "Dining & Lodging" },
  { index: 12, code: "U", cpiCode: "L", name: "Other Goods & Services" },
] as const;

/** 가계금융복지조사 7개 비목 → 12대 분류(index) 대응 */
const FINANCE_CATEGORIES = [
  { code: "10", name: "Food", spendingIndexes: [1, 11] }, // 외식비 포함
  { code: "20", name: "Housing", spendingIndexes: [4] },
  { code: "30", name: "Education", spendingIndexes: [10] },
  { code: "40", name: "Medical", spendingIndexes: [6] },
  { code: "50", name: "Transport", spendingIndexes: [7] },
  { code: "60", name: "Communication", spendingIndexes: [8] },
  { code: "70", name: "Other", spendingIndexes: [2, 3, 5, 9, 12] },
];

export interface ComparisonCategory {
  key: string;
  name: string;
  /** 대응하는 12대 분류 index. 카테고리 매핑과 연결할 때 사용 */
  spendingIndexes: number[];
  perPerson: number; // 1인당 월평균 (원)
}

export interface GroupSpending {
  householdSize: number; // 평균 가구원수 (명)
  totalPerPerson: number; // 1인당 월평균 소비지출 (원)
  categories: ComparisonCategory[]; // overall 과 같은 순서
}

export interface AgeComparisonData {
  ageCode: AgeGroupCode;
  ageLabel: string;
  group: GroupSpending;
  overall: GroupSpending; // 같은 조사의 전체 평균
  sourceName: string;
  basisLabel: string; // "Q3 2026" | "2025 annual"
  updatedAt: string | null; // 통계청 최종 갱신일
}

// ----------------------------------------------------------------------

async function fetchKosis(params: Record<string, string>) {
  const query = new URLSearchParams({
    method: "getList",
    apiKey: API_KEY,
    orgId: "101",
    format: "json",
    jsonVD: "Y",
    newEstPrdCnt: "1", // 최신 시점
    ...params,
  });
  const response = await fetch(
    `/kosis-api/openapi/Param/statisticsParameterData.do?${query.toString()}`
  );
  if (!response.ok) {
    throw new Error(`KOSIS API request failed (HTTP ${response.status})`);
  }
  const rows: Record<string, string>[] = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Invalid KOSIS API key or parameters.");
  }
  return rows;
}

/** rows → (분류1 코드 → (분류 키 → 값)) */
const toTable = (
  rows: Record<string, string>[],
  rowKey: string,
  colKey: string
) => {
  const table = new Map<string, Map<string, number>>();
  rows.forEach((row) => {
    const value = parseFloat(row.DT);
    if (!row[rowKey] || !row[colKey] || isNaN(value)) return;
    if (!table.has(row[rowKey])) table.set(row[rowKey], new Map());
    table.get(row[rowKey])!.set(row[colKey], value);
  });
  return table;
};

// 가계동향조사: 가구당 월평균 (원), 분기
async function fetchFromHouseholdSurvey(
  ageCode: string
): Promise<Omit<AgeComparisonData, "ageCode" | "ageLabel">> {
  const SIZE = "2";
  const TOTAL = "F";
  const rows = await fetchKosis({
    tblId: "DT_1L9U108",
    itmId: "T110 ", // 전체가구
    objL1: `G0 ${ageCode} `,
    objL2: [SIZE, TOTAL, ...SPENDING_CATEGORIES.map((c) => c.code)].join(" ") + " ",
    prdSe: "Q",
  });
  const table = toTable(rows, "C1", "C2");

  const build = (code: string): GroupSpending => {
    const v = table.get(code);
    if (!v) throw new Error("No statistics for this age group.");
    const size = v.get(SIZE) || 1;
    return {
      householdSize: size,
      totalPerPerson: (v.get(TOTAL) ?? 0) / size,
      categories: SPENDING_CATEGORIES.map((c) => ({
        key: c.code,
        name: c.name,
        spendingIndexes: [c.index],
        perPerson: (v.get(c.code) ?? 0) / size,
      })),
    };
  };

  const period = rows[0].PRD_DE; // 예: 202603
  return {
    group: build(ageCode),
    overall: build("G0"),
    sourceName: "Household Income and Expenditure Survey (nationwide, 1+ person households)",
    basisLabel: `Q${Number(period.slice(4))} ${period.slice(0, 4)}`,
    updatedAt: rows[0].LST_CHN_DE ?? null,
  };
}

// 가계금융복지조사: 가구당 전년도 연간 (만원), 매년 말 발표
async function fetchFromFinanceSurvey(
  ageCode: string
): Promise<Omit<AgeComparisonData, "ageCode" | "ageLabel">> {
  const TOTAL = "00";
  // 가구원수 표는 연령 분류 코드가 다르다 (000→B1600, 021→B1601, 022→B1602)
  const sizeAgeCode: Record<string, string> = {
    "000": "B1600",
    "021": "B1601",
    "022": "B1602",
  };

  const [spendRows, sizeRows] = await Promise.all([
    fetchKosis({
      tblId: "DT_1HDAAB07",
      itmId: "T00 ", // 평균
      objL1: `000 ${ageCode} `,
      objL2: [TOTAL, ...FINANCE_CATEGORIES.map((c) => c.code)].join(" ") + " ",
      prdSe: "Y",
    }),
    fetchKosis({
      tblId: "DT_1HDAAA06",
      itmId: "T01 ", // 전가구 평균
      objL1: "A0100 ",
      objL2: `B1600 ${sizeAgeCode[ageCode]} `,
      objL3: "C02 ", // 가구원수
      prdSe: "Y",
    }),
  ]);

  const spend = toTable(spendRows, "C1", "C2");
  const sizes = new Map(sizeRows.map((r) => [r.C2, parseFloat(r.DT)]));
  const monthlyWon = (manwonPerYear: number) => (manwonPerYear * 10000) / 12;

  const build = (code: string): GroupSpending => {
    const v = spend.get(code);
    if (!v) throw new Error("No statistics for this age group.");
    const size = sizes.get(sizeAgeCode[code]) || 1;
    return {
      householdSize: size,
      totalPerPerson: monthlyWon(v.get(TOTAL) ?? 0) / size,
      categories: FINANCE_CATEGORIES.map((c) => ({
        key: c.code,
        name: c.name,
        spendingIndexes: c.spendingIndexes,
        perPerson: monthlyWon(v.get(c.code) ?? 0) / size,
      })),
    };
  };

  // 조사연도(PRD_DE)의 소비지출 값은 '전년도' 1년치
  const spendingYear = Number(spendRows[0].PRD_DE) - 1;
  return {
    group: build(ageCode),
    overall: build("000"),
    sourceName: "Survey of Household Finances and Living Conditions (annual spending converted to monthly)",
    basisLabel: `${spendingYear} annual`,
    updatedAt: spendRows[0].LST_CHN_DE ?? null,
  };
}

export async function fetchAgeComparison(
  ageCode: string
): Promise<AgeComparisonData> {
  const def = findAgeGroup(ageCode);
  if (!def) throw new Error("Unknown age group.");

  const data =
    def.source === "finance"
      ? await fetchFromFinanceSurvey(def.kosisCode)
      : await fetchFromHouseholdSurvey(def.kosisCode);

  return { ageCode: def.code, ageLabel: def.label, ...data };
}
