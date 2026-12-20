import React from 'react';
import { asset } from '../assets';
import { PIECES } from '../state/progress';
import type { Region } from '../types/game';

// Preserve the original gilded pink artwork. The two new memories use the
// outer petal silhouettes, with distinct color treatments throughout the UI.
const shape: Record<Region, string> = {
  gangwon: 'gangwon', chungcheong: 'gangwon', gyeongsang: 'gyeongsang',
  jeolla: 'jeolla', jeju: 'jeolla',
};
export const piecePath = (region: Region, empty = false) => asset('lotus-pieces/' + shape[region] + (empty ? '-slot' : '') + '.png');
export function PieceArt({ region, empty = false, className = '', decorative = false }: {
  region: Region; empty?: boolean; className?: string; decorative?: boolean;
}) {
  return <img className={`piece-art piece-${region}${empty ? ' piece-empty' : ''} ${className}`}
    draggable={false} src={piecePath(region, empty)} alt={decorative ? '' : PIECES[region]} />;
}
