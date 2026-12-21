import { quizBind } from 'learn';

/* =====================================================================
   Last lesson: self-check. Quiz tests applying the idea, not recall.
   ===================================================================== */
const QUIZ = [
  {
    q: 'A question on applying the idea?',
    o: ['Right answer', 'Wrong answer'],
    a: 0,
    e: 'Why, in one sentence.',
  },
];

export default {
  title: 'Check yourself',
  ref: '',
  idea: 'Questions with an explanation after every answer.',
  html: String.raw`<div id="l99-quiz"></div><div class="say" id="l99-score"></div>`,
  remember: ['Could not answer: go back to the lesson on that topic.'],
  init() {
    quizBind('#l99-quiz', '#l99-score', QUIZ);
  },
};
