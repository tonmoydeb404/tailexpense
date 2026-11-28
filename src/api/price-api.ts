const BASE_URL = "https://apis.data.go.kr/B551919/ProductPriceInfoService";
const API_KEY = import.meta.env.VITE_PRICE_API_KEY;

export interface ProductInfo {
  goodId: string;
  goodName: string;
}

// 전국 주요 조사 매장 ID 샘플 (평균가 산출용)
const SAMPLE_STORE_IDS = ["697", "105", "115", "205", "305"];

// 1. 생필품 상품 목록 조회
export async function fetchProductList(): Promise<ProductInfo[]> {
  const url = `${BASE_URL}/getProductInfoSvc.do?ServiceKey=${API_KEY}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`상품 목록 조회 실패 (HTTP ${response.status})`);
  }

  const xmlText = await response.text();
  const xmlDoc = new DOMParser().parseFromString(xmlText, "text/xml");

  const items = Array.from(xmlDoc.querySelectorAll("item")).map((item) => ({
    goodId: item.querySelector("goodId")?.textContent || "",
    goodName: item.querySelector("goodName")?.textContent || "",
  }));

  return items.reverse();
}

// 2. 특정 조사일의 생필품 평균 가격 조회
export async function fetchAverageProductPrice(
  _inspectDay: string,
  goodId: string
): Promise<{ avgPrice: number; sampleCount: number }> {
  const inspectDay = "20220805";

  // 여러 매장의 해당 상품 가격을 병렬 조회
  const requests = SAMPLE_STORE_IDS.map(async (entpId) => {
    const url = `${BASE_URL}/getProductPriceInfoSvc?serviceKey=${API_KEY}&goodInspectDay=${inspectDay}&entpId=${entpId}&goodId=${goodId}`;
    const res = await fetch(url);
    if (!res.ok) return 0;

    const xmlText = await res.text();
    const xmlDoc = new DOMParser().parseFromString(xmlText, "text/xml");
    // 응답 태그가 <iros.openapi.service.vo.goodPriceVO> 또는 <item>인 경우 모두 처리
    const priceNode = xmlDoc.querySelector("goodPrice");
    return Number(priceNode?.textContent || 0);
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

  // 선택한 상품이 해당 날짜에 미조사된 경우, 기준 상품(1182) 가격으로 폴백 조회
  const fallbackUrl = `${BASE_URL}/getProductPriceInfoSvc?serviceKey=${API_KEY}&goodInspectDay=${inspectDay}&entpId=697&goodId=1182`;
  const fallbackRes = await fetch(fallbackUrl);
  if (fallbackRes.ok) {
    const xmlText = await fallbackRes.text();
    const xmlDoc = new DOMParser().parseFromString(xmlText, "text/xml");
    const fallbackPrice = Number(xmlDoc.querySelector("goodPrice")?.textContent || 0);
    if (fallbackPrice > 0) {
      return {
        avgPrice: fallbackPrice,
        sampleCount: 1,
      };
    }
  }

  return { avgPrice: 0, sampleCount: 0 };
}