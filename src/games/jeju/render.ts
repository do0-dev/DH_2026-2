/**
 * 캔버스 그리기: 떨어지는 노랫말(한지 쪽지), 제주 물구덕, 피드백 효과.
 * 구덕은 크기가 바뀔 때만 오프스크린 캔버스에 다시 그려 재사용한다.
 */
import type { SongEngine, Chunk, Fx } from './engine';

export const FONT_FAMILY = '"Gowun Batang", "Nanum Myeongjo", "Noto Serif KR", "Batang", serif';

type Cache = { key: string; canvas: HTMLCanvasElement | null };
const basketCache: Cache = { key: '', canvas: null };

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 제주 물구덕: 대오리로 엮은 네모난 바구니. 사람 없이 바구니만 그린다. */
function paintBasket(w: number, h: number, dpr: number): HTMLCanvasElement {
  const pad = Math.ceil(w * 0.08);
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((w + pad * 2) * dpr);
  cv.height = Math.ceil((h + pad * 2) * dpr);
  const g = cv.getContext('2d')!;
  g.scale(dpr, dpr);
  g.translate(pad, pad);

  const rimH = h * 0.2;
  const inset = w * 0.07; // 아래가 조금 좁다
  const r = w * 0.07;
  // 몸통 외곽 경로
  const body = () => {
    g.beginPath();
    g.moveTo(0, rimH * 0.5);
    g.lineTo(w, rimH * 0.5);
    g.lineTo(w - inset, h - r);
    g.quadraticCurveTo(w - inset, h, w - inset - r, h);
    g.lineTo(inset + r, h);
    g.quadraticCurveTo(inset, h, inset, h - r);
    g.closePath();
  };
  // 바닥 그림자
  g.save();
  g.fillStyle = 'rgba(8,16,22,.28)';
  g.beginPath();
  g.ellipse(w / 2, h + pad * 0.35, w * 0.48, pad * 0.45, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // 몸통 바탕
  body();
  const base = g.createLinearGradient(0, 0, w, 0);
  base.addColorStop(0, '#7a5631');
  base.addColorStop(0.25, '#b5874f');
  base.addColorStop(0.62, '#c99d62');
  base.addColorStop(1, '#7d5733');
  g.fillStyle = base;
  g.fill();

  // 엮음 무늬: 가로 대오리(씨)와 세로 대오리(날)가 엇갈리는 능직
  g.save();
  body();
  g.clip();
  const rows = Math.max(5, Math.round(h / 9));
  const rowH = (h - rimH * 0.5) / rows;
  const cols = Math.max(10, Math.round(w / 9));
  const colW = w / cols;
  for (let i = 0; i < rows; i++) {
    const y = rimH * 0.5 + i * rowH;
    // 가로 대오리
    const lg = g.createLinearGradient(0, y, 0, y + rowH);
    lg.addColorStop(0, 'rgba(255,232,180,.28)');
    lg.addColorStop(0.45, 'rgba(255,240,200,.05)');
    lg.addColorStop(1, 'rgba(60,35,15,.38)');
    g.fillStyle = lg;
    g.fillRect(0, y, w, rowH);
    // 날이 위로 드러나는 자리 (한 칸씩 어긋나게)
    for (let j = 0; j < cols; j++) {
      if ((j + i) % 3 !== 0) continue;
      const x = j * colW + colW * 0.15;
      const vg = g.createLinearGradient(x, 0, x + colW * 0.7, 0);
      vg.addColorStop(0, 'rgba(70,42,18,.45)');
      vg.addColorStop(0.5, 'rgba(240,205,150,.35)');
      vg.addColorStop(1, 'rgba(70,42,18,.45)');
      g.fillStyle = vg;
      g.fillRect(x, y + 1, colW * 0.7, rowH * 1.9);
    }
  }
  // 입체감: 양 옆 어둡게
  const shade = g.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, 'rgba(30,18,8,.45)');
  shade.addColorStop(0.18, 'rgba(30,18,8,0)');
  shade.addColorStop(0.8, 'rgba(30,18,8,0)');
  shade.addColorStop(1, 'rgba(30,18,8,.5)');
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
  const bottomShade = g.createLinearGradient(0, h * 0.6, 0, h);
  bottomShade.addColorStop(0, 'rgba(30,18,8,0)');
  bottomShade.addColorStop(1, 'rgba(30,18,8,.4)');
  g.fillStyle = bottomShade;
  g.fillRect(0, 0, w, h);
  g.restore();

  // 모서리 대나무 기둥
  g.strokeStyle = 'rgba(70,44,20,.8)';
  g.lineWidth = Math.max(1.5, w * 0.012);
  g.beginPath();
  g.moveTo(w * 0.035, rimH * 0.6); g.lineTo(inset + w * 0.02, h - r * 0.6);
  g.moveTo(w * 0.965, rimH * 0.6); g.lineTo(w - inset - w * 0.02, h - r * 0.6);
  g.stroke();
  body();
  g.strokeStyle = '#5a3c1d';
  g.lineWidth = Math.max(1.2, w * 0.008);
  g.stroke();

  // 입구 안쪽 (살짝 위에서 내려다본 어두운 속)
  g.beginPath();
  g.ellipse(w / 2, rimH * 0.5, w * 0.47, rimH * 0.42, 0, Math.PI, 0);
  g.lineTo(w * 0.97, rimH * 0.5);
  g.closePath();
  const inside = g.createLinearGradient(0, 0, 0, rimH);
  inside.addColorStop(0, '#2f1e0f');
  inside.addColorStop(1, '#4b3018');
  g.fillStyle = inside;
  g.fill();

  // 테두리 (대오리를 감아 묶은 굵은 테)
  const rimY = rimH * 0.28;
  roundRect(g, -w * 0.01, rimY, w * 1.02, rimH * 0.5, rimH * 0.25);
  const rg = g.createLinearGradient(0, rimY, 0, rimY + rimH * 0.5);
  rg.addColorStop(0, '#e2bd83');
  rg.addColorStop(0.5, '#b98a50');
  rg.addColorStop(1, '#6e4a26');
  g.fillStyle = rg;
  g.fill();
  g.strokeStyle = '#5a3c1d';
  g.lineWidth = Math.max(1, w * 0.006);
  g.stroke();
  // 감은 줄
  g.save();
  roundRect(g, -w * 0.01, rimY, w * 1.02, rimH * 0.5, rimH * 0.25);
  g.clip();
  g.strokeStyle = 'rgba(90,58,26,.55)';
  g.lineWidth = Math.max(1, w * 0.006);
  const step = Math.max(5, w / 26);
  for (let x = -rimH; x < w + rimH; x += step) {
    g.beginPath();
    g.moveTo(x, rimY);
    g.lineTo(x + rimH * 0.5, rimY + rimH * 0.5);
    g.stroke();
  }
  g.restore();
  return cv;
}

