export interface GameResult { score?: number; stars?: 1 | 2 | 3 }
export interface GameProps { onComplete: (result?: GameResult) => void; onExit: () => void }
export type Region = 'gangwon' | 'chungcheong' | 'gyeongsang' | 'jeolla' | 'jeju';
export type Place = Region | 'dragon-palace' | 'seoul' | 'heaven';
export type Screen = 'title' | 'prologue' | 'map' | 'intro' | 'stage' | 'reward' | 'palace' | 'ending' | 'result';
export interface Progress { version: 1; started: boolean; records: Partial<Record<Region, GameResult>>; pieces: Region[]; current: Place; elapsed: number; finished: boolean }
export interface Settings { volume: number; muted: boolean }
