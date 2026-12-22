import { $, bindStepper, stepperHTML, tape } from 'learn';

/* =====================================================================
   1. Example lesson: replace. Pattern: one short sentence -> picture -> terms (.lgd) -> try it -> remember.
   ===================================================================== */
const s1 = { s: 0 };

export default {
  title: 'First lesson',
  ref: 'source: chapter ...',
  idea: 'One sentence: what the reader takes away from the lesson.',
  html: String.raw`
  <h3>What the picture shows</h3>
  <p>One short sentence before the picture.</p>
  <div class="fig" id="l1-fig"></div>
  <div class="lgd"><span><b>term</b></span><span>what it is, in one line, with a number.</span></div>
  <h3>Try it</h3>
  ${stepperHTML('l1')}
  <div class="say" id="l1-say"></div>`,
  remember: ['The first thing to remember.'],
  init() {
    const t = 'abracadabra',
      p = 'cad',
      max = t.length - p.length;

    bindStepper(
      'l1',
      s1,
      () => max,
      () => {
        const i = s1.s,
          ok = t.slice(i, i + p.length) === p;

        $('#l1-fig').innerHTML = tape(
          t,
          p,
          i,
          [...p].map((c, k) => (t[i + k] === c ? 'ok' : 'bad')),
        );
        $('#l1-say').innerHTML = `Position ${i}: ${ok ? '<b>match</b>' : 'no match'}.`;
      },
    )(0);
  },
};
