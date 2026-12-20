import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { GameProps } from '../../types/game';
import { asset } from '../../assets';
import { storyCards, shuffle } from './data/storyCards';
import type { Card } from './data/storyCards';
import { useCues } from './useCues';
import bank from './assets/backgrounds/geumgang-bank.webp';
import ripples from './assets/backgrounds/ripples.webp';
import './game.css';

export const stageInfo = {
  work: '곰나루터의 유래',
  title: '곰나루, 지워진 이름',
  description: '흩어진 설화의 다섯 장면을 순서대로 놓아 금강 나루의 이름에 담긴 이야기를 되찾으세요.',
  controls: '장면 카드를 끌어 순서 칸에 놓으세요. 카드와 빈칸을 차례로 누르거나 Tab과 Enter 또는 Space로도 놓을 수 있어요.',
};

type Page = 'discovery' | 'context' | 'arrange' | 'reveal' | 'reflection';
type Drag = { card: Card; id: number; node: HTMLButtonElement; x: number; y: number; active: boolean };
type Note = { kind: 'miss' | 'joined' | 'guide'; text: string; card?: Card };
const total = storyCards.length;
const guide: Note = {kind: 'guide', text: '그림을 위로 끌거나, 그림과 빈칸을 차례로 누르세요.'};

function Turn({back = false}: {back?: boolean}) {
  return <svg className="cc-arrow" style={{transform: back ? 'rotate(180deg)' : ''}}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M3 12h17m-7-7 7 7-7 7" /></svg>;
}

function releasePointer(drag: React.MutableRefObject<Drag | null>) {
  const d = drag.current;
  drag.current = null;
  if (d && d.node.hasPointerCapture(d.id)) d.node.releasePointerCapture(d.id);
}

