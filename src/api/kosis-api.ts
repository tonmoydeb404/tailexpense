const API_KEY = import.meta.env.VITE_KOSIS_API_KEY;

export interface CpiCategoryData {
  categoryCode: string; // C2 (0: 총지수, A: 식료품, G: 교통, K: 음식·숙박 등)
  categoryName: string; // C2_NM (품목 분류명)
  latestPeriod: string; // PRD_DE (최신 기준월, 예: 202610)
  latestIndex: number;  // 최신 물가지수 (DT)
  momRate: number;      // 전월 대비 물가 변동률 (%)
  yoyRate: number;      // 전년 동월(12개월 전) 대비 물가 변동률 (%)
}

export async function fetchConsumerPriceIndex(): Promise<CpiCategoryData[]> {
  const params = new URLSearchParams({
    method: "getList",
    apiKey: API_KEY,
    itmId: "T ",
    objL1: "T10 ",
    objL2: "0 A B C D E F G H I J K L ",
    format: "json",
    jsonVD: "Y",
    prdSe: "M",
    newEstPrdCnt: "13", // 전년 동월 비교를 위해 최근 13개월 조회
    outputFields: "OBJ_ID NM UNIT_NM PRD_DE LST_CHN_DE ",
    orgId: "101",
    tblId: "DT_1J22001",
  });

  const response = await fetch(`/kosis-api/openapi/Param/statisticsParameterData.do?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`KOSIS API 호출 실패 (HTTP ${response.status})`);
  }

  const rawData: Record<string, string>[] = await response.json();

  if (!Array.isArray(rawData)) {
    throw new Error("KOSIS API 인증키 또는 파라미터 오류입니다.");
  }

  const grouped = new Map<string, { name: string; records: { period: string; value: number }[] }>();

  rawData.forEach((item) => {
    const code = item.C2 || item.OBJ_ID;
    const name = item.C2_NM || item.NM;
    const period = item.PRD_DE;
    const value = parseFloat(item.DT);

    if (!code || !period || isNaN(value)) return;

    if (!grouped.has(code)) {
      grouped.set(code, { name, records: [] });
    }
    grouped.get(code)!.records.push({ period, value });
  });

  const result: CpiCategoryData[] = [];
  grouped.forEach(({ name, records }, code) => {
    records.sort((a, b) => b.period.localeCompare(a.period));
    const latest = records[0];
    const prevMonth = records[1] ?? latest;
    const prevYear = records[records.length - 1] ?? latest;

    const momRate = prevMonth.value !== 0 ? ((latest.value - prevMonth.value) / prevMonth.value) * 100 : 0;
    const yoyRate = prevYear.value !== 0 ? ((latest.value - prevYear.value) / prevYear.value) * 100 : 0;

    result.push({
      categoryCode: code,
      categoryName: name,
      latestPeriod: latest.period,
      latestIndex: latest.value,
      momRate: Number(momRate.toFixed(2)),
      yoyRate: Number(yoyRate.toFixed(2)),
    });
  });

  return result;
}