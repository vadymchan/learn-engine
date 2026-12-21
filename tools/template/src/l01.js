/* =====================================================================
   1. Example lesson: replace. Pattern: one short sentence -> picture -> terms (.lgd) -> try it -> remember.
   ===================================================================== */
const s1 = { s: 0 };
L.push({
  title: 'Перший урок',
  ref: 'джерело: розділ ...',
  idea: 'Одне речення: що читач винесе з уроку.',
  html: String.raw`
  <h3>Що на картинці</h3>
  <p>Одне коротке речення перед малюнком.</p>
  <div class="fig" id="l1-fig"></div>
  <div class="lgd"><span><b>термін</b></span><span>що це, одним рядком, з числом.</span></div>
  <h3>Спробуй сам</h3>
  ${stepperHTML('l1')}
  <div class="say" id="l1-say"></div>`,
  remember: ["Перша думка, яку треба запам'ятати."],
  init() {
    const t = 'шапка лапка',
      p = 'лапка',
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
        $('#l1-say').innerHTML = `Позиція ${i}: ${ok ? '<b>збіг</b>' : 'не збіг'}.`;
      },
    );
  },
});
