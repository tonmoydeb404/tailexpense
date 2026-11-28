import { useEffect, useState } from "react";
import {
  fetchAverageProductPrice,
  fetchProductList,
  type ProductInfo,
} from "~/api/price-api";

interface PriceComparisonBoxProps {
  myAmount?: number; // 사용자가 입력한 금액 (원 단위)
}

export const PriceComparisonBox = ({ myAmount = 0 }: PriceComparisonBoxProps) => {
  const [products, setProducts] = useState<ProductInfo[]>([]);
  const [selectedGoodId, setSelectedGoodId] = useState<string>("");
  const [avgPrice, setAvgPrice] = useState<number | null>(null);
  const [sampleCount, setSampleCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // 1. 처음 열릴 때 생필품 목록 불러오기
  useEffect(() => {
    let isMounted = true;
    fetchProductList()
      .then((list) => {
        if (isMounted) setProducts(list.slice(0, 30)); // 상위 30개 품목 표시
      })
      .catch((err) => {
        if (isMounted) setError(err.message);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. 품목을 선택할 때마다 시중 평균가 조회
  useEffect(() => {
    if (!selectedGoodId) {
      setAvgPrice(null);
      return;
    }

    setLoading(true);
    setError(null);

    // 최근 조사 기준일 (데이터가 있는 금요일 날짜 기준)
    fetchAverageProductPrice("20261120", selectedGoodId)
      .then((res) => {
        setAvgPrice(res.avgPrice);
        setSampleCount(res.sampleCount);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedGoodId]);

  return (
    <div className="my-3 rounded-lg border p-3 text-sm bg-muted/40">
      <label className="mb-1.5 block font-medium">
        시중 생필품 평균가 비교 (한국소비자원 API)
      </label>
      <select
        value={selectedGoodId}
        onChange={(e) => setSelectedGoodId(e.target.value)}
        className="w-full rounded-md border bg-background px-2.5 py-1.5 text-sm"
      >
        <option value="">비교할 품목을 선택하세요 (선택사항)</option>
        {products.map((p) => (
          <option key={p.goodId} value={p.goodId}>
            {p.goodName}
          </option>
        ))}
      </select>

      {loading && (
        <p className="mt-2 text-xs text-muted-foreground">
          시중 평균 가격 조회 중...
        </p>
      )}

      {error && (
        <p className="mt-2 text-xs text-destructive">
          데이터 조회 오류: {error}
        </p>
      )}

      {!loading && !error && avgPrice !== null && (
        <div className="mt-2 space-y-1 text-xs">
          {avgPrice === 0 ? (
            <p className="text-muted-foreground">
              해당 조사일의 가격 데이터가 없습니다.
            </p>
          ) : (
            <>
              <p>
                전국 {sampleCount}개 매장 평균가:{" "}
                <strong className="font-semibold">
                  {avgPrice.toLocaleString()}원
                </strong>
              </p>
              {myAmount > 0 && (
                <p
                  className={
                    myAmount <= avgPrice ? "text-emerald-600" : "text-amber-600"
                  }
                >
                  {myAmount <= avgPrice
                    ? `평균보다 ${(avgPrice - myAmount).toLocaleString()}원 절약했습니다!`
                    : `평균보다 ${(myAmount - avgPrice).toLocaleString()}원 더 지출했습니다.`}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};