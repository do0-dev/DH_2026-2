/**
 * 떨어지는 낱말 받기 게임 — 게임 규칙 엔진 (DOM·React와 분리된 순수 로직).
 * 좌표는 플레이 영역의 CSS 픽셀 기준이며 크기가 바뀌면 layout()으로 다시 계산한다.
 */
import { VERSES } from './song';

/* ---------- 조정 가능한 수치 (기본값) ---------- */
export const TUNING = {
  /** 노랫가락 게이지 */
  gaugeStart: 75,
  gaugeMax: 100,
  gaugeGood: 10,
  /** 잘못 받았을 때: 한 번의 실수는 가볍게, 연달아 틀리면 점점 크게 */
  gaugeWrong: 22,
  gaugeWrongStep: 22,
  /** 낱말이 떨어지는 동안 초당 줄어드는 양 */
  gaugeDrain: 1.4,
  /** 절마다 낙하 시간(초): 문장판 아래에서 구덕 입구까지 */
  fallSeconds: [2.9, 2.75, 2.65, 2.5, 2.35, 2.2, 2.0],
  /** 절마다 등장 간격(초) */
  spawnGap: [0.90, 0.85, 0.80, 0.77, 0.74, 0.71, 0.68],
  /** 놓치거나 잘못 받은 낱말이 다시 떨어지기까지(초) */
  respawnDelay: 0.48,
  /** respawnPick이 'priority'일 때만: 지금 받아야 할 낱말을 더 빨리 돌려보낸다 */
  respawnDelayExpected: 0.45,
  /** 다시 떨어질 낱말을 고르는 방식. 'priority'는 받아야 할 낱말이 늘 가장 먼저 떨어져
   *  '제일 아래 것만 받기'로도 깰 수 있어 순서를 읽는 의미가 사라지므로 'fifo'(먼저 놓친 것부터)를 쓴다. */
  respawnPick: 'fifo' as 'fifo' | 'random' | 'priority',
  verseIntro: 0.55,
  verseOutro: 0.78,
  /** 바구니 속도: 화면 너비 비율/초 */
  basketSpeed: 1.08,
  /** 판정 여유: 바구니 너비 대비 좌우 추가 허용 */
  catchSlack: 0.08,
  /** 별점: 잘못 받은 횟수 기준 */
  stars3MaxWrong: 1,
  stars2MaxWrong: 4,
};

export type Phase = 'ready' | 'playing' | 'paused' | 'cleared' | 'failed';
type Stage = 'intro' | 'falling' | 'outro';

export interface Layout {
  w: number; h: number;
  boardH: number;
  spawnY: number;
  basketW: number; basketH: number; basketY: number; // basketY = 입구(윗면) y
  font: number; chunkH: number; padX: number;
}

export interface Chunk {
  id: number;
  verse: number;
  index: number; // 절 안의 순서
  text: string;
  w: number;
  x: number; // 중심
  y: number; // 중심
  sway: number;
  judged: boolean;
  gone: boolean;
}

export interface Fx {
  kind: 'plus' | 'wrong' | 'pop' | 'petal';
  x: number; y: number; t: number; life: number;
  vx?: number; vy?: number; text?: string; rot?: number; hue?: number;
}

export type GameEvent =
  | { type: 'good'; verse: number; index: number }
  | { type: 'wrong' }
  | { type: 'miss'; expected: boolean }
  | { type: 'verse-done'; verse: number }
  | { type: 'verse-start'; verse: number }
  | { type: 'cleared' }
  | { type: 'failed' };

export interface Stats { good: number; wrong: number; missedExpected: number; streak: number; bestStreak: number; time: number }

