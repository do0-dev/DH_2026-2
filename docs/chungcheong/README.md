> **최종 통합판 안내:** 아래는 팀원 제출 당시의 원본 제작 문서입니다. 실제 통합 소스와 에셋은 [`src/games/chungcheong/`](../../src/games/chungcheong/)에 있으며, 독립 미리보기·제출용 QA 영상 등은 저장소에 중복 수록하지 않았습니다. 전체 게임의 진행 순서와 보상은 상위 [README](../../README.md)를 기준으로 합니다.

# 심청 업고 튀어 | 충청

## 먼저 플레이하기

압축을 풀고 **[preview/PLAY.html](preview/PLAY.html)** 을 Chrome이나 Edge에서 연다. 별도 설치나 서버 연결 없이 플레이할 수 있다. 발표할 때는 [약 64초 시연 영상](preview/demo.mp4)을 사용해도 된다. 결말을 직접 풀어 보고 싶다면 영상은 나중에 본다.

| 파일 | 용도 |
| --- | --- |
| [src/games/chungcheong/](src/games/chungcheong/) | 마스터로 복사하는 유일한 폴더. 진입점, 장면 데이터, 효과음 처리, CSS, 지역 에셋 포함 |
| [STORY.md](STORY.md) | 원전 대조표, 해석, 연꽃 조각과 인물 대사를 포함한 11개 통합 항목 |
| [integration.json](integration.json) | 공통 진행 데이터에 옮길 값과 대사. 지역 순서와 해금 조건은 지정하지 않음 |
| [preview/](preview/) | 오프라인 HTML, MP4, 전용 실행기 소스, 재생성 스크립트, 라이선스 |
| [QA.md](QA.md) · [qa/](qa/) | 빌드와 입력 검사, 화면 캡처, 재현용 테스트, 남은 확인 사항 |

## 곰나루, 지워진 이름

충청 공주 금강에 얽힌 구비설화 「곰나루터의 유래」를 다섯 장의 그림으로 읽는다. 암곰이 굴을 막았다가 다시 열어 둔 까닭을 생각하며 장면을 잇는다. 완성한 그림은 다시 눌러 읽을 수 있다. 마지막 해설에는 아이들에게 닥친 비극이 글로 언급된다.

| 행동 | 조작 |
| --- | --- |
| 시작 | ‘이야기 펼치기’와 ‘장면 맞추기’를 차례로 누른다. |
| 배치 | 그림을 번호 칸에 끌어 놓거나 그림과 빈칸을 차례로 누른다. 맞는 칸부터 자유롭게 채운다. |
| 작은 창 | 한 번에 한 장이 보이면 양옆 화살표로 그림을 고른 뒤 칸을 누른다. 드래그도 가능하다. |
| 키보드 | Tab과 Shift+Tab으로 이동하고 Enter나 Space로 선택한다. 그림을 선택하면 첫 빈칸으로 포커스가 이동한다. |
| 오답 | 잘못 놓은 카드만 돌아온다. 가운데 힌트를 읽고 즉시 다시 놓는다. 맞힌 카드와 진행도는 유지된다. |
| 멈춤·재도전 | 퍼즐 우측 상단의 일시 정지 버튼을 누른다. Esc는 선택 또는 다시 읽기를 해제하고, 해제할 항목이 없으면 메뉴를 연다. ‘처음부터 다시 맞추기’로 섞어 다시 시작한다. |
| 완료 | 다섯 장면을 잇고 ‘이야기의 끝’을 선택한다. 해설 확인 후 ‘기억을 안고 가기’를 누른다. 시간·점수·별점 조건은 없다. |
| 나가기 | 일시 정지 메뉴의 ‘그만두기’ 또는 공통 헤더의 ‘지도로’를 사용한다. 중간 종료 시 성공 처리는 없다. |

미리보기 하단의 연출 1배속·2배속 전환은 글씨가 나타나고 카드가 놓이는 시각 효과에만 적용된다. 글은 직접 넘긴다. 운영체제에서 움직임 줄이기를 설정하면 해당 설정이 우선한다. 하단 도구와 종료 후 다시 플레이는 미리보기 전용이다. 별도의 전체 지도, 보상, 엔딩 화면을 만들지 않았다.

## 팀장 통합 순서

