/**
 * 월드 3: 스케일.
 *
 * 원본 이름과의 대응: g32 → majorScaleNotes, g33 → keySignatureQuestion,
 * g34 → relativeKeys, g35 → scaleOnFretboard, g36 → hearScale
 */
import { at } from '../../shared/array.ts';
import * as theory from '../../theory/index.ts';
import { boardQuestion, choiceQuestion } from '../builders.ts';
import type { QuizContext } from '../context.ts';
import {
  keySignatureFormula,
  keySignatureLabelOf,
  keyWithSignatureLabel,
  scaleLine,
  scaleMidis,
} from '../explain.ts';
import { bold, para } from '../html.ts';
import type { BoardQuestion, ChoiceQuestion } from '../types.ts';

const name = theory.noteName;
const parse = theory.parseNote;
const MAJOR_KEYS: readonly string[] = theory.MAJOR_KEYS;
const MINOR_KEYS: readonly string[] = theory.MINOR_KEYS;
const MAJOR_STEPS = '온-온-반-온-온-온-반';
const MINOR_STEPS = '온-반-온-온-반-온-온';
const notesString = (notes: readonly theory.Note[]) => notes.map(name).join(' ');
const isPresent = (value: string | null): value is string => value !== null;

/** 같은 글자에서 변화표만 하나 더하거나 뺀 이름 (겹변화표가 되면 빼기) */
function shiftedAccidental(note: theory.Note, delta: number): string | null {
  const acc = note.acc + delta;
  return Math.abs(acc) <= 1 ? name({ letter: note.letter, acc }) : null;
}

function majorScaleDegree(ctx: QuizContext, key: string, scale: theory.Note[], explain: string) {
  const degree = 1 + ctx.randomInt(6);
  const note = at(scale, degree);
  const enharmonic = theory.enharmonic(note);
  const wrong = [
    enharmonic ? name(enharmonic) : null,
    shiftedAccidental(note, 1),
    shiftedAccidental(note, -1),
    name(at(scale, (degree % 6) + 1)),
  ].filter(isPresent);
  return choiceQuestion(ctx, {
    key: `sc${key}-${degree}`,
    kind: '메이저 스케일',
    prompt: `${bold(`${key} 메이저 스케일`)}의 ${bold(`${degree + 1}음`)}은?`,
    correct: name(note),
    wrong: ctx.shuffle(wrong),
    explain,
    play: scaleMidis(ctx, parse(key), theory.MAJOR),
  });
}

/** 3-2 메이저 스케일 구성음. 65%는 "n음은?", 나머지는 "맞는 스케일은?" */
export function majorScaleNotes(ctx: QuizContext): ChoiceQuestion | undefined {
  for (let attempt = 0; attempt < 50; attempt++) {
    const key = ctx.pick(MAJOR_KEYS);
    const root = parse(key);
    const scale = theory.scale(root, theory.MAJOR);
    const explain = scaleLine(
      scale,
      para(`${MAJOR_STEPS}. 글자는 하나씩만, 같은 글자가 두 번 나오지 않아요.`),
    );
    if (ctx.random() < 0.65) return majorScaleDegree(ctx, key, scale, explain);

    // 틀린 스케일 1: 한 음을 이웃 글자 이름으로 / 틀린 스케일 2: 4음을 반음 올림
    const misspelled = scale.slice();
    const j = 1 + ctx.randomInt(6);
    const enharmonic = theory.enharmonic(at(misspelled, j));
    if (!enharmonic) continue;
    misspelled[j] = enharmonic;
    const raisedFourth = scale.slice();
    raisedFourth[3] = theory.noteAbove(root, 4, 6);
    if (theory.hasDoubleAccidental(raisedFourth)) continue;
    return choiceQuestion(ctx, {
      key: `scf${key}`,
      kind: '메이저 스케일',
      prompt: `${bold(`${key} 메이저 스케일`)}로 맞는 것은?`,
      correct: notesString(scale),
      wrong: [
        notesString(theory.scale(root, theory.NATURAL_MINOR)),
        notesString(misspelled),
        notesString(raisedFourth),
      ],
      explain,
      play: scaleMidis(ctx, root, theory.MAJOR),
    });
  }
  return undefined;
}