export class SongEngine {
  layout: Layout = computeLayout(1200, 520);
  verse = 0;
  expected = 0; // 현재 절에서 다음으로 받아야 할 순서
  received: boolean[] = [];
  stage: Stage = 'intro';
  stageT = 0;
  chunks: Chunk[] = [];
  /** 아직 떨어지지 않은 낱말 대기열: index와 등장 가능 시각 */
  queue: { index: number; at: number }[] = [];
  sinceSpawn = 99;
  lastSpawnX = -1;
  gauge = TUNING.gaugeStart;
  basketX = 600;
  shake = 0;
  flash = 0;
  bounce = 0;
  fx: Fx[] = [];
  stats: Stats = { good: 0, wrong: 0, missedExpected: 0, streak: 0, bestStreak: 0, time: 0 };
  /** 올바르게 받기 전까지 연달아 틀린 횟수 */
  wrongRun = 0;
  over: 'cleared' | 'failed' | null = null;
  private nextId = 1;
  private rand: () => number;
  measure: (text: string) => number = t => t.length * 24;

  constructor(rand: () => number = Math.random) {
    this.rand = rand;
  }

  reset() {
    this.verse = 0;
    this.chunks = [];
    this.fx = [];
    this.gauge = TUNING.gaugeStart;
    this.stats = { good: 0, wrong: 0, missedExpected: 0, streak: 0, bestStreak: 0, time: 0 };
    this.over = null;
    this.wrongRun = 0;
    this.shake = this.flash = this.bounce = 0;
    this.basketX = this.layout.w / 2;
    this.startVerse(0);
  }

  setLayout(l: Layout) {
    const old = this.layout;
    this.layout = l;
    if (old.w > 0) {
      const sx = l.w / old.w;
      const fy = (y: number) => l.spawnY + (y - old.spawnY) * (l.basketY - l.spawnY) / Math.max(1, old.basketY - old.spawnY);
      this.basketX = clamp(this.basketX * sx, l.basketW / 2, l.w - l.basketW / 2);
      this.chunks.forEach(c => { c.x *= sx; c.y = fy(c.y); c.w = this.chunkWidth(c.text); });
      this.fx.forEach(f => { f.x *= sx; });
    }
  }

  chunkWidth(text: string) {
    return this.measure(text) + this.layout.padX * 2;
  }

  get current() { return VERSES[this.verse]; }

  startVerse(v: number) {
    this.verse = v;
    this.expected = 0;
    this.received = VERSES[v].lines.map(() => false);
    this.stage = 'intro';
    this.stageT = 0;
    this.chunks = [];
    this.sinceSpawn = 99;
    // 섞되, 지금 받아야 할 첫 낱말은 앞의 세 자리 안에 오게 해서 기다림이 길어지지 않게 한다.
    const order = shuffle(VERSES[v].lines.map((_, i) => i), this.rand);
    const pos = order.indexOf(0);
    if (pos > 2) { const j = Math.floor(this.rand() * 3); [order[pos], order[j]] = [order[j], order[pos]]; }
    this.queue = order.map(index => ({ index, at: 0 }));
  }

