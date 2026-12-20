import React from 'react';
import { Region } from '../../types/game';
import { ORDER, PIECES, VALUES } from '../../state/progress';
import { asset } from '../../assets';
import { sound } from '../../state/audio';
import { Background, Button } from '../../components/Common';
import { PieceArt } from '../../components/PieceArt';
import DialogueBox from '../../components/DialogueBox';

const lines = [
  { speaker: '용왕', text: '그대가 가져온 것은 단순한 꽃잎이 아니로구나.', portrait: 'king' },
  { speaker: '용왕', text: '다시 일어서는 희망, 잊지 않고 간직하는 기억, 삶을 이어 가는 의지.', portrait: 'king' },
  { speaker: '용왕', text: '서로를 향한 사랑과 타인의 마음을 헤아리는 공감. 그 다섯 마음을 하나의 연꽃으로 피워 보아라.', portrait: 'king' },
];
const after = [
  { speaker: '용왕', text: '다섯 이야기에서 건네받은 마음이 한 송이 연꽃으로 피어났구나.', portrait: 'king' },
  { speaker: '용왕', text: '청아, 이제 네 삶을 되찾을 시간이다. 너를 기다리는 아버지에게 돌아가거라.', portrait: 'king' },
];
export const stageInfo = {
  work: '심청전', title: '용궁 · 연꽃의 약속',
  description: '다섯 이야기에서 모은 연꽃 조각을 제자리에 놓아 심청을 지상으로 돌려보내세요.',
  controls: '꽃잎을 끌어 같은 마음의 자리에 놓으세요. 또는 꽃잎과 빈칸을 차례로 누르세요.',
};

interface Props { pieces: Region[]; onComplete: () => void; onExit: () => void }
interface Drag { r: Region; x: number; y: number }
interface Active { r: Region; id: number; x: number; y: number }
interface State {
  phase: 'entry' | 'dialogue' | 'puzzle' | 'bloom' | 'promise' | 'rise';
  placed: Region[]; drag: Drag | null; selected: Region | null; hint: string;
}
const initialHint = '아래 꽃잎을 끌거나 선택한 다음 같은 마음의 빈칸을 누르세요.';

export default class Palace extends React.Component<Props, State> {
  state: State = { phase: 'entry', placed: [], drag: null, selected: null, hint: initialHint };
  timer?: number;
  active: Active | null = null;
  done = false;

