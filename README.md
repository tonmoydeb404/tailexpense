<div align="center">
  <img src="./public/brand/logo-mini.svg" alt="TailExpense Logo" width="100" height="100" />

# TailExpense OSS 💸

예산을 넘기기 **전에** 알려주는 가계부 웹앱

[🚀 배포 사이트](https://tailexpense-oss-rose.vercel.app/) • [📦 원본 오픈소스](https://github.com/tonmoydeb404/tailexpense)

</div>

## 📌 프로젝트 소개

TailExpense OSS는 오픈소스 가계부 앱 [TailExpense](https://github.com/tonmoydeb404/tailexpense)를 기반으로 기능을 확장한 팀 프로젝트입니다.

기존 TailExpense는 지출을 기록하고 결과를 차트로 보여주는 데 그쳤습니다. 이 프로젝트는 지출을 입력하는 시점에 **예산 소진율을 바로 알려주고**, **국가 물가지수와 내 소비 변화를 비교**해 과소비를 미리 막을 수 있도록 했습니다.

- **배포 URL:** https://tailexpense-oss-rose.vercel.app/
- **팀 저장소:** https://github.com/Kyeonghee109/tailexpense_OSS

## 📦 원본 오픈소스 출처

| 항목 | 내용 |
|---|---|
| 프로젝트 | TailExpense |
| 저장소 | https://github.com/tonmoydeb404/tailexpense |
| 원작자 | Tonmoy Deb ([@tonmoydeb404](https://github.com/tonmoydeb404)) |
| 라이선스 | MIT License (원본 README 기준) |

원본의 지출·예산·카테고리 관리, 대시보드, IndexedDB 저장 구조를 그대로 사용하고, 그 위에 아래의 기능을 추가했습니다.

## ✨ 주요 기능

### 기존 기능 (원본)

- **지출 관리:** 제목, 금액, 카테고리, 날짜로 지출을 등록·수정·삭제
- **예산 관리:** 월 단위 예산 설정
- **카테고리 관리:** 카테고리별 색상 지정
- ~~**지출 알림(Reminders):** 예정된 지출과 정기 결제 등록, 완료 시 지출로 자동 기록~~ → 반복 지출 기능으로 대체하며 삭제 ([#11](https://github.com/Kyeonghee109/tailexpense_OSS/pull/11))
- **대시보드:** 월별 예산·잔액·지출 요약, 도넛 차트, 연간 예산 대비 지출 막대 차트
- **로컬 저장:** 서버 없이 브라우저 IndexedDB에 데이터 저장
- **다크 모드 및 반응형 UI**

### 추가 기능 (팀 개발)

- **예산 임계치(80%, 100%) 도달 알림 및 시각적 경고**
  - 지출을 추가하거나 수정하면 해당 월의 누적 지출과 예산을 자동으로 비교합니다.
  - 소진율 80% 이상: 주의 알림, 대시보드 지출 막대 **주황색**
  - 소진율 100% 이상: 초과 경고와 초과 금액 표시, 대시보드 지출 막대 **빨간색**
- **물가지수 vs 내 소비지수 비교 (KOSIS API)**
  - 지출 등록 창에서 통계청 KOSIS 소비자물가지수를 품목별로 보여줍니다.
  - 물가 변동률과 내 지출 변동률을 비교해 안내합니다.
- **반복 지출 자동 기록**
  - 지출 등록 시 "Repeat this expense"를 선택하면 매일·매주·매월·매년 주기로 자동 기록됩니다. 종료일도 지정할 수 있습니다.
  - 대시보드에 들어올 때, 1시간마다, 탭으로 돌아올 때 날짜가 된 지출을 자동으로 추가합니다.
  - Recurring 메뉴에서 반복 지출 목록을 보고 수정·일시정지·재개·삭제할 수 있습니다.
- **연령대별 지출 비교 (KOSIS API)**
  - Settings에서 연령대(20s~70+)를 고르면 대시보드에 또래 평균과 이번 달 내 지출을 비교한 그래프가 나옵니다.
  - 20대·30대는 통계청 가계금융복지조사(연간), 40대 이상은 가계동향조사(분기)를 사용합니다. 가구당 금액을 평균 가구원 수로 나눠 1인당으로 비교합니다.
  - 그래프에 통계 기준 시점(예: 2025 annual, Q3 2026)과 통계청 갱신일을 표시합니다.

## 🔧 주요 변경 사항

| PR | 담당 | 내용 |
|---|---|---|
| [#1](https://github.com/Kyeonghee109/tailexpense_OSS/pull/1)~[#6](https://github.com/Kyeonghee109/tailexpense_OSS/pull/6) | 박주아 | 공공데이터 가격 API 연동 및 가격 비교 기능 |
| [#3](https://github.com/Kyeonghee109/tailexpense_OSS/pull/3) | 민경희 | 개발 환경 구축, React 19 호환 의존성 업데이트 |
| [#7](https://github.com/Kyeonghee109/tailexpense_OSS/pull/7) | 민경희 | 예산 임계치 알림 및 대시보드 경고 색상, 지출 수정 저장 버그 수정 |
| [#8](https://github.com/Kyeonghee109/tailexpense_OSS/pull/8) | 민경희 | Vercel 배포 오류 수정 (`pnpm-lock.yaml` 갱신) |
| [#9](https://github.com/Kyeonghee109/tailexpense_OSS/pull/9) | 박주아 | KOSIS 소비자물가지수 API 연동 및 비교 배너 |
| [#11](https://github.com/Kyeonghee109/tailexpense_OSS/pull/11) | 민경희 | 반복 지출 자동 기록 및 관리 화면, Reminders 삭제, 모바일 입력 창 스크롤 수정 |
| [#12](https://github.com/Kyeonghee109/tailexpense_OSS/pull/12) | 민경희 | 연령대별 지출 비교 (KOSIS 가계동향조사·가계금융복지조사) |

**변경·추가된 주요 파일**

- `src/utils/budget-alert.ts`: 예산 소진율 계산과 임계치 알림
- `src/pages/dashboard/home/sections/budget-usage.tsx`: 소진율에 따른 막대 색상
- `src/components/modals/expense/create`, `update`: 지출 저장 후 임계치 검사
- `src/api/kosis-api.ts`, `src/components/cpi-banner.tsx`: KOSIS 물가지수 조회와 비교 배너
- `src/api/price-api.ts`, `src/components/price-comparison-box.tsx`: 공공데이터 생필품 가격 조회
- `vercel.json`, `vite.config.ts`: KOSIS API 프록시 설정
- `src/db/services/recurring-expense.ts`, `src/hooks/use-recurring-scheduler.ts`: 반복 지출 저장과 자동 기록 스케줄러
- `src/pages/dashboard/recurring`, `src/components/modals/recurring`: 반복 지출 관리 화면
- `src/api/kosis-household-api.ts`, `src/pages/dashboard/home/sections/age-comparison.tsx`: 연령대별 지출 통계 조회와 비교 그래프

## 🚀 실행 방법

### 요구 사항

- Node.js 18 이상
- pnpm 9 (`npm install -g pnpm`)

### 설치 및 실행

```bash
git clone https://github.com/Kyeonghee109/tailexpense_OSS.git
cd tailexpense_OSS
pnpm install
pnpm dev
```

브라우저에서 http://localhost:5173 을 엽니다.

### 환경 변수

저장소의 `.env` 파일에는 DB 설정(`VITE_APP_DB_NAME`, `VITE_APP_DB_VERSION`)이 이미 들어 있습니다. 여기에 아래 API 키를 추가합니다. 키는 [KOSIS 공유서비스](https://kosis.kr/openapi/)에서 발급받습니다.

```bash
VITE_KOSIS_API_KEY=KOSIS_인증키
```

> `VITE_`로 시작하는 값은 빌드 결과물에 포함되어 브라우저에서 볼 수 있습니다. 공개되면 안 되는 키는 넣지 마세요.

### 스크립트

| 명령어 | 설명 |
|---|---|
| `pnpm dev` | 개발 서버 실행 |
| `pnpm build` | 배포용 빌드 |
| `pnpm preview` | 빌드 결과 미리보기 |
| `pnpm lint` | ESLint 검사 |

> 이 프로젝트는 pnpm을 사용합니다. `npm install`을 쓰면 잠금 파일이 맞지 않아 Vercel 배포가 실패할 수 있습니다.

## ☁️ 배포

- **Vercel URL:** https://tailexpense-oss-rose.vercel.app/
- `main` 브랜치에 merge되면 Vercel이 자동으로 배포합니다.
- 환경 변수는 Vercel 프로젝트의 **Settings → Environment Variables**에 등록하고, 등록 후 **Redeploy**해야 적용됩니다.

## 🛠️ 기술 스택

React 19, TypeScript, Vite, Tailwind CSS 4, Radix UI, Recharts, React Hook Form + Zod, React Router 7, IndexedDB(idb)

## 👥 팀

| 이름 | 역할 |
|---|---|
| 민경희 | 예산 임계치 알림, 반복 지출, 연령대별 지출 비교, 배포 및 환경 구축 |
| 박주아 | 공공데이터·KOSIS API 연동 |

## 📄 License

원본 프로젝트 [tonmoydeb404/tailexpense](https://github.com/tonmoydeb404/tailexpense)의 라이선스(MIT)를 따릅니다.