  /** 입력: dir -1/0/1, pointerX: 포인터가 가리키는 x(없으면 null) */
  update(dt: number, dir: number, pointerX: number | null): GameEvent[] {
    const ev: GameEvent[] = [];
    const L = this.layout;
    this.stats.time += dt;
    // 바구니 이동
    const speed = TUNING.basketSpeed * L.w;
    if (pointerX !== null) {
      const d = pointerX - this.basketX;
      const max = speed * 2.4 * dt;
      this.basketX += clamp(d, -max, max);
    } else if (dir) {
      this.basketX += dir * speed * dt;
    }
    this.basketX = clamp(this.basketX, L.basketW / 2, L.w - L.basketW / 2);
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.bounce = Math.max(0, this.bounce - dt);
    this.updateFx(dt);
    if (this.over) return ev;

    this.stageT += dt;
    if (this.stage === 'intro') {
      if (this.stageT >= TUNING.verseIntro) { this.stage = 'falling'; this.stageT = 0; ev.push({ type: 'verse-start', verse: this.verse }); }
      return ev;
    }
    if (this.stage === 'outro') {
      if (this.stageT >= TUNING.verseOutro) {
        if (this.verse + 1 >= VERSES.length) {
          this.over = 'cleared';
          ev.push({ type: 'cleared' });
        } else this.startVerse(this.verse + 1);
      }
      return ev;
    }

    // ---- falling ----
    this.gauge -= TUNING.gaugeDrain * dt;
    this.sinceSpawn += dt;
    this.trySpawn();
    const fall = (L.basketY - L.spawnY) / TUNING.fallSeconds[this.verse];
    const lip = L.basketY;
    const catchDepth = L.basketH * 0.45;
    const half = L.basketW / 2 * (1 + TUNING.catchSlack);
    for (const c of this.chunks) {
      c.y += fall * dt;
      c.sway += dt;
      const bottom = c.y + L.chunkH / 2;
      if (!c.judged && bottom >= lip && bottom <= lip + catchDepth) {
        if (Math.abs(c.x - this.basketX) <= half) {
          c.judged = true;
          if (c.index === this.expected) this.good(c, ev); else this.wrong(c, ev);
        }
      } else if (!c.judged && bottom > lip + catchDepth) {
        c.judged = true; // 바구니를 지나쳤다: 화면 밖으로 떨어지게 둔다
      }
    }
    // 화면 밖으로 나간 낱말은 대기열로
    for (const c of this.chunks) {
      if (!c.gone && c.y - L.chunkH / 2 > L.h && !this.received[c.index]) {
        const exp = c.index === this.expected;
        if (exp) this.stats.missedExpected++;
        ev.push({ type: 'miss', expected: exp });
        const delay = exp && TUNING.respawnPick === 'priority' ? TUNING.respawnDelayExpected : TUNING.respawnDelay;
        this.queue.push({ index: c.index, at: this.stats.time + delay });
      }
    }
    this.chunks = this.chunks.filter(c => !c.gone && c.y - L.chunkH / 2 <= L.h);

    if (this.received.every(Boolean)) {
      this.stage = 'outro';
      this.stageT = 0;
      this.chunks = [];
      this.queue = [];
      ev.push({ type: 'verse-done', verse: this.verse });
    } else if (this.gauge <= 0) {
      this.gauge = 0;
      this.over = 'failed';
      ev.push({ type: 'failed' });
    }
    return ev;
  }