  componentDidMount() {
    this.timer = window.setTimeout(() => this.setState({phase: 'dialogue'}), 1000);
    window.addEventListener('pointermove', this.move);
    window.addEventListener('pointerup', this.up);
    window.addEventListener('pointercancel', this.cancel);
    window.addEventListener('blur', this.cancel);
  }
  componentWillUnmount() {
    window.clearTimeout(this.timer);
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerup', this.up);
    window.removeEventListener('pointercancel', this.cancel);
    window.removeEventListener('blur', this.cancel);
  }
  start = (e: React.PointerEvent, r: Region) => {
    if (e.button !== 0 || this.state.placed.includes(r) || !this.props.pieces.includes(r)) return;
    e.preventDefault(); this.active = {r, id: e.pointerId, x: e.clientX, y: e.clientY};
    this.setState({selected: r, hint: VALUES[r] + '의 꽃잎을 놓을 자리를 찾아보세요.'});
  };
  move = (e: PointerEvent) => {
    const a = this.active;
    if (a && e.pointerId === a.id && (this.state.drag || Math.hypot(e.clientX-a.x,e.clientY-a.y)>5)) {
      this.setState({drag: {r:a.r,x:e.clientX,y:e.clientY}});
    }
  };
  up = (e: PointerEvent) => {
    const a = this.active;
    if (!a || e.pointerId !== a.id) return;
    this.active = null;
    const target = document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-target]')?.dataset.target as Region | undefined;
    this.setState({drag:null});
    if(target) this.place(a.r,target);
  };
  cancel = () => { this.active = null; this.setState({drag: null, selected: null, hint: initialHint}); };
  choose = (r: Region) => this.setState({selected:r,hint:VALUES[r]+'의 꽃잎을 놓을 자리를 찾아보세요.'});
  place = (r: Region, target: Region) => {
    if (this.state.phase !== 'puzzle' || this.state.placed.includes(r) || !this.props.pieces.includes(r)) return;
    if (r !== target) { this.setState({hint:'다른 마음의 자리예요. 꽃잎의 이름과 색을 살펴보세요.'}); return; }
    sound.effect('place');
    this.setState(s => ({placed: s.placed.includes(r)?s.placed:[...s.placed,r],selected:null,drag:null,hint:VALUES[r]+'의 꽃잎이 제자리를 찾았습니다.'}), () => {
      if (this.state.placed.length === ORDER.length && this.state.phase === 'puzzle') {
        sound.effect('bloom'); this.setState({phase:'bloom'});
        this.timer = window.setTimeout(() => this.setState({phase:'promise'}), 2500);
      }
    });
  };
  rise = () => {
    this.setState({phase:'rise'});
    this.timer = window.setTimeout(() => { if (!this.done) { this.done = true; this.props.onComplete(); } }, 4400);
  };
  flower() {
    return <div className="five-flower" aria-label="다섯 마음이 모인 연꽃">
      <div className="five-flower-halo"/>
      <div className="five-flower-leaves"/>
      {ORDER.map(r=><div key={r} className={'flower-petal flower-'+r}><PieceArt region={r} decorative/></div>)}
      <div className="five-flower-core"/>
    </div>;
  }
  render() {
    const {phase,placed,drag,selected,hint} = this.state;
    return <Background name={phase==='dialogue'?'palace-king':phase==='rise'?'lotus-rise':'palace'} className={'palace-scene five-palace '+phase}>
      <div className="scene-label">최종장 · 용궁</div>
      {['entry','dialogue','puzzle'].includes(phase)&&<div className="skip"><Button sub onClick={this.props.onExit}>지도로</Button></div>}
      <div className="bubbles">{Array.from({length:12},(_,i)=><i key={i} style={{left:(i*37%97)+'%',animationDelay:(i*.47)+'s',width:8+i%4*4,height:8+i%4*4}}/>)}</div>
      {phase==='entry'&&<div className="dive-text">물결 너머, 용궁으로</div>}
      {phase==='dialogue'&&<DialogueBox lines={lines} onDone={()=>this.setState({phase:'puzzle'})}/>}
      {phase==='puzzle'&&<>
        <div className="puzzle-head"><h2>연꽃을 복원하세요</h2><p role="status">{hint}</p><b>{placed.length} / {ORDER.length}</b></div>
        <div className="five-puzzle-grid" aria-label="꽃잎을 놓을 자리">
          {ORDER.map(r=><button key={r} data-target={r} type="button"
            aria-label={PIECES[r]+(placed.includes(r)?' 복원 완료':' 빈칸')}
            disabled={placed.includes(r)}
            className={'five-puzzle-slot '+(placed.includes(r)?'filled':'')+(selected===r?' matching':'')}
            onClick={()=>selected?this.place(selected,r):this.setState({hint:'먼저 아래 꽃잎을 선택하세요.'})}>
              <PieceArt region={r} empty={!placed.includes(r)} decorative/>
              <span>{VALUES[r]}{placed.includes(r)?' ✓':''}</span>
          </button>)}
        </div>
        <div className="puzzle-tray five-puzzle-tray"><div className="tray-label">여정에서 모은 연꽃 조각</div>
          <div className="tray-pieces">{ORDER.map(r=>
            <button key={r} aria-label={PIECES[r]+' 선택'} className={'tray-piece '+(selected===r?'selected':'')}
              disabled={!this.props.pieces.includes(r)||placed.includes(r)}
              onPointerDown={e=>this.start(e,r)} onClick={e=>{if(e.detail===0)this.choose(r);}}>
              {placed.includes(r)?<span>✓</span>:<PieceArt region={r} decorative/>}
              <small>{PIECES[r]}</small>
            </button>)}</div>
        </div>
        {drag&&<div className="five-drag" style={{left:drag.x,top:drag.y}}><PieceArt region={drag.r} decorative/></div>}
      </>}
      {(phase==='bloom'||phase==='promise')&&<>
        <div className={'five-ritual '+phase}>
          {this.flower()}
          <div className="sparkles">{Array.from({length:22},(_,i)=><i key={i} style={{left:(i*43%100)+'%',top:(i*29%95)+'%',animationDelay:(i*.13)+'s'}}/>)}</div>
          {phase==='promise'&&<img className="five-girl" draggable={false} src={asset('painted/simcheong-sprite.png')} alt="심청"/>}
        </div>
        {phase==='bloom'&&<div className="ritual-text">{ORDER.map((r,i)=><span key={r} style={{animationDelay:i*.22+'s'}}>{VALUES[r]}</span>)}<b>다섯 마음, 하나의 연꽃</b></div>}
        {phase==='promise'&&<DialogueBox lines={after} onDone={this.rise}/>}
      </>}
      {phase==='rise'&&<div className="rise-light"/>}
    </Background>;
  }
}