function signatureSteps(key: string): string {
  const { type, count } = theory.keySignature(key);
  const scale = theory.scale(parse(key), theory.MAJOR);
  const altered = scale.filter((note) => note.acc !== 0).map(name);
  const ordered = (type === '#' ? theory.SHARP_ORDER : theory.FLAT_ORDER)
    .slice(0, count)
    .map((letter) => letter + type);
  const order = type === '#' ? 'F C G D A E B' : 'B E A D G C F';
  const steps = count
    ? para(`② ${type}이 붙은 음을 고르면: ${altered.join(' ')} → ${bold(`${type} ${count}개`)}`) +
      para(`③ ${type} 붙는 순서(${order})대로 정리하면 ${bold(ordered.join(' '))}`)
    : para(`② #/♭이 붙은 음이 없어요 → ${bold('조표 없음')}`);
  return (
    para(`① ${bold(`${key} 메이저 스케일`)}을 적어요`) +
    scaleLine(scale) +
    steps +
    keySignatureFormula(key)
  );
}

function keyFromSignatureSteps(key: string): string {
  const { type, count } = theory.keySignature(key);
  const scale = theory.scale(parse(key), theory.MAJOR);
  if (!count) {
    return para(`조표가 없다 = #/♭ 없이 자연음만 쓰는 키 → ${bold('C 메이저')}`) + scaleLine(scale);
  }
  const ordered = (type === '#' ? theory.SHARP_ORDER : theory.FLAT_ORDER)
    .slice(0, count)
    .map((letter) => letter + type);
  return (
    para(`① ${type || '#/♭'} 붙는 순서로 ${count}개 세면 ${bold(ordered.join(' '))}`) +
    keySignatureFormula(key).replace('<p>공식:', '<p>② 공식:') +
    para(`③ ${key} 메이저 스케일로 확인`) +
    scaleLine(scale)
  );
}

/** 3-3 조표. 55%는 "키 → 조표", 나머지는 "조표 → 키" */
export function keySignatureQuestion(ctx: QuizContext): ChoiceQuestion {
  const key = ctx.pick(MAJOR_KEYS);
  const { type, count } = theory.keySignature(key);
  const label = theory.keySignatureLabel(type, count);
  const play = scaleMidis(ctx, parse(key), theory.MAJOR);

  if (ctx.random() < 0.55) {
    const sign = type || '#';
    const other = sign === '#' ? '♭' : '#';
    return choiceQuestion(ctx, {
      key: `ks${key}`,
      kind: '조표',
      prompt: `${bold(`${key} 메이저`)}의 조표는?`,
      correct: label,
      wrong: [
        theory.keySignatureLabel(sign, Math.max(0, count - 1)),
        theory.keySignatureLabel(sign, Math.min(6, count + 1)),
        theory.keySignatureLabel(other, Math.max(1, count)),
      ],
      explainWrong: (picked) => {
        const owner = keyWithSignatureLabel(picked);
        return owner
          ? `${picked}는 ${bold(`${owner} 메이저`)}의 조표예요.`
          : `${picked} 조표를 가진 메이저 키는 이 게임 범위에 없어요.`;
      },
      explain: signatureSteps(key),
      play,
    });
  }
  const otherKeys = ctx.shuffle(MAJOR_KEYS.filter((other) => other !== key)).slice(0, 3);
  return choiceQuestion(ctx, {
    key: `kr${key}`,
    kind: '조표',
    prompt: `조표가 ${bold(label)}인 메이저 키는?`,
    correct: `${key} 메이저`,
    wrong: otherKeys.map((other) => `${other} 메이저`),
    explainWrong: (picked) => {
      const pickedKey = picked.replace(' 메이저', '');
      return `${picked}의 조표는 ${bold(keySignatureLabelOf(pickedKey))}예요. 문제는 ${label}.`;
    },
    explain: keyFromSignatureSteps(key),
    play,
  });
}

