> **최종 통합판 안내:** 아래는 팀원 제출 당시의 원본 제작 문서입니다. 실제 통합 소스와 에셋은 [`src/games/jeju/`](../../src/games/jeju/)에 있으며, 독립 미리보기·제출용 QA 영상 등은 저장소에 중복 수록하지 않았습니다. 전체 게임의 진행 순서와 보상은 상위 [README](../../README.md)를 기준으로 합니다.

# 「심청 업고 튀어」 제주 스테이지 — 떨어지는 낱말 받기 게임

제주 〈시집살이노래〉를 바탕으로 한 지역 미니게임입니다. 동생이 묻고 형님이 답하던 노래가 바람에 흩어졌고, 플레이어(공통 주인공인 현대 대학생 탐험가)는 상단 문장판의 **순서대로** 노랫말을 제주의 대바구니 '구덕'에 받아 노래를 끝까지 이어 줍니다. 아무 말이나 받으면 노래가 엉켜 끊깁니다.

- 제안 연꽃 조각: **공감의 조각** — 남의 설움을 끝까지 들어 함께 노래하는 마음
- 플레이 시간: 약 1분 30초 (모의 플레이 중앙값 96초)
- 기술: React 18 + TypeScript + Vite (기존 저장소 규격), 추가 패키지 없음

## 바로 해 보기
`preview/jeju-preview.html`을 더블클릭하면 크롬·엣지에서 인터넷 없이 실행됩니다. 마스터의 실제 공통 헤더·인벤토리(`StageLayout`) 안에서 돌아가며, 왼쪽 아래에 `onComplete`/`onExit` 호출 기록이 표시됩니다.

## 폴더 구성
| 경로 | 내용 |
|---|---|
| `jeju/` | **통합할 지역 폴더 전체** (`src/games/jeju/`에 그대로 넣음): `index.tsx`(stageInfo·기본 내보내기), `engine.ts`, `render.ts`, `sfx.ts`, `song.ts`, `game.css`, `assets/jeju-field.webp`, `README.md` |
| `preview/jeju-preview.html` | 한 파일 미리보기 (5MB, 외부 요청 없음) |
| `preview/harness/` | 미리보기 소스: 저장소 루트에 `preview-jeju/`로 두고 실행 |
| `docs/01_문학해석_및_게임기획.md` | 원전 해석, 메커니즘-의미 연결, 연꽃 조각, 심청 서사와의 연결, 기획안 대비 변경 이유 |
| `docs/02_스토리_및_통합데이터.md` | 요청서 8장 1~11 항목 (독백·연결 대사 포함), 마스터 데이터 추가 예시 |
| `docs/03_참고자료_및_에셋출처.md` | 참고 자료(확인 범위 표시)와 에셋 출처 |
| `docs/04_테스트결과_및_미해결사항.md` | 검수 결과, 난이도 시뮬레이션, 확인하지 못한 것 |
| `integration/` | 지역 소개 화면 배경 후보 `jeju-intro.jpg`, 문구 모음 `progress-snippet.ts` (모두 제안, 적용 여부는 통합 담당자) |
| `art-source/paint_jeju.py` | 배경 그림을 다시 만드는 스크립트 |
| `qa/` | 자동 검수·시뮬레이션 스크립트, 결과 JSON, 스크린숏 |

## 통합 방법 (팀장)
1. `jeju/` 폴더를 원본 프로젝트의 `src/games/jeju/`로 복사합니다 (`src/games/jeju/jeju/`처럼 중첩되지 않게).
2. 공통 파일은 하나도 수정하지 않았습니다. 마스터에서 제주를 정식 지역으로 연결하려면 `App.tsx`의 import(`import Jeju, * as jj from './games/jeju'`)와 `games`/`info`, `types/game.ts`의 `Region`, `state/progress.ts`의 데이터, 지도·인벤토리·조각 그림이 필요합니다. 문구는 `docs/02` 끝과 `integration/progress-snippet.ts`에 모아 두었습니다.
3. `npm run build`로 확인합니다. 이 폴더를 넣은 상태에서 `tsc --noEmit`, `npm run build`, 마스터 오프라인 빌더(`build:offline`) 모두 통과했습니다.

## 인터페이스
```tsx
export const stageInfo = {
  work: '시집살이노래 (제주 민요)',
  title: '떨어지는 낱말 받기 게임',
  description: '동생이 묻고 형님이 답하던 제주 시집살이노래가 바람에 흩어졌습니다. 위 문장판의 순서대로 노랫말을 구덕에 받아 끊긴 노래를 끝까지 이어 주세요.',
  controls: '← → 방향키(또는 A·D)로 구덕을 좌우로 움직입니다. 마우스나 터치로 끌어도 됩니다. 순서가 아닌 낱말은 피하세요.',
};
export default function RegionalGame({ onComplete, onExit }: GameProps)
```
- 성공: 완성 화면의 [연꽃 조각 받기] → `onComplete({ score, stars })` 한 번만
- 실패: 자체 실패 화면과 [다시 부르기], 성공 콜백 호출 없음
- 중도 종료: 멈춤·실패 화면의 [지도로] → `onExit()` (공통 헤더의 [지도로]도 그대로 동작)
- 테스트용 강제 클리어 버튼 없음

## 미리보기 소스로 직접 실행하기
```bash
# 원본 저장소 루트에서
cp -r <압축 푼 폴더>/jeju src/games/jeju
cp -r <압축 푼 폴더>/preview/harness preview-jeju
npm install
npx vite --config preview-jeju/vite.config.ts            # http://localhost:3100
npx vite build --config preview-jeju/vite.config.ts      # preview-jeju/dist
SINGLE=1 npx vite build --config preview-jeju/vite.config.ts && node preview-jeju/make-single.cjs   # 한 파일 미리보기
```

## 의존성
기존 저장소와 같습니다: react 18.3.1, react-dom 18.3.1, typescript 5.6.3, vite 5.4.11, @fontsource(gowun-batang, noto-sans-kr, nanum-myeongjo — 마스터가 이미 불러옴). 새 패키지 없음.
배경 그림 스크립트만 Python 3 + numpy + opencv-python(contrib 포함 시 유화 필터 사용)이 필요합니다.
