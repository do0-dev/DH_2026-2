import { useCallback, useEffect, useRef } from 'react';
import { sound } from '../../state/audio';
import paper from './assets/audio/paper.wav';
import join from './assets/audio/join.wav';
import back from './assets/audio/return.wav';
import name from './assets/audio/name.wav';

const cues = { paper, join, back, name };
type Cue = keyof typeof cues;

/** 공통 gain 노드만 빌린다. 음소거, 볼륨, 장면과 배경음의 소유자는 마스터다. */
export function useCues() {
  const buffers = useRef(new Map<Cue, Promise<AudioBuffer>>());
  const controller = useRef<AbortController>();
  const source = useRef<AudioBufferSourceNode>();
  const generation = useRef(0);

  const stop = useCallback(() => {
    generation.current++;
    const s = source.current;
    if (s) {
      s.onended = null;
      s.stop();
      s.disconnect();
      source.current = undefined;
    }
  }, []);

  function prepare() {
    const ctx = sound.ctx;
    if (!ctx || !sound.master || buffers.current.size) return;
    const task = new AbortController();
    controller.current = task;
    for (const key of Object.keys(cues) as Cue[]) {
      const decoded = fetch(cues[key], {signal: task.signal})
        .then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b));
      decoded.catch(() => {}); // 무음 환경에서도 시각 피드백은 계속 제공
      buffers.current.set(key, decoded);
    }
  }

  useEffect(() => {
    prepare();
    return () => {
      stop();
      controller.current?.abort();
      buffers.current.clear();
    };
  }, [stop]);

  function play(key: Cue) {
    stop();
    prepare();
    const token = generation.current;
    const {ctx, master, enabled, config} = sound;
    if (!ctx || !master || !enabled || config.muted || !config.volume) return;
    buffers.current.get(key)?.then(buffer => {
      if (token !== generation.current || ctx.state === 'closed' || sound.config.muted) return;
      const s = ctx.createBufferSource();
      s.buffer = buffer;
      s.connect(master);
      s.onended = () => {
        s.disconnect();
        if (source.current === s) source.current = undefined;
      };
      source.current = s;
      s.start();
    }).catch(() => {});
  }
  return { play, stop };
}
