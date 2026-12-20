# 충청 · 곰나루, 지워진 이름

`index.tsx`의 기본 컴포넌트와 `stageInfo`를 마스터에 연결한다. 프로젝트의 `../../types/game`, `../../assets`, `../../state/audio`를 사용한다. 추가 패키지는 없다. React 18.3.1, TypeScript 5.6.3, Vite 5.4.11에서 확인했다.

공주 금강의 [「곰나루터의 유래」 안희철 구연본](https://kdp.aks.ac.kr/inde/gubi?id=POKS.GUBI.GUBI.2_23095)을 다섯 장의 그림으로 엮는다. 장면 대조와 힌트는 `data/storyCards.ts`에 있다. 끌어 놓기, 두 번의 클릭·탭, 키보드의 Tab과 Enter 또는 Space를 지원한다. 잘못 놓은 카드만 되돌아간다. 완성한 이야기의 해설을 확인하면 `onComplete()`, 그만두기를 누르면 `onExit()`가 호출된다.

배경과 카드는 이 게임용 AI 생성 일러스트, 음원은 자체 합성 WAV다. 공통 탐험가만 원본 팀 자산으로 불러온다. 공통 스타일·보상·저장 파일에 쓰지 않는다. 폴더 전체를 함께 복사한다. 별도 납품 ZIP의 README, STORY, QA 문서에 통합 방법, 원전 대조, 사용한 에셋과 검증 결과가 있다.
