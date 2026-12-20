import cave from '../assets/cards/cave-capture.webp';
import rock from '../assets/cards/boulder-closed.webp';
import twins from '../assets/cards/two-children.webp';
import crossing from '../assets/cards/river-crossing.webp';
import call from '../assets/cards/bear-at-river.webp';

/** 한국구비문학대계 POKS.GUBI.GUBI.2_23095. 아래 문장들은 직접 인용이 아닌 게임용 요약이다. */
export const storyCards = [
  {
    id: 'C01_CAVE', sequence: 1, image: cave, title: '곰굴에 갇힌 나무꾼',
    caption: ['나무꾼이 암곰에게', '붙잡혀 굴에 갇힌다'],
    story: '나무를 하러 산에 오른 나무꾼이 암곰에게 붙잡혀 굴에 갇혔다.',
    hint: '곰이 굴을 막은 건 나무꾼을 가둔 뒤예요.',
    link: '나무꾼이 갇힌 굴에서 이야기가 시작됩니다.',
  },
  {
    id: 'C02_BOULDER', sequence: 2, image: rock, title: '입구를 막은 바위',
    caption: ['사냥을 나가는 곰이', '바위로 굴을 막는다'],
    story: '곰은 사냥을 나갈 때마다 큰 바위로 굴을 막았다. 그렇게 이삼 년이 흘렀다.',
    hint: '붙잡힌 나무꾼이 달아나지 못하도록 굴을 막았어요.',
    link: '나무꾼은 바위에 막혀 이삼 년을 굴에서 지냅니다.',
  },
  {
    id: 'C03_CHILDREN', sequence: 3, image: twins, title: '열린 굴 입구',
    caption: ['두 아이가 태어나자', '곰이 굴을 열어 둔다'],
    story: '두 아이가 태어났다. 곰은 이제 나무꾼이 떠나지 않으리라 여겨 굴을 열어 두었다.',
    hint: '곰은 아이들이 태어나자 더는 바위가 필요 없다고 여겼어요.',
    link: '곰은 두 아이가 있으니 나무꾼이 떠나지 않으리라 믿습니다.',
  },
  {
    id: 'C04_ESCAPE', sequence: 4, image: crossing, title: '강을 건넌 나무꾼',
    caption: ['곰이 없는 사이', '나무꾼이 강을 건넌다'],
    story: '곰이 자리를 비운 사이, 나무꾼은 열린 굴을 빠져나와 금강을 건넜다.',
    hint: '곰이 굴을 열어 두어야 나무꾼이 강으로 갈 수 있어요.',
    link: '열린 굴을 나선 나무꾼은 금강 건너편에 닿습니다.',
  },
  {
    id: 'C05_CALL', sequence: 5, image: call, title: '강가에 남은 부름',
    caption: ['곰이 아이들을 보이며', '강 건너 그를 부른다'],
    story: '곰은 두 아이를 들어 보이며 돌아오라고 불렀다. 나무꾼은 끝내 돌아오지 않았다.',
    hint: '나무꾼이 금강 건너편에 닿은 뒤에야 곰이 그를 불러요.',
    link: '두 아이를 보이며 불러도 나무꾼은 돌아오지 않습니다.',
  },
] as const;

export type Card = (typeof storyCards)[number];

export function shuffle(previous: readonly Card[] = []): Card[] {
  const cards: Card[] = [...storyCards];
  for (let i = cards.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  // 정답이나 방금 플레이한 순서가 그대로 나오는 경우를 피한다.
  while (cards.every((c, i) => c.sequence === i + 1) ||
         cards.every((c, i) => c === previous[i])) {
    cards.push(cards.shift()!);
  }
  return cards;
}
