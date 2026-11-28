const BASE_URL = "https://apis.data.go.kr/B551919/ProductPriceInfoService";
const API_KEY = import.meta.env.VITE_PRICE_API_KEY;

export interface ProductInfo {
  goodId: string;
  goodName: string;
}

export interface ProductPriceItem {
  goodId: string;
  goodPrice: number;
  entpId: string;
  inspectDay: string;
}

// 1. 생필품 상품 목록 조회 (/getProductInfoSvc.do)
export async function fetchProductList(): Promise<ProductInfo[]> {
  const url = `${BASE_URL}/getProductInfoSvc.do?ServiceKey=${API_KEY}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`상품 목록 조회 실패 (HTTP ${response.status})`);
  }

  const xmlText = await response.text();
  const xmlDoc = new DOMParser().parseFromString(xmlText, "text/xml");

  const items = Array.from(xmlDoc.querySelectorAll("item"));
  return items.map((item) => ({
    goodId: item.querySelector("goodId")?.textContent || "",
    goodName: item.querySelector("goodName")?.textContent || "",
  }));
}

const RECENT_INSPECT_DAYS = [
  "20220805",
  "20261127",
  "20261120",
];

// 2. 특정 조사일의 생필품 평균 가격 조회
export async function fetchAverageProductPrice(
  inspectDay: string,
  goodId: string
): Promise<{ avgPrice: number; sampleCount: number; usedDay?: string }> {
  const daysToTry = Array.from(new Set(["20220805", inspectDay, ...RECENT_INSPECT_DAYS]));

  for (const day of daysToTry) {
    const url = `${BASE_URL}/getProductPriceInfoSvc?serviceKey=${API_KEY}&goodInspectDay=${day}&goodId=${goodId}`;
    const response = await fetch(url);
    if (!response.ok) continue;

    const xmlText = await response.text();
    const xmlDoc = new DOMParser().parseFromString(xmlText, "text/xml");

    const items = Array.from(xmlDoc.querySelectorAll("item"));
    const prices = items
      .map((item) => Number(item.querySelector("goodPrice")?.textContent || 0))
      .filter((price) => price > 0);

    if (prices.length > 0) {
      const sum = prices.reduce((acc, cur) => acc + cur, 0);
      return {
        avgPrice: Math.round(sum / prices.length),
        sampleCount: prices.length,
        usedDay: day,
      };
    }
  }

  return { avgPrice: 0, sampleCount: 0 };
}