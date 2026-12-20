import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '../../types/game';
import { sound } from '../../state/audio';
import { asset } from '../../assets';
import { SongEngine, computeLayout, TUNING, type GameEvent, type Phase } from './engine';
import { draw, makeMeasurer, FONT_FAMILY } from './render';
import { JejuSfx } from './sfx';
import { VERSES, TOTAL_LINES } from './song';
import fieldArt from './assets/jeju-field.webp';
import './game.css';

export const stageInfo = {
  work: '시집살이노래 (제주 민요)',
  title: '바람에 실린 노래',
  description: '제주 시집살이노래의 낱말이 바람에 흩어졌습니다. 위 문장판의 순서대로 떨어지는 낱말을 구덕에 받아 끊긴 노래를 끝까지 이어 주세요.',
  controls: '← → 방향키(또는 A·D)로 구덕을 좌우로 움직입니다. 마우스나 터치로 끌어도 됩니다. 순서가 아닌 낱말은 피하세요.',
};

type Hud = { verse: number; expected: number; received: boolean[]; good: number };
type Caption = { verse: number; key: number } | null;


export default function RegionalGame({ onComplete, onExit }: GameProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gaugeBar = useRef<HTMLDivElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const engine = useRef<SongEngine>();
  if (!engine.current) engine.current = new SongEngine();
  const sfx = useRef<JejuSfx>();
  if (!sfx.current) sfx.current = new JejuSfx();

  const [phase, setPhaseState] = useState<Phase>('ready');
  const phaseRef = useRef<Phase>('ready');
  const [hud, setHud] = useState<Hud>(() => ({ verse: 0, expected: 0, received: VERSES[0].lines.map(() => false), good: 0 }));
  const [caption, setCaption] = useState<Caption>(null);
  const [boardH, setBoardH] = useState(100);
  const [result, setResult] = useState<{ stars: 1 | 2 | 3; score: number; wrong: number; best: number; seconds: number; reached: number } | null>(null);
  const keys = useRef({ left: false, right: false });
  const pointer = useRef<{ x: number | null; down: boolean; type: string }>({ x: null, down: false, type: '' });
  const completed = useRef(false);
  const done = useRef(onComplete);
  const leave = useRef(onExit);
  done.current = onComplete;
  leave.current = onExit;
  const drumClock = useRef(0);
  const drumStep = useRef(0);

  const setPhase = useCallback((p: Phase) => { phaseRef.current = p; setPhaseState(p); }, []);

  const syncHud = useCallback(() => {
    const e = engine.current!;
    setHud({ verse: e.verse, expected: e.expected, received: e.received.slice(), good: e.stats.good });
  }, []);

  /* 자동 검수용 읽기 전용 노출: 테스트 도구가 window.__JEJU_TEST__를 켠 경우에만. 게임 진행을 바꾸는 기능은 없다. */
  useEffect(() => {
    const w = window as unknown as { __JEJU_TEST__?: boolean; __jejuEngine?: SongEngine };
    if (!w.__JEJU_TEST__) return;
    w.__jejuEngine = engine.current;
    return () => { if (w.__jejuEngine === engine.current) delete w.__jejuEngine; };
  }, []);

  /* ---------- 크기 대응 ---------- */
  useEffect(() => {
    const el = root.current, cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext('2d')!;
    const e = engine.current!;
    const measure = makeMeasurer(ctx, () => e.layout.font);
    e.measure = measure;
    const apply = () => {
      const r = el.getBoundingClientRect();
      const w = Math.max(320, r.width), h = Math.max(200, r.height);
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      const L = computeLayout(w, h);
      e.setLayout(L);
      setBoardH(L.boardH);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    // 웹폰트가 늦게 들어오면 낱말 폭을 다시 잰다
    let cancelled = false;
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (fonts?.load) {
      const sample = VERSES.flatMap(v => v.lines).join('');
      Promise.all([fonts.load(`700 24px ${FONT_FAMILY}`, sample), fonts.load('800 24px "Noto Sans KR"', '+1순서가아니에요')])
        .catch(() => undefined)
        .then(() => { if (!cancelled) apply(); });
    }
    return () => { cancelled = true; ro.disconnect(); };
  }, []);

  /* ---------- 게임 루프 ---------- */
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const e = engine.current!;
      if (phaseRef.current === 'playing') {
        const k = keys.current;
        const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
        const evs = e.update(dt, dir, pointer.current.x);
        if (evs.length) handle(evs);
        // 마지막 절: 허벅 장단으로 흥을 돋운다
        if (e.verse === VERSES.length - 1 && !e.over) {
          drumClock.current += dt;
          const beat = 0.36;
          while (drumClock.current >= beat) {
            drumClock.current -= beat;
            const s = drumStep.current++ % 4;
            sfx.current!.drum(s === 0 || s === 2, s === 0 ? 1 : .7);
          }
        }
      } else if (phaseRef.current !== 'paused') {
        e.idle(dt);
      }
      const g = gaugeBar.current, m = meter.current;
      if (g) g.style.transform = `scaleX(${Math.max(0, e.gauge) / TUNING.gaugeMax})`;
      if (m) m.classList.toggle('low', e.gauge < 30 && phaseRef.current === 'playing');
      draw(ctx, e, cv.width / Math.max(1, e.layout.w), now / 1000);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handle = (evs: GameEvent[]) => {
    const e = engine.current!;
    for (const ev of evs) {
      switch (ev.type) {
        case 'good': sfx.current!.catchGood(ev.index, ev.verse); syncHud(); break;
        case 'wrong': sfx.current!.catchWrong(); break;
        case 'verse-done':
          sfx.current!.verseDone(ev.verse);
          setCaption({ verse: ev.verse, key: Date.now() });
          syncHud();
          break;
        case 'verse-start': setCaption(null); syncHud(); break;
        case 'cleared': {
          sfx.current!.finale();
          setResult({ stars: e.stars(), score: e.score(), wrong: e.stats.wrong, best: e.stats.bestStreak, seconds: Math.round(e.stats.time), reached: VERSES.length });
          setCaption(null);
          setPhase('cleared');
          break;
        }
        case 'failed':
          sfx.current!.fail();
          setResult({ stars: 1, score: 0, wrong: e.stats.wrong, best: e.stats.bestStreak, seconds: Math.round(e.stats.time), reached: e.verse + 1 });
          setCaption(null);
          setPhase('failed');
          break;
        default: break;
      }
    }
  };

  /* ---------- 진행 제어 ---------- */
  const start = useCallback(() => {
    sound.start();
    const e = engine.current!;
    e.reset();
    drumClock.current = 0;
    drumStep.current = 0;
    keys.current = { left: false, right: false };
    setResult(null);
    setCaption(null);
    syncHud();
    setPhase('playing');
    root.current?.focus({ preventScroll: true });
  }, [setPhase, syncHud]);

  const pause = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    keys.current = { left: false, right: false };
    sfx.current!.stopAll();
    setPhase('paused');
  }, [setPhase]);

  const resume = useCallback(() => {
    if (phaseRef.current !== 'paused') return;
    setPhase('playing');
    root.current?.focus({ preventScroll: true });
  }, [setPhase]);

  const finish = useCallback(() => {
    if (completed.current || phaseRef.current !== 'cleared' || engine.current!.over !== 'cleared') return;
    completed.current = true;
    const e = engine.current!;
    done.current({ score: e.score(), stars: e.stars() });
  }, []);

  const exit = useCallback(() => {
    sfx.current!.stopAll();
    leave.current();
  }, []);

  /* ---------- 입력 ---------- */
  useEffect(() => {
    const isLeft = (k: string) => k === 'ArrowLeft' || k === 'a' || k === 'A';
    const isRight = (k: string) => k === 'ArrowRight' || k === 'd' || k === 'D';
    const down = (ev: KeyboardEvent) => {
      const p = phaseRef.current;
      if (isLeft(ev.key) || isRight(ev.key)) {
        if (p === 'playing') {
          ev.preventDefault();
          pointer.current.x = null;
          if (isLeft(ev.key)) keys.current.left = true; else keys.current.right = true;
        }
        return;
      }
      if (ev.key === 'Escape' || ev.key === 'p' || ev.key === 'P') {
        if (p === 'playing') { ev.preventDefault(); pause(); } else if (p === 'paused') { ev.preventDefault(); resume(); }
        return;
      }
      if ((ev.key === ' ' || ev.key === 'Enter') && p === 'playing') ev.preventDefault();
      if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { if (p === 'playing') ev.preventDefault(); }
    };
    const up = (ev: KeyboardEvent) => {
      if (isLeft(ev.key)) keys.current.left = false;
      if (isRight(ev.key)) keys.current.right = false;
    };
    const blur = () => { keys.current = { left: false, right: false }; };
    const vis = () => { if (document.hidden) pause(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [pause, resume]);

  // 마우스: 움직이면 따라가고, 터치·펜: 누른 채로 끌면 따라간다.
  const toLocal = (ev: React.PointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    const sx = engine.current!.layout.w / Math.max(1, r.width);
    return (ev.clientX - r.left) * sx;
  };
  const onPointerMove = (ev: React.PointerEvent) => {
    if (phaseRef.current !== 'playing') return;
    if (ev.pointerType === 'mouse' || pointer.current.down) pointer.current.x = toLocal(ev);
  };
  const onPointerDown = (ev: React.PointerEvent) => {
    if (phaseRef.current !== 'playing') return;
    pointer.current.down = true;
    pointer.current.type = ev.pointerType;
    pointer.current.x = toLocal(ev);
    (ev.target as Element).setPointerCapture?.(ev.pointerId);
  };
  const onPointerUp = (ev: React.PointerEvent) => {
    pointer.current.down = false;
    if (ev.pointerType !== 'mouse') pointer.current.x = null;
  };
  const onPointerLeave = (ev: React.PointerEvent) => {
    if (ev.pointerType === 'mouse') pointer.current.x = null;
  };

  /* ---------- 정리 ---------- */
  useEffect(() => () => {
    sfx.current?.dispose();
  }, []);

  const verse = VERSES[hud.verse];
  const playing = phase === 'playing' || phase === 'paused';

  return (
    <div
      ref={root}
      className={`jeju-game phase-${phase}`}
      tabIndex={-1}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerLeave}
    >
      <div className="jj-art" style={{ backgroundImage: `url(${fieldArt})` }} aria-hidden />
      <div className="jj-veil" aria-hidden />
      <canvas ref={canvas} className="jj-canvas" aria-label="노랫말 받기 놀이판" />

      <header className={`jj-top ${playing ? '' : 'dim'}`} style={{ height: boardH }}>
        <div className="jj-spacer" aria-hidden />
        <div className="jj-board" aria-live="polite">
          <ol className="jj-lines">
            {verse.lines.map((t, i) => {
              const got = hud.received[i];
              const now = !got && i === hud.expected && hud.verse === engine.current!.verse;
              return (
                <li key={hud.verse + '-' + i} className={got ? 'got' : now ? 'now' : 'wait'}>
                  {got && <span className="jj-check" aria-label="받음">✓</span>}
                  <span className="jj-word">{t}</span>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="jj-meter" ref={meter}>
          <div className="jj-meter-head"><b>노랫가락</b><span>받은 낱말 {hud.good} / {TOTAL_LINES}</span></div>
          <div className="jj-gauge"><div ref={gaugeBar} className="jj-gauge-fill" /></div>
        </div>
      </header>

      {caption && phase === 'playing' && (
        <div className="jj-caption" key={caption.key}>
          <p>{VERSES[caption.verse].lines.map((t, j) => <span key={j} className="jj-chunk">{t}</span>)}</p>
        </div>
      )}

      {phase === 'ready' && (
        <div className="jj-overlay">
          <section className="jj-panel jj-ready" role="dialog" aria-label="놀이 방법">
            <div className="jj-kicker">제주 · 시집살이노래</div>
            <h2>바람에 실린 노래</h2>
            <p className="jj-lead">
              “성님성님, 시집살이 어떱디가?”로 시작하는 제주 시집살이노래가 바람에 흩어졌어요.
              위 문장판에 <b>밝게 표시된 낱말부터 차례로</b> 구덕에 받아, 끊긴 노래를 끝까지 이어 주세요.
            </p>
            <ul className="jj-rules">
              <li><span className="ok">순서대로 받기</span>노랫가락이 차올라요</li>
              <li><span className="no">순서가 아닌 낱말</span>노랫가락이 줄어요 · 연달아 틀리면 더 크게</li>
              <li><span className="re">놓친 낱말</span>잠시 뒤 다시 떨어져요</li>
            </ul>
            <div className="jj-controls">
              <span><kbd>←</kbd><kbd>→</kbd> 또는 <kbd>A</kbd><kbd>D</kbd> 구덕 이동</span>
              <span>마우스 · 터치로 끌기</span>
              <span><kbd>Esc</kbd> 잠시 멈춤</span>
            </div>
            <p className="jj-goal">26개 낱말을 모두 이으면 성공, <b>노랫가락이 다 꺼지면 실패</b>입니다.</p>
            <div className="jj-actions">
              <button className="jj-btn" onClick={start} autoFocus>노래 시작</button>
            </div>
            <p className="jj-note">낱말 속 ‘*’는 채록 자료에서 알아볼 수 없었던 음절을 원문 그대로 남긴 표시입니다.</p>
          </section>
        </div>
      )}

      {phase === 'paused' && (
        <div className="jj-overlay">
          <section className="jj-panel jj-small" role="dialog" aria-label="잠시 멈춤">
            <div className="jj-kicker">잠시 멈춤</div>
            <h2>노래를 잠시 쉬고 있어요</h2>
            <div className="jj-actions">
              <button className="jj-btn sub" onClick={exit}>지도로</button>
              <button className="jj-btn sub" onClick={start}>처음부터</button>
              <button className="jj-btn" onClick={resume} autoFocus>이어서 부르기</button>
            </div>
          </section>
        </div>
      )}

      {phase === 'failed' && result && (
        <div className="jj-overlay">
          <section className="jj-panel jj-small jj-failed" role="dialog" aria-label="실패">
            <div className="jj-kicker">받은 낱말 {hud.good} / {TOTAL_LINES}</div>
            <h2>노래가 끊겼어요</h2>
            <p>아무 낱말이나 받으면 노랫말이 엉켜 가락이 꺼져요.<br />문장판에서 <b>밝게 표시된 낱말</b>만 골라 받아 보세요.</p>
            <div className="jj-actions">
              <button className="jj-btn sub" onClick={exit}>지도로</button>
              <button className="jj-btn" onClick={start} autoFocus>다시 부르기</button>
            </div>
          </section>
        </div>
      )}

      {phase === 'cleared' && result && (
        <div className="jj-overlay jj-overlay-clear">
          <section className="jj-panel jj-clear" role="dialog" aria-label="노래 완성">
            <img className="jj-explorer" src={asset('painted/portrait-explorer.jpg')} alt="" draggable={false} />
            <div className="jj-clear-body">
              <div className="jj-kicker">노래가 다시 이어졌어요</div>
              <h2>시집살이노래</h2>
              <div className="jj-song">
                {VERSES.map((v, i) => (
                  <p key={i}>{v.lines.map((t, j) => <span key={j} className="jj-chunk">{t}</span>)}</p>
                ))}
              </div>
              <p className="jj-reflect">끝까지 들어 준 설움은 “얼씨구절씨구” 노래가 되었다.</p>
              <div className="jj-result">
                <span className="jj-stars" aria-label={`별 ${result.stars}개`}>{[1, 2, 3].map(s => <i key={s} className={s <= result.stars ? 'on' : ''}>★</i>)}</span>
                <span>잘못 받은 낱말 <b>{result.wrong}</b></span>
                <span>최대 연속 <b>{result.best}</b></span>
                <span>{result.seconds}초</span>
              </div>
              <div className="jj-actions">
                <button className="jj-btn sub" onClick={start}>한 번 더 부르기</button>
                <button className="jj-btn" onClick={finish} autoFocus>연꽃 조각 받기</button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
