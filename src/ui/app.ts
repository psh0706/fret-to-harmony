/**
 * 화면 시작: 화면 이동을 등록하고, 저장된 악기로 홈을 그린다.
 */
import { registerNavigation } from './navigation.ts';
import { renderHome } from './screens/home.ts';
import { renderLesson } from './screens/lesson.ts';
import { bindKeyboard, startReview, startStage } from './screens/question.ts';
import { progress, setInstrument } from './state.ts';

export function start(): void {
  registerNavigation({
    home: renderHome,
    lesson: renderLesson,
    playStage: startStage,
    playReview: startReview,
  });
  setInstrument(progress.inst);
  bindKeyboard();
  renderHome();
}