function relativeMinorOfMajor(ctx: QuizContext): ChoiceQuestion {
  const key = ctx.pick(MAJOR_KEYS);
  const scale = theory.scale(parse(key), theory.MAJOR);
  const sixth = name(at(scale, 5));
  return choiceQuestion(ctx, {
    key: `rm${key}`,
    kind: '나란한조',
    prompt: `${bold(`${key} 메이저`)}와 같은 음을 쓰는 마이너 키(나란한조)는?`,
    correct: `${sixth} 마이너`,
    wrong: [`${name(at(scale, 2))} 마이너`, `${key} 마이너`, `${name(at(scale, 1))} 마이너`],
    explainWrong: (picked) => {
      const minorKey = picked.replace(' 마이너', '');
      const relative = name(at(theory.scale(parse(minorKey), theory.NATURAL_MINOR), 2));
      return `${picked}의 나란한 메이저는 ${bold(`${relative} 메이저`)}예요. ${key} 메이저와는 쓰는 음이 달라요.`;
    },
    explain: scaleLine(
      scale,
      para(
        `메이저 스케일의 ${bold('6음')}에서 시작하면 나란한조 마이너. ` +
          `${key}의 6음 = ${bold(sixth)}`,
      ),
    ),
  });
}

function relativeMajorOfMinor(ctx: QuizContext): ChoiceQuestion {
  const key = ctx.pick(MINOR_KEYS);
  const scale = theory.scale(parse(key), theory.NATURAL_MINOR);
  const third = name(at(scale, 2));
  return choiceQuestion(ctx, {
    key: `rM${key}`,
    kind: '나란한조',
    prompt: `${bold(`${key} 마이너`)}와 같은 음을 쓰는 메이저 키는?`,
    correct: `${third} 메이저`,
    wrong: [`${key} 메이저`, `${name(at(scale, 4))} 메이저`, `${name(at(scale, 5))} 메이저`],
    explainWrong: (picked) => {
      const majorKey = picked.replace(' 메이저', '');
      const relative = name(at(theory.scale(parse(majorKey), theory.MAJOR), 5));
      return `${picked}의 나란한 마이너는 ${bold(`${relative} 마이너`)}예요. ${key} 마이너와는 쓰는 음이 달라요.`;
    },
    explain: scaleLine(
      scale,
      para(
        `마이너 스케일의 ${bold('3음')}에서 시작하면 나란한 메이저. ` +
          `${key} 마이너의 3음 = ${bold(third)}`,
      ),
    ),
  });
}

function naturalMinorDegree(ctx: QuizContext): ChoiceQuestion | undefined {
  for (let attempt = 0; attempt < 40; attempt++) {
    const key = ctx.pick(MINOR_KEYS);
    const root = parse(key);
    const scale = theory.scale(root, theory.NATURAL_MINOR);
    const degree = ctx.pick([2, 5, 6, 1, 3]);
    const note = at(scale, degree);
    const majorNote = at(theory.scale(root, theory.MAJOR), degree);
    const enharmonic = theory.enharmonic(note);
    const wrong = [
      name(majorNote),
      enharmonic ? name(enharmonic) : null,
      name(at(scale, (degree % 6) + 1)),
    ].filter(isPresent);
    if (theory.hasDoubleAccidental([majorNote])) continue;
    const letter = at(theory.LETTERS, note.letter);
    return choiceQuestion(ctx, {
      key: `nm${key}-${degree}`,
      kind: '내추럴 마이너',
      prompt: `${bold(`${key} 내추럴 마이너 스케일`)}의 ${bold(`${degree + 1}음`)}은?`,
      correct: name(note),
      wrong,
      explainWrong: (picked) => {
        if (picked === name(majorNote)) {
          return `${picked}는 ${key} ${bold('메이저')} 스케일의 ${degree + 1}음이에요. 마이너는 3·6·7음이 반음 낮아요.`;
        }
        if (!picked.startsWith(letter)) {
          return (
            `${degree + 1}음의 글자는 ${bold(letter)}여야 해요 (${key}부터 글자 ${degree + 1}번째). ` +
            '같은 높이라도 글자가 다르면 틀린 이름이에요.'
          );
        }
        return `${picked}는 다른 자리 음이에요.`;
      },
      explain: scaleLine(
        scale,
        para(`${MINOR_STEPS}. 같은 근음 메이저보다 3·6·7음이 반음 낮아요.`),
      ),
      play: scaleMidis(ctx, root, theory.NATURAL_MINOR),
    });
  }
  return undefined;
}