1. [확인한 마스터](https://github.com/do0-dev/DH_2026-2/tree/3f1bab034a9109aa21b569f8c4cd2fe339487825)의 프로젝트 루트 아래에 `src/games/chungcheong/` 폴더를 그대로 복사한다. 기존 공통 파일을 덮어쓸 필요가 없다.
2. 팀장이 확장판의 `Region`과 `src/App.tsx`의 게임·정보 목록에 충청을 등록한다. 현재 `Place`에 있는 지도 지점만으로는 플레이가 열리지 않는다. 가져오기 문장은 아래와 같다.

```tsx
import Chungcheong, { stageInfo as chungcheongInfo } from './games/chungcheong';
```

3. `src/state/progress.ts`의 지역값, 작품명, 조각명, 의미, 입장 독백, 완료 대사를 [integration.json](integration.json)에서 각 테이블의 `chungcheong` 키로 옮긴다. `CLEAR_LINES`는 마스터가 사용하는 화자·본문·초상 형식을 따른다. 기존의 챕터 순서, 지도 경로, 저장 데이터 호환, 용궁 입장 규칙은 전체 확장판의 결정에 따라 조정한다.
4. `StageIntro`는 현재 공통 경로의 `painted/chungcheong-intro.jpg`를 요청하며 온라인에서는 `asset()`이 WebP를 선택한다. 지역의 `assets/backgrounds/geumgang-bank.webp`를 입장 배경으로 재사용할 수 있다. 공통 경로를 유지한다면 팀장이 해당 이름의 WebP와 오프라인용 JPEG를 준비하고 미리 불러오기 목록에 연결한다. 보상 배경은 `RewardModal`의 `REWARD_ART`, 인벤토리는 `lotus-pieces/chungcheong.png`와 `chungcheong-slot.png` 및 대응 WebP 등록을 검토한다. 공통 조각 그림은 포함하지 않았다.
5. `Inventory`, `RewardModal`, 저장 데이터 읽기, 용궁·결과 등에서 기존 개수를 고정해 둔 부분을 확인한다. 최종 순서와 조각 수는 마스터가 정한다. 통합 후 기존 기록을 보존한 상태에서 지도 진입, 첫 획득, 다시 플레이, 재접속과 용궁 연동을 점검한다.

`index.tsx`는 기본 내보내기 `ChungcheongGame`과 이름 있는 내보내기 `stageInfo`를 제공한다. 공통 `GameProps`를 가져오며, 성공은 인수 없는 `onComplete()` 한 번으로 통지한다. 자체 메뉴에서 중단하면 `onExit()`만 호출한다. 공통 헤더로 나가는 경우에는 기존 마스터의 종료 핸들러가 직접 처리한다. 게임은 진행 기록과 보상, 지도, 배경음을 변경하지 않는다.

## 개발 환경과 재빌드

| 구분 | 확인한 버전 또는 방식 |
| --- | --- |
| 실행 | React 18.3.1, React DOM 18.3.1 |
| 빌드 | Node.js 24.24.0에서 실행, Vite 5.4.11, TypeScript 5.6.3, @types/react 18.3.12, @types/react-dom 18.3.1 |
| 프로젝트 서체 | @fontsource/nanum-myeongjo 5.3.0, @fontsource/gowun-batang 5.3.0, @fontsource/noto-sans-kr 5.3.1 |
| 지역 추가 패키지 | 없음. Pointer Events, ResizeObserver, CSS 컨테이너 쿼리, Web Audio 사용 |

마스터 루트에서 기존 잠금 파일로 `npm ci`를 실행하고 `npm run build`를 실행한다. 이 단계에서 미등록 지역도 타입 검사를 받지만, 실제 앱 번들에는 등록된 게임만 포함된다. 등록 전 시연과 검사에는 아래 방법을 쓴다.

마스터에 지역 폴더를 복사한 뒤, 이 압축을 푼 폴더에서 다음을 실행하면 두 가지 미리보기를 다시 만들 수 있다. 마지막 인수를 실제 마스터 루트 경로로 바꾼다. 기존 HTML을 보기만 할 때는 이 과정이 필요 없다.

```sh
node preview/build.mjs /path/to/DH_2026-2
node qa/test/build.mjs /path/to/DH_2026-2
```

첫 명령은 지역 모듈, 탐험가, 서체, 효과음과 React를 단일 HTML로 묶는다. 두 번째 명령은 기존 `StageLayout`을 직접 사용하는 시험용 정적 앱을 `qa/test/dist`에 만든다. 마스터 파일을 수정하지 않는다. 재현 방법은 [QA.md](QA.md)에서 확인할 수 있다.

## 에셋과 권리 표기

- 지역 그림 7점은 이 프로젝트를 위해 OpenAI 이미지 생성 도구로 새로 제작했다. 금강의 노을과 글씨 없는 나무 팻말을 그린 배경 한 장, 같은 화풍으로 만든 여섯 장면 중 사건 그림 다섯 장과 마지막 강물 그림 한 장이다. 장면별로 분리해 WebP로 저장했다. `geumgang-bank.webp`는 1914×822, 나머지 그림은 각 621×411이다. 팻말의 글씨와 문장은 브라우저가 한글 서체로 표시한다.
- `assets/audio/`의 `paper.wav`, `return.wav`, `join.wav`, `name.wav`는 이 게임용으로 사인파 배음, 감쇠와 짧은 노이즈를 합성했다. 모노 32 kHz, 16비트 PCM이다. 외부 음원 샘플은 없다. 공통 `sound.master`에 연결해 음량과 음소거를 따르며 배경음과 재생 장면은 바꾸지 않는다.
- 공통 탐험가 그림은 팀 저장소의 [explorer-idle.svg](https://github.com/do0-dev/DH_2026-2/blob/3f1bab034a9109aa21b569f8c4cd2fe339487825/public/assets/characters/explorer-idle.svg)를 그대로 쓴다. 마스터에서는 `asset()`으로 불러오고 단일 HTML에는 내장했다. 팀 에셋의 외부 재배포 권리는 별도 확인 대상이다.
- 미리보기의 React·React DOM·Scheduler는 MIT, 서체는 SIL OFL 1.1이다. [라이선스 원문](preview/LICENSES.txt)을 함께 제공한다. 시연 영상은 이 HTML을 실제로 조작해 녹화하고 시인성을 위한 원형 포인터와 해당 효과음을 입력 시점에 맞춰 담았다. 외부 CDN, 키, 서버, 계정이 필요 없다.