function chunkFont(size: number) { return `700 ${size}px ${FONT_FAMILY}`; }

export function makeMeasurer(ctx: CanvasRenderingContext2D, size: () => number) {
  return (text: string) => {
    ctx.save();
    ctx.font = chunkFont(size());
    const m = ctx.measureText(text).width;
    ctx.restore();
    return Math.ceil(m);
  };
}

function drawChunk(ctx: CanvasRenderingContext2D, c: Chunk, h: number, font: number, festive: boolean) {
  const rot = Math.sin(c.sway * 1.6) * 0.025;
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(rot);
  const x = -c.w / 2, y = -h / 2, r = Math.min(10, h * 0.22);
  ctx.shadowColor = 'rgba(6,14,22,.45)';
  ctx.shadowBlur = h * 0.28;
  ctx.shadowOffsetY = h * 0.1;
  roundRect(ctx, x, y, c.w, h, r);
  const paper = ctx.createLinearGradient(0, y, 0, y + h);
  paper.addColorStop(0, '#fffaf0');
  paper.addColorStop(1, '#f0e2c4');
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = festive ? '#a8792f' : '#8b6a45';
  ctx.stroke();
  // 안쪽 가는 선 (한지 테두리 느낌)
  roundRect(ctx, x + 4, y + 4, c.w - 8, h - 8, Math.max(2, r - 4));
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(139,106,69,.28)';
  ctx.stroke();
  ctx.fillStyle = '#2b2622';
  ctx.font = chunkFont(font);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(c.text, 0, h * 0.04);
  ctx.restore();
}