  private good(c: Chunk, ev: GameEvent[]) {
    c.gone = true;
    this.received[c.index] = true;
    this.expected++;
    while (this.expected < this.received.length && this.received[this.expected]) this.expected++;
    this.gauge = Math.min(TUNING.gaugeMax, this.gauge + TUNING.gaugeGood);
    this.stats.good++;
    this.wrongRun = 0;
    this.stats.streak++;
    this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);
    this.bounce = 0.28;
    const L = this.layout;
    this.fx.push({ kind: 'plus', x: this.basketX, y: L.basketY - L.chunkH * 0.6, t: 0, life: 0.85, text: '+1' });
    for (let i = 0; i < 7; i++) {
      this.fx.push({ kind: 'petal', x: this.basketX + (this.rand() - .5) * L.basketW * .6, y: L.basketY, t: 0, life: .9 + this.rand() * .5,
        vx: (this.rand() - .5) * L.w * .12, vy: -L.h * (.25 + this.rand() * .2), rot: this.rand() * 6, hue: this.rand() });
    }
    ev.push({ type: 'good', verse: this.verse, index: c.index });
  }

  private wrong(c: Chunk, ev: GameEvent[]) {
    c.gone = true;
    this.gauge -= TUNING.gaugeWrong + TUNING.gaugeWrongStep * Math.min(this.wrongRun, 2);
    this.wrongRun++;
    this.stats.wrong++;
    this.stats.streak = 0;
    this.shake = 0.35;
    this.flash = 0.45;
    const L = this.layout;
    this.fx.push({ kind: 'pop', x: c.x, y: L.basketY - L.chunkH * .5, t: 0, life: .7, vx: (c.x < this.basketX ? -1 : 1) * L.w * .08, vy: -L.h * .5, text: c.text, rot: 0 });
    this.fx.push({ kind: 'wrong', x: this.basketX, y: L.basketY - L.chunkH * .7, t: 0, life: .9, text: '순서가 아니에요' });
    this.queue.push({ index: c.index, at: this.stats.time + TUNING.respawnDelay });
    ev.push({ type: 'wrong' });
  }

  private trySpawn() {
    const gap = TUNING.spawnGap[this.verse];
    if (this.sinceSpawn < gap) return;
    const now = this.stats.time;
    // 등장 가능한 것 중 대기 순서가 가장 앞선 것. 지금 받아야 할 낱말이 대기 중이면 우선.
    const ready = this.queue.filter(q => q.at <= now);
    if (!ready.length) return;
    const mode = TUNING.respawnPick;
    const pick = mode === 'priority' ? (ready.find(q => q.index === this.expected) ?? ready[0])
      : mode === 'random' ? ready[Math.floor(this.rand() * ready.length)] : ready[0];
    const L = this.layout;
    const text = this.current.lines[pick.index];
    const w = this.chunkWidth(text);
    const x = this.pickX(w);
    if (x === null) return;
    this.queue.splice(this.queue.indexOf(pick), 1);
    this.chunks.push({ id: this.nextId++, verse: this.verse, index: pick.index, text, w, x, y: L.spawnY + L.chunkH / 2, sway: this.rand() * 6, judged: false, gone: false });
    this.sinceSpawn = 0;
    this.lastSpawnX = x;
  }

  private pickX(w: number): number | null {
    const L = this.layout;
    const margin = 8;
    const lo = w / 2 + margin, hi = L.w - w / 2 - margin;
    if (hi <= lo) return L.w / 2;
    const minSep = Math.max(L.w * 0.14, w * 0.9);
    const near = this.chunks.filter(c => c.y < L.spawnY + L.chunkH * 3.2);
    for (let tries = 0; tries < 24; tries++) {
      const x = lo + this.rand() * (hi - lo);
      if (this.lastSpawnX >= 0 && Math.abs(x - this.lastSpawnX) < minSep) continue;
      if (near.some(c => Math.abs(c.x - x) < (c.w + w) / 2 + 12)) continue;
      return x;
    }
    return near.length ? null : lo + this.rand() * (hi - lo);
  }

  private updateFx(dt: number) {
    const L = this.layout;
    for (const f of this.fx) {
      f.t += dt;
      if (f.vx !== undefined) f.x += f.vx * dt;
      if (f.vy !== undefined) { f.y += f.vy * dt; f.vy += L.h * (f.kind === 'pop' ? 1.8 : .9) * dt; }
      if (f.rot !== undefined) f.rot += dt * (f.kind === 'pop' ? 5 : 3);
    }
    this.fx = this.fx.filter(f => f.t < f.life);
  }

  /** 놀이가 멈춘 동안(안내·결과 화면): 효과만 흘려보낸다 */
  idle(dt: number) {
    this.shake = Math.max(0, this.shake - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.bounce = Math.max(0, this.bounce - dt);
    this.updateFx(dt);
  }

  stars(): 1 | 2 | 3 {
    const w = this.stats.wrong;
    return w <= TUNING.stars3MaxWrong ? 3 : w <= TUNING.stars2MaxWrong ? 2 : 1;
  }

  score(): number {
    const s = this.stats;
    return Math.max(0, s.good * 100 + s.bestStreak * 10 + Math.round(this.gauge) * 5 - s.wrong * 50);
  }
}

export function computeLayout(w: number, h: number): Layout {
  const boardH = clamp(h * 0.2, 66, 150);
  const font = clamp(Math.min(h * 0.046, w * 0.021), 14, 30);
  const chunkH = Math.round(font * 1.9);
  const basketH = clamp(h * 0.14, 46, 112);
  const basketW = clamp(Math.max(w * 0.115, h * 0.26), 120, 240);
  const bottomGap = clamp(h * 0.035, 8, 28);
  return {
    w, h, boardH,
    spawnY: boardH + 10,
    basketW, basketH,
    basketY: h - bottomGap - basketH,
    font, chunkH, padX: Math.round(font * 0.7),
  };
}

export function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }

function shuffle<T>(a: T[], rand: () => number) {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
