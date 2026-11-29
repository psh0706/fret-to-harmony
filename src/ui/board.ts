/**
 * 지판 그리기.
 * 원본 이름과의 대응: boardHTML → boardHtml, mkHTML → markHtml, setMark → setMark
 */
import type { Mark, QuizContext } from '../quiz/index.ts';
import { at, range } from '../shared/array.ts';
import { INSTRUMENTS, MAX_FRET, stringsOf } from '../theory/index.ts';

export interface BoardOptions {
  marks?: readonly Mark[];
  highlightString?: number | undefined;
  /** 보기 고르기 문제처럼 누를 수 없는 지판 */
  locked?: boolean;
}

/** 칸에 찍는 이름표. 'C#/D♭'처럼 두 이름이면 두 줄로 */
export function markHtml(label: string, style = ''): string {
  const twoNames = label.includes('/');
  const text = twoNames ? label.split('/').join('<br>') : label;
  return `<span class="mk ${style}${twoNames ? ' two' : ''}">${text}</span>`;
}

/** 프렛 폭: 0프렛, 1프렛은 고정, 그 뒤로 조금씩 좁아진다 */
function columnWidths(): string {
  const widths = ['2.4rem', '2.5rem'];
  for (let fret = 1; fret <= MAX_FRET; fret++) {
    widths.push(`minmax(2.35rem,${Math.pow(0.955, fret - 1).toFixed(3)}fr)`);
  }
  return widths.join(' ');
}

/** 줄 굵기(px). 굵은 줄부터 */
const STRING_THICKNESS = { guitar: [3.2, 2.7, 2.2, 1.6, 1.3, 1], bass: [4, 3.2, 2.5, 1.9] };

function cellHtml(ctx: QuizContext, stringIndex: number, fret: number, options: BoardOptions) {
  const placed = options.marks?.find((mark) => mark.string === stringIndex && mark.fret === fret);
  const thickness = at(STRING_THICKNESS[ctx.instrument], stringIndex);
  const classes = [
    'cell',
    fret === 0 ? ' open' : '',
    fret % 2 && fret ? '' : ' alt',
    options.highlightString === stringIndex ? ' rowhi' : '',
  ].join('');
  return (
    `<button type="button" class="${classes}" style="--th:${thickness}px" ` +
    `data-string="${stringIndex}" data-fret="${fret}" ` +
    `aria-label="${ctx.stringName(stringIndex)} ${fret}프렛">` +
    `${placed ? markHtml(placed.label, placed.style) : ''}</button>`
  );
}

function fretNumberHtml(fret: number): string {
  const dot = [3, 5, 7, 9].includes(fret) ? ' dot' : '';
  const doubleDot = fret === 12 ? ' dot2' : '';
  return `<div class="fnum${dot}${doubleDot}">${fret}</div>`;
}

/** 얇은 줄이 위에 오도록 그린다 */
export function boardHtml(ctx: QuizContext, options: BoardOptions = {}): string {
  const strings = stringsOf(ctx.instrument);
  const frets = range(MAX_FRET + 1);
  const rows = range(ctx.stringCount)
    .reverse()
    .map((stringIndex) => {
      const info = at(strings, stringIndex);
      const label = `<div class="slabel"><b>${info.name}</b><small>${info.number}번</small></div>`;
      return label + frets.map((fret) => cellHtml(ctx, stringIndex, fret, options)).join('');
    })
    .join('');
  const name = INSTRUMENTS[ctx.instrument].name;
  return (
    '<div class="board-wrap">' +
    `<div class="board${options.locked ? ' locked' : ''}" ` +
    `style="grid-template-columns:${columnWidths()}" role="grid" aria-label="${name} 지판">` +
    rows +
    '<div></div>' +
    frets.map(fretNumberHtml).join('') +
    '</div></div>'
  );
}

export function setMark(
  root: ParentNode,
  cell: { string: number; fret: number },
  label: string,
  style: string,
): void {
  const element = root.querySelector(
    `.cell[data-string="${cell.string}"][data-fret="${cell.fret}"]`,
  );
  if (element) element.innerHTML = markHtml(label, style);
}
