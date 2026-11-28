const BASE_URL = "https://apis.data.go.kr/B551919/ProductPriceInfoService";
const API_KEY = import.meta.env.VITE_PRICE_API_KEY;
const INSPECT_DAY = "20220805";
const SAMPLE_STORE_IDS = ["697", "105", "115", "205", "305"];

export interface ProductInfo {
  goodId: string;
  goodName: string;
}

// 1. 실제 가격 데이터가 존재하는 생필품 목록만 조회
export async function fetchProductList(): Promise<ProductInfo[]> {
  // 1) 전체 상품명 매핑 가져오기
  const infoUrl = `${BASE_URL}/getProductInfoSvc.do?ServiceKey=${API_KEY}`;
  const infoRes = await fetch(infoUrl);
  if (!infoRes.ok) {
    throw new Error(`상품 목록 조회 실패 (HTTP ${infoRes.status})`);
  }
  const infoXml = new DOMParser().parseFromString(await infoRes.text(), "text/xml");
  const nameMap = new Map<string, string>();
  Array.from(infoXml.querySelectorAll("item")).forEach((item) => {
    const id = item.querySelector("goodId")?.textContent?.trim() || "";
    const name = item.querySelector("goodName")?.textContent?.trim() || "";
    if (id && name) nameMap.set(id, name);
  });

  // 2) 기준 매장(697)의 20220805 실제 가격 데이터에서 유효한 goodId만 추출
  const priceUrl = `${BASE_URL}/getProductPriceInfoSvc?serviceKey=${API_KEY}&goodInspectDay=${INSPECT_DAY}&entpId=697`;
  const priceRes = await fetch(priceUrl);
  if (priceRes.ok) {
    const priceXml = new DOMParser().parseFromString(await priceRes.text(), "text/xml");
    const validIds = Array.from(priceXml.querySelectorAll("goodId"))
      .map((el) => el.textContent?.trim() || "")
      .filter((id) => id && nameMap.has(id));

    const uniqueValidIds = Array.from(new Set(validIds));
    if (uniqueValidIds.length > 0) {
      return uniqueValidIds.map((id) => ({
        goodId: id,
        goodName: nameMap.get(id)!,
      }));
    }
  }

  // 폴백: 전체 목록 반환
  return Array.from(nameMap.entries()).map(([goodId, goodName]) => ({
    goodId,
    goodName,
  }));
}

// 2. 선택한 생필품의 여러 매장 실제 평균 가격 조회
export async function fetchAverageProductPrice(
  _inspectDay: string,
  goodId: string
): Promise<{ avgPrice: number; sampleCount: number }> {
  const requests = SAMPLE_STORE_IDS.map(async (entpId) => {
    const url = `${BASE_URL}/getProductPriceInfoSvc?serviceKey=${API_KEY}&goodInspectDay=${INSPECT_DAY}&entpId=${entpId}&goodId=${goodId}`;
    const res = await fetch(url);
    if (!res.ok) return 0;

    const xmlDoc = new DOMParser().parseFromString(await res.text(), "text/xml");
    return Number(xmlDoc.querySelector("goodPrice")?.textContent || 0);
  });

  const results = await Promise.all(requests);
  const validPrices = results.filter((price) => price > 0);

  if (validPrices.length > 0) {
    const sum = validPrices.reduce((acc, cur) => acc + cur, 0);
    return {
      avgPrice: Math.round(sum / validPrices.length),
      sampleCount: validPrices.length,
    };
  }

  return { avgPrice: 0, sampleCount: 0 };
}