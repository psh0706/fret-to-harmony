/**
 * 소리. Web Audio로 톱니파 + 삼각파를 섞고 로우패스 필터를 건다. 원본 ac, tone, play.
 */
import type { PlayMode } from '../quiz/index.ts';

export interface AudioSettings {
  sound: boolean;
  octUp: boolean;
  guitar: boolean;
}

let AC: AudioContext | null = null;
let MASTER: DynamicsCompressorNode | null = null;

type AudioContextCtor = typeof AudioContext;

/** 오디오 컨텍스트를 만들거나 깨운다. 사용자 조작 안에서 불러야 소리가 난다. */
export function ac(): AudioContext | null {
  if (!AC) {
    const w = window as unknown as {
      AudioContext?: AudioContextCtor;
      webkitAudioContext?: AudioContextCtor;
    };
    const C = w.AudioContext || w.webkitAudioContext;
    if (!C) return null;
    AC = new C();
    MASTER = AC.createDynamicsCompressor();
    MASTER.threshold.value = -18;
    MASTER.ratio.value = 4;
    MASTER.connect(AC.destination);
  }
  if (AC.state === 'suspended') void AC.resume();
  return AC;
}

export function tone(set: AudioSettings, m: number, t0: number, dur: number, vol?: number): void {
  const a = ac();
  if (!a || !set.sound || !MASTER) return;
  const f = 440 * Math.pow(2, (m + (set.octUp ? 12 : 0) - 69) / 12);
  const t = a.currentTime + t0;
  const o1 = a.createOscillator();
  o1.type = 'sawtooth';
  o1.frequency.value = f;
  const o2 = a.createOscillator();
  o2.type = 'triangle';
  o2.frequency.value = f;
  const lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 2.5;
  const top = set.guitar ? 3800 : 2200;
  const bot = set.guitar ? 1200 : 520;
  lp.frequency.setValueAtTime(top, t);
  lp.frequency.exponentialRampToValueAtTime(bot, t + 0.35);
  const g = a.createGain();
  const v = vol || 0.32;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + 0.008);
  g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const g2 = a.createGain();
  g2.gain.value = 0.7;
  o1.connect(lp);
  o2.connect(g2);
  g2.connect(lp);
  lp.connect(g);
  g.connect(MASTER);
  o1.start(t);
  o2.start(t);
  o1.stop(t + dur + 0.05);
  o2.stop(t + dur + 0.05);
}

export function play(set: AudioSettings, ms: readonly number[] | null, mode?: PlayMode): void {
  if (!ms || !ms.length) return;
  if (mode === 'chord') {
    ms.forEach((m, i) => tone(set, m, i * 0.28, 1.0, 0.24));
    ms.forEach((m) => tone(set, m, ms.length * 0.28 + 0.15, 1.6, 0.17));
  } else
    ms.forEach((m, i) =>
      tone(set, m, i * (ms.length > 3 ? 0.32 : 0.55), ms.length > 3 ? 0.55 : 0.9),
    );
}