function drawFx(ctx: CanvasRenderingContext2D, f: Fx, font: number, chunkH: number) {
  const k = f.t / f.life;
  ctx.save();
  if (f.kind === 'plus') {
    const y = f.y - 54 * easeOut(k);
    ctx.globalAlpha = 1 - k * k;
    ctx.font = `800 ${Math.round(font * 1.35)}px "Noto Sans KR", "Malgun Gothic", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(16,38,46,.85)';
    ctx.strokeText(f.text!, f.x, y);
    ctx.fillStyle = '#ffe08f';
    ctx.fillText(f.text!, f.x, y);
  } else if (f.kind === 'wrong') {
    const y = f.y - 30 * easeOut(k);
    ctx.globalAlpha = k < .7 ? 1 : 1 - (k - .7) / .3;
    ctx.font = `700 ${Math.round(font * .78)}px "Noto Sans KR", "Malgun Gothic", sans-serif`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(f.text!).width + font;
    roundRect(ctx, f.x - tw / 2, y - font * .85, tw, font * 1.35, font * .3);
    ctx.fillStyle = 'rgba(92,28,24,.88)';
    ctx.fill();
    ctx.fillStyle = '#ffe3d4';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.text!, f.x, y - font * .17);
  } else if (f.kind === 'pop') {
    ctx.globalAlpha = 1 - k;
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot!);
    ctx.font = chunkFont(Math.round(font * .9));
    const tw = ctx.measureText(f.text!).width + font;
    roundRect(ctx, -tw / 2, -chunkH * .45, tw, chunkH * .9, 8);
    ctx.fillStyle = '#efe0c2';
    ctx.fill();
    ctx.strokeStyle = '#a2473a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5a2a22';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.text!, 0, 1);
  } else if (f.kind === 'petal') {
    ctx.globalAlpha = 1 - k;
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot!);
    const s = font * .22;
    ctx.fillStyle = f.hue! > .5 ? '#f7d548' : '#ffe98a';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(s * .9, 0, s, s * .55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c7891e';
    ctx.beginPath(); ctx.arc(0, 0, s * .35, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

export function draw(ctx: CanvasRenderingContext2D, e: SongEngine, dpr: number, time: number) {
  const L = e.layout;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, L.w, L.h);
  const festive = e.verse === 6;

  for (const c of e.chunks) drawChunk(ctx, c, L.chunkH, L.font, festive);

  // 구덕
  const key = `${Math.round(L.basketW)}x${Math.round(L.basketH)}@${dpr}`;
  if (basketCache.key !== key || !basketCache.canvas) {
    basketCache.canvas = paintBasket(L.basketW, L.basketH, dpr);
    basketCache.key = key;
  }
  const img = basketCache.canvas!;
  const pad = Math.ceil(L.basketW * 0.08);
  const shakeX = e.shake > 0 ? Math.sin(e.shake * 70) * L.basketW * 0.05 * (e.shake / .35) : 0;
  const b = e.bounce / .28;
  const sy = 1 - Math.sin(b * Math.PI) * 0.07;
  const sx = 1 + Math.sin(b * Math.PI) * 0.04;
  ctx.save();
  ctx.translate(e.basketX + shakeX, L.basketY + L.basketH);
  ctx.scale(sx, sy);
  if (festive) {
    ctx.shadowColor = `rgba(255,214,120,${0.35 + Math.sin(time * 6) * 0.15})`;
    ctx.shadowBlur = 18;
  }
  ctx.drawImage(img, -L.basketW / 2 - pad, -L.basketH - pad, img.width / dpr, img.height / dpr);
  ctx.restore();
  if (e.flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, e.flash / .45);
    ctx.strokeStyle = '#e2553f';
    ctx.lineWidth = 3;
    roundRect(ctx, e.basketX + shakeX - L.basketW / 2 - 6, L.basketY - 6, L.basketW + 12, L.basketH + 10, 10);
    ctx.stroke();
    ctx.restore();
  }
  for (const f of e.fx) drawFx(ctx, f, L.font, L.chunkH);
}