export default function ChungcheongGame({ onComplete, onExit }: GameProps) {
  const [page, setPage] = useState<Page>('discovery');
  const [tray, setTray] = useState(() => shuffle());
  const [fixed, setFixed] = useState<number[]>([]);
  const [selected, setSelected] = useState<Card>();
  const [note, setNote] = useState<Note>(guide);
  const [paused, setPaused] = useState(false);
  const [compact, setCompact] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [moving, setMoving] = useState<Card>();
  const [target, setTarget] = useState(0);
  const [read, setRead] = useState<Card>();
  const game = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const done = useRef(false);
  const locks = useRef(new Set<number>());
  const { play, stop } = useCues();
  const left = tray.filter(c => !fixed.includes(c.sequence));
  const visible = left.length ? left[cursor % left.length] : undefined;
  const active = compact ? visible : selected;
  const past = page === 'reveal' || page === 'reflection';
  const modal = paused || !!read;
  const focusNext = useRef(false);
  useLayoutEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    game.current?.querySelector<HTMLElement>('[data-card]')?.focus({preventScroll: true});
  }, [fixed]);

  useLayoutEffect(() => {
    const el = game.current!;
    function size() {
      const small = el.clientWidth < 670 || el.clientHeight < 273;
      setCompact(small);
      setSelected(undefined);
      if (drag.current) {
        releasePointer(drag);
        setMoving(undefined);
        setTarget(0);
      }
    }
    size();
    const resize = new ResizeObserver(size);
    resize.observe(el);
    return () => {
      resize.disconnect();
      releasePointer(drag);
    };
  }, []);

  useLayoutEffect(() => {
    game.current?.querySelector<HTMLElement>('[data-initial]')?.focus({preventScroll: true});
  }, [page, modal, compact]);

  useEffect(() => {
    // Escape is local to the active stage. Never intercept a key used by the volume slider.
    const el = game.current!;
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.repeat || done.current ||
          (e.target !== document.body && !el.contains(e.target as Node))) return;
      e.preventDefault();
      cancelDrag();
      if (read) setRead(undefined);
      else if (selected && !paused) { setSelected(undefined); setNote(guide); }
      else { stop(); setPaused(p => !p); }
    }
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [read, selected, paused, stop]);

  function cancelDrag() {
    releasePointer(drag);
    setMoving(undefined);
    setTarget(0);
  }

  function advance(next: Page) {
    if (done.current) return;
    play('paper');
    setPage(next);
  }

  function reset() {
    cancelDrag();
    locks.current.clear();
    setTray(shuffle(tray));
    setFixed([]);
    setSelected(undefined);
    setNote(guide);
    setCursor(0);
    setPaused(false);
    advance('arrange');
  }

  function leave(cleared: boolean) {
    if (done.current) return;
    if (cleared && (page !== 'reflection' || locks.current.size !== total)) return;
    done.current = true;
    cancelDrag();
    stop();
    if (cleared) onComplete();
    else onExit();
  }

  function step(direction: number) {
    const next = (cursor + left.length + direction) % left.length;
    setCursor(next);
    setSelected(undefined);
    setNote(guide);
    play('paper');
  }

  function choose(card: Card, keyboard: boolean) {
    if (done.current || locks.current.has(card.sequence)) return;
    const next = selected === card && !compact ? undefined : card;
    setSelected(next);
    play('paper');
    setNote(next ? {kind: 'guide', text: card.story} : guide);
    if (keyboard && next) game.current?.querySelector<HTMLButtonElement>('[data-slot]:enabled')?.focus();
  }

  function put(card: Card | undefined, slot: number, keyboard = false) {
    if (page !== 'arrange' || done.current || paused || locks.current.has(slot)) return;
    if (!card) {
      setNote({kind:'guide', text:'먼저 아래 그림을 골라 주세요.'});
      return;
    }
    if (locks.current.has(card.sequence)) return;
    setSelected(undefined);
    if (card.sequence !== slot) {
      play('back');
      setNote({kind:'miss', text: card.hint, card});
      if (keyboard) game.current?.querySelector<HTMLElement>('[data-card="' + card.id + '"]')?.focus();
      return;
    }
    locks.current.add(slot);
    setFixed([...locks.current]);
    if (locks.current.size === total) {
      play('name');
      setPage('reveal');
      return;
    }
    setCursor(n => n % (total - locks.current.size));
    setNote({kind:'joined', text: card.link});
    play('join');
    focusNext.current = keyboard;
  }

  function slotAt(x: number, y: number) {
    const button = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-slot]:enabled');
    return button && game.current?.contains(button) ? Number(button.dataset.slot) : 0;
  }

  function begin(e: React.PointerEvent<HTMLButtonElement>, card: Card) {
    if (!e.isPrimary || e.button !== 0 || drag.current || done.current) return;
    suppressClick.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {card, node:e.currentTarget, id:e.pointerId, x:e.clientX, y:e.clientY, active:false};
  }

  function move(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.active && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    if (!d.active) {
      d.active = true;
      setSelected(undefined);
      setMoving(d.card);
      setNote(guide);
    }
    const el = game.current!;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--cc-x', ((e.clientX-box.left)*el.clientWidth/box.width) + 'px');
    el.style.setProperty('--cc-y', ((e.clientY-box.top)*el.clientHeight/box.height) + 'px');
    setTarget(slotAt(e.clientX, e.clientY));
  }

  function drop(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    cancelDrag();
    if (!d.active) return; // native click handles taps, Space and Enter
    suppressClick.current = true;
    const slot = slotAt(e.clientX, e.clientY);
    if (slot) put(d.card, slot);
    else setNote({kind:'guide', text:'숫자가 보이는 빈칸에 그림을 놓아 주세요.'});
  }

  function tile(card: Card, initial: boolean) {
    const miss = note.kind === 'miss' && note.card === card;
    return <button key={card.id} type="button" data-card={card.id} data-initial={initial ? '' : undefined}
      aria-label={card.caption.join(' ')} aria-pressed={active === card}
      className={'cc-card' + (miss ? ' cc-miss' : '') + (moving === card ? ' cc-lift' : '')}
      onPointerDown={e => begin(e, card)} onPointerMove={move} onPointerUp={drop}
      onPointerCancel={cancelDrag} onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) cancelDrag(); }}
      onClick={e => { if (e.detail && suppressClick.current) {suppressClick.current = false; return;} choose(card, !e.detail); }}>
      <img draggable={false} src={card.image} alt="" />
      <span>{card.caption[0]}<br/>{card.caption[1]}</span>
    </button>;
  }

  return <div className="chungcheong-game" ref={game} role="region" tabIndex={-1}
    aria-label={stageInfo.title} data-page={page}>
    <div className="cc-paint" aria-hidden="true">
      <img src={bank} alt=""/>
      {past && <span className="cc-ink">곰나루</span>}
    </div>
    <div className="cc-shade"/>
    {modal ? <div className="cc-veil">
      {read ? <div className="cc-detail" role="dialog" aria-label={read.title}>
        <img src={read.image} alt="" />
        <div><h3>{read.title}</h3><p>{read.story}</p>
        <button className="cc-primary" data-initial onClick={() => setRead(undefined)}>돌아가기</button></div>
      </div> : <div className="cc-options" role="dialog" aria-label="잠시 멈춤">
        <h3>잠시 멈춤</h3>
        <button className="cc-primary" data-initial onClick={() => setPaused(false)}>계속하기</button>
        {page === 'arrange' && <button onClick={reset}>처음부터 다시 맞추기</button>}
        <button onClick={() => leave(false)}>그만두기</button>
      </div>}
    </div> : page === 'arrange' ? <section className="cc-play">
      <div className="cc-goal">
        <h3>이야기 순서대로 놓으세요</h3>
        <div className="cc-meter" aria-label={'이어진 장면 ' + fixed.length + '개'}>
          <span>이어진 장면</span><b>{fixed.length}</b> / {total}
        </div>
        <button type="button" className="cc-pause" aria-label="잠시 멈춤" title="잠시 멈춤 (Esc)"
          onClick={() => {cancelDrag(); stop(); setPaused(true);}}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16m8-16v16" fill="none" stroke="currentColor" strokeWidth="3"/></svg>
        </button>
      </div>
      <div className="cc-row cc-slots" role="group" aria-label="이야기의 순서">
        {storyCards.map(({sequence: n}) => {
          const c = fixed.includes(n) ? storyCards.find(s => s.sequence === n) : undefined;
          return <button key={n} type="button" disabled={!!c} data-slot={n}
            aria-label={n + '번째 칸 ' + (c ? c.title + ' 고정됨' : '비어 있음')}
            className={'cc-slot' + (c ? ' cc-fixed' : '') + (target === n ? ' cc-over' : '') +
              (c && fixed.includes(n+1) ? ' cc-linked' : '')}
            onClick={e => put(active, n, !e.detail)}>
            {c && <img src={c.image} alt=""/>}<span>{n}</span>
          </button>;
        })}
      </div>
      <div className={'cc-hint cc-' + note.kind} role="status" aria-live="polite" aria-atomic="true">
        {note.kind === 'miss' && <b>다시 놓기</b>}
        {note.kind === 'joined' && <b>장면 연결</b>}
        <span>{compact && note === guide ? '그림을 넘겨 고른 뒤 숫자를 누르세요.' : note.text}</span>
      </div>
      {compact ? <div className="cc-carousel">
        <button aria-label="이전 그림" disabled={left.length === 1} onClick={() => step(-1)}><Turn back/></button>
        {visible && tile(visible,true)}
        <button aria-label="다음 그림" disabled={left.length === 1} onClick={() => step(1)}><Turn/></button>
      </div> : <div className="cc-row cc-tray" role="group" aria-label="흩어진 장면">
        {tray.map(card => fixed.includes(card.sequence) ?
          <div className="cc-empty" key={card.id} aria-hidden="true"><span>{card.title}</span></div>
          : tile(card,card === left[0]))}
      </div>}
      {moving && <img className="cc-ghost" src={moving.image} alt=""/>}
    </section> : page === 'reflection' ? <section className="cc-after">
      <img src={ripples} alt="" className="cc-water" />
      <div className="cc-copy">
        <span className="cc-label">곰나루터의 유래</span>
        <h2>이름에 남은 기억</h2>
        <p>나무꾼이 돌아오지 않자 곰은 두 아이를 물에 던졌다고 한다.<br/>안희철이 들려준 설화는 이 슬픈 이야기가 금강의 나루에<br className="cc-wide"/> ‘곰나루’라는 이름으로 남았다고 전한다.</p>
        <p className="cc-thought">「청아, 네 이름 뒤에 남은 이야기도 듣고 싶어.」</p>
        <button data-initial className="cc-primary" onClick={() => leave(true)}>기억을 안고 가기 <Turn/></button>
        <small>한국구비문학대계 · 안희철 구연 · 2013년 1월 25일 채록</small>
      </div>
    </section> : <section className={'cc-scene cc-' + page}>
      {page === 'discovery' ? <div className="cc-copy">
        <span className="cc-label">충청 · 공주 금강</span>
        <h2>곰나루, 지워진 이름</h2>
        <p>「나루터 팻말이 비어 있어.<br/>이곳은 왜 곰나루라고 불렸을까?」</p>
        <button data-initial className="cc-primary" onClick={() => advance('context')}>이야기 펼치기 <Turn/></button>
      </div> : page === 'context' ? <div className="cc-copy">
        <span className="cc-label">구비설화 · 곰나루터의 유래</span>
        <h2>흩어진 다섯 장면</h2>
        <p>금강에 나무꾼과 암곰의 이야기가 전해집니다.<br/>다섯 장면을 순서대로 놓아 이름을 되찾으세요.</p>
        <div className="cc-tutorial"><img src={asset('painted/portrait-explorer.jpg')} alt="탐험가" />
        <span>{compact ? '화살표로 그림을 고른 뒤 숫자를 누르세요.' : '그림을 끌거나 그림과 빈칸을 차례로 누르세요.'}<br/>Tab으로 이동하고 Enter나 Space로 선택해요.</span></div>
        <button data-initial className="cc-primary" onClick={() => advance('arrange')}>장면 맞추기 <Turn/></button>
      </div> : <>
        <div className="cc-copy">
          <span className="cc-label">다섯 장면이 이어졌습니다</span>
          <h2>곰나루</h2>
          <p>「글씨가 돌아왔어. 강 건너로 번진<br/>목소리가 이 이름에 남아 있구나.」</p>
          <button className="cc-primary" data-initial onClick={() => advance('reflection')}>이야기의 끝 <Turn/></button>
        </div>
        <div className="cc-strip" role="group" aria-label="장면 다시 읽기">
          {storyCards.map(c => <button key={c.id} aria-label={c.title + ' 다시 읽기'} onClick={() => setRead(c)}>
            <img src={c.image} alt=""/><span>{c.title}</span></button>)}
        </div></>}
    </section>}
  </div>;
}
