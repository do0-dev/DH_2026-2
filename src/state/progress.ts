import type { GameResult, Place, Progress, Region, Settings } from '../types/game';

export const BOOK = '한국고전모음';
export const ORDER: Region[] = ['gangwon', 'chungcheong', 'gyeongsang', 'jeolla', 'jeju'];
export const NAMES: Record<Place, string> = { gangwon: '강원', jeolla: '전라', gyeongsang: '경상', 'dragon-palace': '용궁', seoul: '서울·경기', chungcheong: '충청', jeju: '제주', heaven: '천계' };
export const VALUES: Record<Region, string> = { gangwon: '희망', chungcheong: '기억', gyeongsang: '의지', jeolla: '사랑', jeju: '공감' };
export const PIECES: Record<Region, string> = { gangwon: '희망의 조각', chungcheong: '기억의 조각', gyeongsang: '의지의 조각', jeolla: '사랑의 조각', jeju: '공감의 조각' };
export const PIECE_MEANING: Record<Region, string> = {
  gangwon: '어둠과 역경 너머 다시 찾아오는 빛',
  chungcheong: '이름 속에 남겨진 삶과 목소리를 기억하는 마음',
  gyeongsang: '역경 속에서도 자신의 삶을 이어가는 마음',
  jeolla: '시간과 역경을 넘어 서로를 잊지 않는 마음',
  jeju: '다른 이의 설움을 끝까지 듣고 함께하는 마음',
};
type Line = { speaker: string; text: string; portrait: string };
const me = (text: string): Line => ({ speaker: '나', text, portrait: 'explorer' });
/** Short monologue shown when each chapter opens, before the rules panel. */
export const ENTRY_LINE: Record<Region | 'dragon-palace', string> = {
  gangwon: '「책의 첫 번째 이야기, 관동별곡이네. 이 바닷길 끝에 첫 번째 조각이 있겠지?」',
  chungcheong: '「책장 사이로 강물이 번졌어. 공주의 금강이라는데, 나루의 이름이 지워져 있네.」',
  gyeongsang: '「이번 이야기는 상황이 꽤 어려워 보이는데… 내가 이 사람이라면 어떤 선택을 했을까?」',
  jeolla: '「춘향이와 몽룡이라면 나도 알지. 두 사람을 잇는 마음을 나도 함께 느껴 볼 수 있을까?」',
  jeju: '「섬의 바람에 노랫가락이 섞여 들려. 누군가 설움을 털어놓고 있나 봐. 끝까지 들어 볼까?」',
  'dragon-palace': '「책의 마지막 이야기, 심청전. 청이가 이 물결 아래 어딘가에 있어.」',
};
/** Monologue after the piece is found, ending with the bridge to the next chapter. */
export const CLEAR_LINES: Record<Region, Line[]> = {
  gangwon: [
    me('「그렇게 거센 풍랑이 지나갔는데도, 달은 다시 떠오르는구나.」'),
    me('「청이에게도 다시 빛이 찾아올 수 있겠지. 다음 장은 금강에 전해지는 이야기야.」'),
  ],
  chungcheong: [
    me('「곰나루. 이제 이 이름을 들으면, 그 안에 남은 여러 삶도 떠오를 거야.」'),
    me('「청이의 이야기도 효녀라는 한마디로만 남기고 싶지는 않아. 청이가 어떤 마음이었는지 알아야겠어.」'),
    me('「다음 장은 누항사네. 어려운 현실을 살아가는 사람의 선택을 따라가 보자.」'),
  ],
  gyeongsang: [
    me('「어느 쪽을 고르든, 살아가려는 마음만은 같았구나.」'),
    me('「청이에게도 자기 삶을 이어 갈 기회가 필요해. 다음 장은 춘향전이지.」'),
  ],
  jeolla: [
    me('「아무리 멀리 떨어져 있어도, 두 사람은 서로를 잊지 않았구나.」'),
    me('「아버지와 청이도 다시 만나야 해. 책의 다음 장에는 제주에서 전해 온 노래가 있네.」'),
  ],
  jeju: [
    me('「누군가 끝까지 들어 주니, 혼자 삼키던 설움이 함께 부르는 노래가 됐어.」'),
    me('「청이도 무거운 마음을 혼자 안고 있었겠지. 이제 청이의 이야기를 직접 듣고 싶어.」'),
  ],
};
export const ALL_PIECES_LINES: Line[] = [
  me('「희망, 기억, 의지, 사랑, 공감. 다섯 이야기에서 마음을 모았어.」'),
  me('「잠깐, 조각들이 서로 빛나고 있어…!」'),
  me('「책의 마지막 이야기는 심청전. 이제 인당수 너머 용궁으로 가자.」'),
];

