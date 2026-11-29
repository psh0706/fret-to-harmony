/** DOM 도우미 */

export function query(selector: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(selector);
}

export function mustQuery(selector: string): HTMLElement {
  const element = query(selector);
  if (!element) throw new Error(`화면에 ${selector}가 없음`);
  return element;
}

export const appRoot = (): HTMLElement => mustQuery('#app');

export function onClick(element: Element | null, handler: (event: MouseEvent) => void): void {
  if (element instanceof HTMLElement) element.onclick = handler;
}

export function scrollToTop(): void {
  window.scrollTo(0, 0);
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

/** 화면 아래에 잠깐 뜨는 알림 */
export function toast(text: string): void {
  const element = mustQuery('#toast');
  element.textContent = text;
  element.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    element.classList.remove('on');
  }, 1400);
}

export const starsHtml = (count: number): string =>
  [1, 2, 3].map((i) => `<span class="${i <= count ? 'on' : ''}">★</span>`).join('');
