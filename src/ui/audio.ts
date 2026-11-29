/**
 * 소리. Web Audio로 톱니파 + 삼각파를 섞고 로우패스 필터를 건다.
 * 원본 이름과의 대응: ac → audioContext, tone → playTone, play → playNotes
 */
import type { PlayMode } from '../quiz/index.ts';

export interface AudioSettings {
  sound: boolean;
  octaveUp: boolean;
  guitar: boolean;
}

export interface ToneSpec {
  midi: number;
  /** 지금부터 몇 초 뒤에 시작 */
  start: number;
  /** 길이(초) */
  duration: number;
  volume?: number | undefined;
}

let context: AudioContext | null = null;
let master: DynamicsCompressorNode | null = null;

interface WindowWithAudio {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

/** 오디오 컨텍스트를 만들거나 깨운다. 사용자 조작 안에서 불러야 소리가 난다. */
export function audioContext(): AudioContext | null {
  if (!context) {
    const audioWindow = window as unknown as WindowWithAudio;
    const audioContextClass = audioWindow.AudioContext ?? audioWindow.webkitAudioContext;
    if (!audioContextClass) return null;
    context = new audioContextClass();
    master = context.createDynamicsCompressor();
    master.threshold.value = -18;
    master.ratio.value = 4;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

const midiToHz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** 소리가 밝게 시작해서 어두워지도록 필터를 내린다. 기타가 더 밝다. */
function brightnessFilter(audio: AudioContext, at: number, guitar: boolean): BiquadFilterNode {
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 2.5;
  filter.frequency.setValueAtTime(guitar ? 3800 : 2200, at);
  filter.frequency.exponentialRampToValueAtTime(guitar ? 1200 : 520, at + 0.35);
  return filter;
}

/** 빠르게 켜지고, 조금 줄어든 뒤, 길이만큼 사라지는 볼륨 */
function volumeEnvelope(audio: AudioContext, at: number, spec: ToneSpec): GainNode {
  const gain = audio.createGain();
  const peak = spec.volume ?? 0.32;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(peak * 0.35, at + 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + spec.duration);
  return gain;
}

export function playTone(settings: AudioSettings, spec: ToneSpec): void {
  const audio = audioContext();
  if (!audio || !settings.sound || !master) return;
  const frequency = midiToHz(spec.midi + (settings.octaveUp ? 12 : 0));
  const at = audio.currentTime + spec.start;

  const saw = audio.createOscillator();
  saw.type = 'sawtooth';
  saw.frequency.value = frequency;
  const triangle = audio.createOscillator();
  triangle.type = 'triangle';
  triangle.frequency.value = frequency;
  const triangleLevel = audio.createGain();
  triangleLevel.gain.value = 0.7;

  const filter = brightnessFilter(audio, at, settings.guitar);
  const envelope = volumeEnvelope(audio, at, spec);
  saw.connect(filter);
  triangle.connect(triangleLevel);
  triangleLevel.connect(filter);
  filter.connect(envelope);
  envelope.connect(master);

  for (const oscillator of [saw, triangle]) {
    oscillator.start(at);
    oscillator.stop(at + spec.duration + 0.05);
  }
}

/** 'chord': 한 음씩 펼친 뒤 다 같이 / 'mel': 한 음씩 (음이 많으면 더 빠르게) */
export function playNotes(
  settings: AudioSettings,
  midis: readonly number[] | null,
  mode?: PlayMode,
): void {
  if (!midis?.length) return;
  if (mode === 'chord') {
    midis.forEach((midi, i) => {
      playTone(settings, { midi, start: i * 0.28, duration: 1.0, volume: 0.24 });
    });
    const together = midis.length * 0.28 + 0.15;
    midis.forEach((midi) => {
      playTone(settings, { midi, start: together, duration: 1.6, volume: 0.17 });
    });
    return;
  }
  const many = midis.length > 3;
  midis.forEach((midi, i) => {
    playTone(settings, { midi, start: i * (many ? 0.32 : 0.55), duration: many ? 0.55 : 0.9 });
  });
}