export type Chapter = Region | 'dragon-palace';
export const CHAPTERS: Chapter[] = [...ORDER, 'dragon-palace'];
export const WORKS: Record<Chapter, string> = { gangwon: '관동별곡', chungcheong: '곰나루터의 유래', gyeongsang: '누항사', jeolla: '춘향전', jeju: '시집살이노래', 'dragon-palace': '심청전' };
export const chapterNo = (c: Chapter) => CHAPTERS.indexOf(c) + 1;
export const chapterLabel = (c: Chapter) => `제${chapterNo(c)}장 ${WORKS[c]}`;
export const isChapter = (p: Place): p is Chapter => (CHAPTERS as Place[]).includes(p);

export const SAVE = 'dh-lotus-progress-v6', SETTINGS = 'dh-lotus-settings-v1';
export const fresh = (): Progress => ({ version: 1, started: false, records: {}, pieces: [], current: 'gangwon', elapsed: 0, finished: false });

export function load(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(SAVE) || 'null');
    if (p?.version !== 1) return fresh();
    // Preserve clears from the three-region edition; reopen the ending until all five are collected.
    const records: Progress['records'] = {};
    for (const r of ORDER) if (p.records?.[r]) records[r] = cleanResult(p.records[r]);
    const pieces = ORDER.filter((r) => !!records[r]);
    return {
      version: 1,
      started: p.started === true,
      records,
      pieces,
      current: CHAPTERS.includes(p.current) ? p.current : 'gangwon',
      elapsed: Number.isFinite(p.elapsed) ? Math.max(0, p.elapsed) : 0,
      finished: p.finished === true && pieces.length === ORDER.length,
    };
  } catch {
    return fresh();
  }
}

export function save(p: Progress) { try { localStorage.setItem(SAVE, JSON.stringify(p)); } catch {} }

export function settings(): Settings {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS) || 'null');
    return { volume: typeof s?.volume === 'number' ? Math.max(0, Math.min(1, s.volume)) : 0.35, muted: s?.muted === true };
  } catch {
    return { volume: 0.35, muted: false };
  }
}

export function cleanResult(r?: GameResult): GameResult {
  const result: GameResult = {};
  if (typeof r?.score === 'number' && Number.isFinite(r.score)) result.score = r.score;
  if (r?.stars === 1 || r?.stars === 2 || r?.stars === 3) result.stars = r.stars;
  return result;
}

export function unlocked(p: Progress, r: Place) {
  if (r === 'dragon-palace') return ORDER.every((x) => p.pieces.includes(x) && !!p.records[x]);
  const i = ORDER.indexOf(r as Region);
  if (i < 0) return false;
  return !!p.records[r as Region] || ORDER.slice(0, i).every(x => !!p.records[x]);
}

export const nextChapter = (p: Progress): Chapter => ORDER.find((r) => !p.records[r]) || 'dragon-palace';

export function complete(p: Progress, r: Region, result?: GameResult): Progress {
  if (!unlocked(p, r)) return p;
  const a = cleanResult(result), old = p.records[r] || {}, best: GameResult = {};
  if (old.score !== undefined || a.score !== undefined) best.score = Math.max(old.score ?? -Infinity, a.score ?? -Infinity);
  if (old.stars || a.stars) best.stars = Math.max(old.stars ?? 0, a.stars ?? 0) as 1 | 2 | 3;
  return { ...p, records: { ...p.records, [r]: best }, pieces: ORDER.filter((x) => x === r || p.pieces.includes(x)), current: r };
}
