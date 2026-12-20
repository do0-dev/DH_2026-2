import React from 'react';
import { ORDER, PIECES } from '../state/progress';
import { Region } from '../types/game';
import { PieceArt } from './PieceArt';
export default function Inventory({pieces,placed=[],newPiece}:{pieces:Region[];placed?:Region[];newPiece?:Region}) {
  return <div className="inventory"><div className="inventory-head"><span>연꽃 조각</span><b>{pieces.length} / {ORDER.length}</b></div><div className="slots">
    {ORDER.map(r=><div key={r} className={'slot '+(pieces.includes(r)?'owned':'')+(newPiece===r?' newly':'')} title={PIECES[r]}>
      <PieceArt region={r} empty={!pieces.includes(r)}/>{placed.includes(r)&&<span className="placed-mark">✓</span>}
    </div>)}
  </div></div>
}
