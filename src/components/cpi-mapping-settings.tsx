import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getCategories } from "~/db/services/category";
import {
  KOSIS_CPI_CATEGORIES,
  resolveKosisCode,
  saveCustomCategoryMapping,
  type KosisCategoryCode,
} from "~/utils/cpi-category-mapping";

interface NormalizedCategory {
  id: string;
  label: string;
}

export function CpiMappingSettings() {
  const [categories, setCategories] = useState<NormalizedCategory[]>([]);
  const [mappings, setMappings] = useState<Record<string, KosisCategoryCode>>({});

  useEffect(() => {
    getCategories().then((list: any[]) => {
      const normalized: NormalizedCategory[] = list.map((cat, idx) => ({
        id: String(cat.id ?? cat._id ?? idx),
        label: cat.title || cat.name || cat.label || "미분류",
      }));

      setCategories(normalized);

      const initial: Record<string, KosisCategoryCode> = {};
      normalized.forEach((cat) => {
        initial[cat.label] = resolveKosisCode(cat.label);
      });
      setMappings(initial);
    });
  }, []);

  const handleChange = (categoryLabel: string, newCode: KosisCategoryCode) => {
    saveCustomCategoryMapping(categoryLabel, newCode);
    setMappings((prev) => ({ ...prev, [categoryLabel]: newCode }));
    toast.success(`'${categoryLabel}' 카테고리의 비교 물가 품목이 저장되었습니다.`);
  };

  return (
    <div className="rounded-xl border bg-card p-5 space-y-4">
      <div>
        <h3 className="text-base font-semibold">카테고리별 비교 물가지수 연결 설정</h3>
        <p className="text-xs text-muted-foreground">
          내 가계부 카테고리를 통계청(KOSIS) 소비자물가지수 품목군과 연결하면 대시보드 차트와 지출 입력 시 자동 적용됩니다.
        </p>
      </div>

      {categories.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          등록된 카테고리가 없습니다. Categories 메뉴에서 먼저 추가해 주세요.
        </p>
      ) : (
        <div className="divide-y">
          {categories.map((cat) => (
            <div key={cat.id} className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-sm font-medium">{cat.label}</span>
              <select
                className="rounded-md border bg-background px-2.5 py-1.5 text-xs w-60"
                value={mappings[cat.label] || "0"}
                onChange={(e) => handleChange(cat.label, e.target.value as KosisCategoryCode)}
              >
                {KOSIS_CPI_CATEGORIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}