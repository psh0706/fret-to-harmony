/**
 * 화면 이동. 화면 모듈끼리 서로 import하면 순환이 생겨서, 시작할 때 한 번 등록해 두고 쓴다.
 */
export interface Navigation {
  home(): void;
  lesson(stageIndex: number): void;
  playStage(stageIndex: number): void;
  playReview(): void;
}

let registered: Navigation | undefined;

export function registerNavigation(navigation: Navigation): void {
  registered = navigation;
}

export function navigate(): Navigation {
  if (!registered) throw new Error('화면 이동이 등록되기 전에 호출됨');
  return registered;
}
