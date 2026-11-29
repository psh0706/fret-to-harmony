/**
 * 문제 문장과 풀이에 쓰는 작은 HTML 조각.
 * 출력은 원본과 글자 하나까지 같아야 하므로 공백이나 태그를 더하지 않는다.
 */

type Text = string | number;

export const bold = (text: Text): string => `<b>${String(text)}</b>`;
export const small = (text: Text): string => `<small>${String(text)}</small>`;
export const para = (html: Text): string => `<p>${String(html)}</p>`;
export const listItem = (html: Text): string => `<li>${String(html)}</li>`;
export const bulletList = (items: readonly string[]): string =>
  `<ul>${items.map(listItem).join('')}</ul>`;

/** 화살표로 이은 경로: 'C → D → E' */
export const arrows = (items: readonly string[]): string => items.join(' → ');
/** 경로 문단 */
export const pathPara = (items: readonly string[]): string =>
  `<p class="path">${arrows(items)}</p>`;
/** 번호 붙은 항목: 'C<small>1</small>' */
export const numbered = (label: string, n: number): string => label + small(n);

/** 머리글 행 + 값 행 하나짜리 표 */
export function table(head: readonly string[], row: readonly string[]): string {
  const headCells = head.map((cell) => `<th>${cell}</th>`).join('');
  const rowCells = row.map((cell) => `<td>${cell}</td>`).join('');
  return `<div class="tbl"><table><tr>${headCells}</tr><tr>${rowCells}</tr></table></div>`;
}
