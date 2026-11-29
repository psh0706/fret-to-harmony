/** 지금 설정(소리 켬/끔, 옥타브 올림, 악기)으로 소리 내기 */
import type { PlayMode } from '../quiz/index.ts';
import { type AudioSettings, playNotes as playWith, playTone as toneWith } from './audio.ts';
import { progress, quizContext } from './state.ts';

const settings = (): AudioSettings => ({
  sound: progress.sound,
  octaveUp: progress.octUp,
  guitar: quizContext().isGuitar,
});

export const playNotes = (midis: readonly number[] | null, mode?: PlayMode): void => {
  playWith(settings(), midis, mode);
};

export const playTone = (midi: number, start: number, duration: number, volume?: number): void => {
  toneWith(settings(), { midi, start, duration, volume });
};
