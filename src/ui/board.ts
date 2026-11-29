/**
 * 지판 그리기. 원본 boardHTML, mkHTML, setMark.
 */
import type { Mark, QuizContext } from '../quiz/index.ts';
import { INSTRUMENTS, MAX_FRET, stringsOf } from '../theory/index.ts';

export interface BoardOptions {
  marks?: readonly Pick<Mark, 's' | 'f' | 'label' | 'cls'>[];
  rowHi?: number | undefined;
  locked?: boolean;
}

export function mkHTML(label: string, cls?: string): string {
  const two = String(label).includes('/');
  return `<span class="mk ${cls || ''}${two ? ' two' : ''}">${two ? label.split('/').join('<br>') : label}</span>`;
}

export function boardHTML(c: QuizContext, o: BoardOptions = {}): string {
  const marks: Record<string, Pick<Mark, 'label' | 'cls'>> = {};
  (o.marks || []).forEach((m) => (marks[m.s + '-' + m.f] = m));
  const cols = ['2.4rem', '2.5rem'];
  for (let f = 1; f <= MAX_FRET; f++)
    cols.push(`minmax(2.35rem,${Math.pow(0.955, f - 1).toFixed(3)}fr)`);
  const th = c.isGtr() ? [3.2, 2.7, 2.2, 1.6, 1.3, 1] : [4, 3.2, 2.5, 1.9];
  const strings = stringsOf(c.inst);
  let h = `<div class="board-wrap"><div class="board${o.locked ? ' locked' : ''}" style="grid-template-columns:${cols.join(' ')}" role="grid" aria-label="${INSTRUMENTS[c.inst].name} 지판">`;
  for (let s = c.NS() - 1; s >= 0; s--) {
    h += `<div class="slabel"><b>${strings[s]!.name}</b><small>${strings[s]!.number}번</small></div>`;
    for (let f = 0; f <= MAX_FRET; f++) {
      const mk = marks[s + '-' + f];
      h += `<button type="button" class="cell${f === 0 ? ' open' : ''}${f % 2 && f ? '' : ' alt'}${o.rowHi === s ? ' rowhi' : ''}" style="--th:${th[s]}px" data-s="${s}" data-f="${f}" aria-label="${c.sName(s)} ${f}프렛">${mk ? mkHTML(mk.label, mk.cls) : ''}</button>`;
    }
  }
  h += '<div></div>';
  for (let f = 0; f <= MAX_FRET; f++)
    h += `<div class="fnum${[3, 5, 7, 9].includes(f) ? ' dot' : ''}${f === 12 ? ' dot2' : ''}">${f}</div>`;
  return h + '</div></div>';
}

export function setMark(root: ParentNode, s: number, f: number, label: string, cls: string): void {
  const cell = root.querySelector(`.cell[data-s="${s}"][data-f="${f}"]`);
  if (cell) cell.innerHTML = mkHTML(label, cls);
}
