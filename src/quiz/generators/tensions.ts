/**
 * 월드 9: 텐션.
 *
 * 원본 이름과의 대응: g92 → tensionNoteOf, g93 → toneTensionOrAvoid
 */
import { at, lookup } from '../../shared/array.ts';
import * as theory from '../../theory/index.ts';
import { choiceQuestion } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import { chordMidis } from '../explain.ts';
import { bold, para } from '../html.ts';
import type { ChoiceQuestion } from '../types.ts';

const name = theory.noteName;
const symbol = theory.chordSymbol;
const tonesString = theory.chordTonesString;
/** 9 = 2음, 11 = 4음, 13 = 6음 */
const SCALE_DEGREE_OF_TENSION: Readonly<Record<number, number>> = { 9: 2, 11: 4, 13: 6 };

function explainTension(
  root: theory.Note,
  quality: theory.Quality,
  tension: theory.Tension,
  note: theory.Note,
) {
  const [degree] = theory.TENSIONS[tension];
  const base = lookup(SCALE_DEGREE_OF_TENSION, degree);
  const letter = at(theory.LETTERS, (root.letter + base - 1) % 7);
  // '♭9'처럼 숫자 앞에 변화표가 있으면 그것도 붙인다
  const accidental = tension.length > String(degree).length ? `, 거기에 ${tension.charAt(0)}` : '';
  return (
    para(
      `${degree}th = ${base}음을 한 옥타브 위로. ` +
        `${name(root)}에서 ${base}도 위 글자 = ${letter}${accidental} → ${bold(name(note))}`,
    ) +
    para(
      `${symbol(root, quality)} = ${tonesString(theory.chordTones(root, quality))} + ` +
        `${tension}(${name(note)})`,
    )
  );
}

/** 9-2 코드의 텐션 음 찾기 */
export function tensionNoteOf(ctx: QuizContext): ChoiceQuestion | undefined {
  for (let attempt = 0; attempt < 60; attempt++) {
    const quality = ctx.pick<theory.Quality>(['maj7', 'm7', 'dom7', 'dom7']);
    const keys: readonly string[] = theory.isMinorish(quality)
      ? theory.MINOR_KEYS
      : theory.MAJOR_KEYS;
    const root = theory.parseNote(ctx.pick(keys));
    const tension = ctx.pick(lookup(theory.AVAILABLE_TENSIONS, quality));
    const note = theory.tensionNote(root, tension);
    if (theory.hasDoubleAccidental([note])) continue;

    const otherTensions = theory.TENSION_KEYS.filter((other) => other !== tension)
      .map((other) => theory.tensionNote(root, other))
      .filter((note) => !theory.hasDoubleAccidental([note]))
      .map(name);
    const enharmonic = theory.enharmonic(note);
    const [, semitones] = theory.TENSIONS[tension];
    return choiceQuestion(ctx, {
      key: `tn${name(root)}${quality}${tension}`,
      kind: '텐션 음',
      prompt: `${bold(symbol(root, quality))}의 ${bold(tension)} 텐션 음은?`,
      correct: name(note),
      wrong: [...(enharmonic ? [name(enharmonic)] : []), ...ctx.shuffle(otherTensions)],
      explain: explainTension(root, quality, tension, note),
      play: [...chordMidis(ctx, root, quality), ctx.baseMidi + theory.pitchClass(root) + semitones],
      playMode: 'chord',
    });
  }
  return undefined;
}

type NoteCategory = 'tone' | 'ten' | 'avoid';
const CATEGORY_LABELS: Readonly<Record<NoteCategory, string>> = {
  tone: '코드음',
  ten: '사용 가능한 텐션',
  avoid: '어보이드 노트',
};

/** 문제에 낼 음과 그 음이 왜 그 분류인지 */
function pickNote(
  ctx: QuizContext,
  root: theory.Note,
  quality: theory.Quality,
  category: NoteCategory,
) {
  const tones = theory.chordTones(root, quality);
  if (category === 'tone') {
    const i = 1 + ctx.randomInt(3);
    const note = at(tones, i);
    return { note, why: `${name(note)}는 ${at([3, 5, 7], i - 1)}음, 코드음이에요.` };
  }
  if (category === 'ten') {
    const choices: theory.Tension[] =
      quality === 'maj7' ? ['9', '13', '#11'] : ['9', '13', '♭9', '#11'];
    const tension = ctx.pick(choices);
    const note = theory.tensionNote(root, tension);
    const chordKind = quality === 'maj7' ? 'maj7' : '도미넌트7';
    return { note, why: `${name(note)} = ${tension}. ${chordKind}에 쓸 수 있는 텐션이에요.` };
  }
  const note = theory.tensionNote(root, '11');
  const third = name(at(tones, 1));
  return {
    note,
    why: `${name(note)} = 11. 3음 ${third}의 바로 반음 위라 부딪혀요 → 어보이드 노트.`,
  };
}

/** 9-3 이 음은 코드음 / 사용 가능한 텐션 / 어보이드 노트 중 무엇인가 */
export function toneTensionOrAvoid(ctx: QuizContext): ChoiceQuestion | undefined {
  for (let attempt = 0; attempt < 60; attempt++) {
    const quality = ctx.pick<theory.Quality>(['maj7', 'dom7']);
    const root = theory.parseNote(ctx.pick<string>(theory.MAJOR_KEYS));
    const category = ctx.pick<NoteCategory>(['tone', 'ten', 'ten', 'avoid']);
    const { note, why } = pickNote(ctx, root, quality, category);
    if (theory.hasDoubleAccidental([note])) continue;
    const labels = Object.values(CATEGORY_LABELS);
    const summary =
      quality === 'maj7'
        ? 'maj7 텐션: 9, #11, 13 / 어보이드: 11'
        : '도미넌트7 텐션: 9, 13 (+ ♭9 #9 #11 ♭13) / 어보이드: 11';
    return choiceQuestion(ctx, {
      key: `cl${name(root)}${quality}${name(note)}`,
      kind: '텐션 판단',
      prompt: `${bold(symbol(root, quality))} 위에서 ${bold(name(note))}는?`,
      correct: CATEGORY_LABELS[category],
      wrong: labels,
      wrongCount: 2,
      fixedOrder: labels,
      explain:
        para(`${symbol(root, quality)} = ${tonesString(theory.chordTones(root, quality))}`) +
        para(why) +
        para(summary),
    });
  }
  return undefined;
}