/** 3-4 마이너 스케일과 나란한조. 세 종류 중 하나 */
export function relativeKeys(ctx: QuizContext): ChoiceQuestion | undefined {
  const variant = ctx.randomInt(3);
  if (variant === 0) return relativeMinorOfMajor(ctx);
  if (variant === 1) return relativeMajorOfMinor(ctx);
  return naturalMinorDegree(ctx);
}

/** 3-5 지판 스케일: 근음에서 한 옥타브 위 근음까지 7음 */
export function scaleOnFretboard(ctx: QuizContext): BoardQuestion | undefined {
  for (let attempt = 0; attempt < 80; attempt++) {
    const stringIndex = ctx.randomInt(Math.min(2, ctx.stringCount - 2));
    const fret = 1 + ctx.randomInt(7);
    const midi = ctx.midiAt(stringIndex, fret);
    const minor = ctx.random() < 0.35;
    const steps = minor ? theory.NATURAL_MINOR : theory.MAJOR;
    const root = theory.spellRoot(ctx.pitchClassAt(stringIndex, fret), minor);
    const scale = theory.scale(root, steps);
    if (theory.hasDoubleAccidental(scale)) continue;
    const targets = [...steps.slice(1), 12].map((semis, i) => ({
      cells: ctx.findCells((onString, atFret) => ctx.midiAt(onString, atFret) === midi + semis),
      label: i === 6 ? name(root) : name(at(scale, i + 1)),
    }));
    if (targets.some((target) => !target.cells.length)) continue;
    const scaleName = minor ? '내추럴 마이너' : '메이저';
    return boardQuestion({
      key: `bs${stringIndex}-${fret}-${String(minor)}`,
      kind: '지판 스케일',
      prompt:
        `근음 ${bold(name(root))}에서 ${bold(`${scaleName} 스케일`)} ` +
        '나머지 7음을 모두 누르세요 (한 옥타브 위 근음까지)',
      marks: [{ string: stringIndex, fret: fret, label: name(root), style: 'root' }],
      targets,
      explain: scaleLine(
        [...scale, root],
        para(`${minor ? MINOR_STEPS : MAJOR_STEPS} · 온음 = 2프렛, 반음 = 1프렛.`) +
          para('한 줄에서 3~4음 치고 얇은 쪽 줄로 넘어가면 손 이동이 적어요.'),
      ),
      play: scaleMidis(ctx, root, steps),
      answer: notesString([...scale.slice(1), root]),
    });
  }
  return undefined;
}

/** 3-6 귀로 스케일 듣기 */
export function hearScale(ctx: QuizContext): ChoiceQuestion {
  const minor = ctx.random() < 0.5;
  const root = parse(ctx.pick(['C', 'D', 'E', 'F', 'G', 'A']));
  const steps = minor ? theory.NATURAL_MINOR : theory.MAJOR;
  const options = ['메이저 스케일', '내추럴 마이너 스케일'];
  return choiceQuestion(ctx, {
    key: `es${String(ctx.random())}`,
    kind: '귀로 듣기',
    prompt: '이 스케일은?',
    correct: minor ? '내추럴 마이너 스케일' : '메이저 스케일',
    wrong: [minor ? '메이저 스케일' : '내추럴 마이너 스케일'],
    fixedOrder: options,
    explain:
      para(`정답: ${bold(`${name(root)} ${minor ? '내추럴 마이너' : '메이저'}`)}`) +
      scaleLine(theory.scale(root, steps)) +
      para('3음에서 갈려요. 메이저는 3음이 밝게, 마이너는 어둡게 들려요.'),
    play: scaleMidis(ctx, root, steps),
    listening: true,
  });
}
