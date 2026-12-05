export const KOSIS_CPI_CATEGORIES = [
  { code: "0", label: "총지수 (전체 평균 물가)" },
  { code: "A", label: "01 식료품 및 비주류음료" },
  { code: "B", label: "02 주류 및 담배" },
  { code: "C", label: "03 의류 및 신발" },
  { code: "D", label: "04 주택·수도·전기 및 연료" },
  { code: "E", label: "05 가정용품 및 가사서비스" },
  { code: "F", label: "06 보건 (의료·약국)" },
  { code: "G", label: "07 교통" },
  { code: "H", label: "08 통신" },
  { code: "I", label: "09 오락 및 문화" },
  { code: "J", label: "10 교육" },
  { code: "K", label: "11 음식 및 숙박 (외식·배달·카페)" },
  { code: "L", label: "12 기타 상품 및 서비스" },
] as const;

export type KosisCategoryCode = (typeof KOSIS_CPI_CATEGORIES)[number]["code"];

const STORAGE_KEY = "tailexpense_cpi_category_map";

export function getCustomCategoryMappings(): Record<string, KosisCategoryCode> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

export function saveCustomCategoryMapping(appCategoryName: string, kosisCode: KosisCategoryCode): void {
  const current = getCustomCategoryMappings();
  current[appCategoryName.trim()] = kosisCode;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
}

export function removeCustomCategoryMapping(appCategoryName: string): void {
  const current = getCustomCategoryMappings();
  delete current[appCategoryName.trim()];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
}

export function resolveKosisCode(appCategoryName?: string): KosisCategoryCode {
  if (!appCategoryName) return "0";

  const trimmed = appCategoryName.trim();
  const customMap = getCustomCategoryMappings();

  if (customMap[trimmed]) {
    return customMap[trimmed];
  }

  const name = trimmed.toLowerCase();

  if (/(외식|배달|식당|카페|커피|음식|숙박|호텔|맛집|restaurant|cafe|dining)/.test(name)) return "K";
  if (/(식비|마트|장보기|식료품|과일|채소|반찬|편의점|간식|음료|grocery|food)/.test(name)) return "A";
  if (/(주류|술|맥주|소주|와인|담배|alcohol)/.test(name)) return "B";
  if (/(의류|옷|신발|패션|쇼핑|잡화|가방|cloth|fashion|shoes)/.test(name)) return "C";
  if (/(주거|월세|전세|관리비|공과금|전기|가스|수도|난방|rent|utility)/.test(name)) return "D";
  if (/(가구|가전|생활용품|세제|인테리어|청소|가사|household)/.test(name)) return "E";
  if (/(병원|의료|약국|치료|치과|안과|건강|영양제|health|medical)/.test(name)) return "F";
  if (/(교통|버스|지하철|택시|주유|기차|ktx|주차|통행료|transport|fuel)/.test(name)) return "G";
  if (/(통신|핸드폰|휴대폰|요금제|인터넷|와이파이|telecom|phone)/.test(name)) return "H";
  if (/(문화|여가|영화|공연|전시|게임|여행|운동|헬스|ott|넷플릭스|culture)/.test(name)) return "I";
  if (/(교육|학원|강의|교재|책|도서|수업|등록금|study|book|education)/.test(name)) return "J";
  if (/(미용|헤어|화장품|보험|경조사|선물|기타|etc)/.test(name)) return "L";

  // 3순위: 매칭되는 키워드가 없으면 총지수(0)
  return "0";
}