// generic fuzz: click every button (many times), drive every input/select to extremes, report counts
function fuzz(w, d) {
  const root = d.querySelector('#lesson');
  let clicks = 0,
    inputs = 0;
  const ev = (el, t) => el.dispatchEvent(new w.Event(t, { bubbles: true }));

  for (let round = 0; round < 3; round++) {
    for (const b of [...root.querySelectorAll('button')]) {
      if (b.disabled || !b.isConnected) continue;
      const times = /(^|-)(next|play)$/.test(b.id) ? 60 : 1;

      for (let k = 0; k < times; k++) {
        if (!b.isConnected) break;
        b.click();
        clicks++;
      }
    }

    for (const el of [...root.querySelectorAll('input, select')]) {
      if (!el.isConnected) continue;

      if (el.type === 'range') {
        const mn = +el.min || 0,
          mx = +el.max || 100;

        for (const v of [mn, mx, Math.round((mn + mx) / 2), mn]) {
          el.value = v;
          ev(el, 'input');
          ev(el, 'change');
          inputs++;
        }
      } else if (el.type === 'number') {
        for (const v of ['', '0', '1', '5', '-3', '25.1', '100', '99999']) {
          el.value = v;
          ev(el, 'input');
          ev(el, 'change');
          inputs++;
        }
      } else if (el.type === 'text') {
        const o = el.value;

        for (const v of ['', 'é', 'Ωμέγα', o, 'x'.repeat(40), 'ÄÖÜ 123']) {
          el.value = v;
          ev(el, 'input');
          ev(el, 'change');
          inputs++;
        }

        el.value = o;
        ev(el, 'input');
      } else if (el.tagName === 'SELECT') {
        for (const o of [...el.options]) {
          el.value = o.value;
          ev(el, 'change');
          ev(el, 'input');
          inputs++;
        }
      } else if (el.type === 'checkbox') {
        el.click();
        inputs++;
      }
    }

    for (const dt of root.querySelectorAll('details')) dt.open = true;
  }

  return `[fuzz clicks ${clicks}, inputs ${inputs}]`;
}

module.exports = fuzz;
