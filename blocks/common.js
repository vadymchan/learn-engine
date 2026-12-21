/* ---------- helpers ---------- */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const fmt = (v, d = 3) => String(Math.round(v * 10 ** d) / 10 ** d).replace('-', '−');
export const mm = (v, d = 3) => fmt(v, d);
export const sp = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
export let timers = [];

export function player(btn, tick) {
  let id = null;
  const stop = () => {
    if (id) {
      clearInterval(id);
      id = null;
    }

    btn.textContent = 'Autoplay';
  };

  btn.addEventListener('click', () => {
    if (id) {
      stop();
      return;
    }

    btn.textContent = 'Stop';
    id = setInterval(() => {
      if (!tick()) stop();
    }, 900);
    timers.push(() => {
      if (id) clearInterval(id);
    });
  });
}

export function sizeCanvas(cv, h) {
  const dpr = window.devicePixelRatio || 1,
    w = cv.clientWidth || 600;

  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  cv.style.height = h + 'px';
  const ctx = cv.getContext('2d');

  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

export const clean = (s, max) =>
  [...String(s).toLowerCase()]
    .filter((c) => c >= ' ')
    .slice(0, max)
    .join('');
export const vis = (c) => (c === ' ' ? '·' : esc(c));

/* text tape: index row, text row, pattern at offset i. st[q] = 'ok' | 'bad' | 'todo'; rd = [from, to) read range (overlap) */
export function tape(text, pat, i, st, o = {}) {
  const n = text.length,
    m = pat.length;
  let h = `<div class="tapewrap"><div class="tape" style="grid-template-columns:repeat(${n},minmax(26px,1fr))">`;

  for (let j = 0; j < n; j++) h += `<div class="ix">${j}</div>`;

  for (let j = 0; j < n; j++) {
    const hit = o.hit && o.hit.has(j) ? ' hit' : '',
      rd = o.rd && j >= o.rd[0] && j < o.rd[1] ? ' rd' : '';

    h += `<div class="tc t${hit}${rd}${o.cur === j ? ' cur' : ''}">${vis(text[j])}</div>`;
  }

  for (let q = 0; q < m; q++)
    h += `<div class="tc p ${(st && st[q]) || ''}" style="grid-column:${i + q + 1};grid-row:3">${vis(pat[q])}</div>`;
  if (o.ghost != null)
    for (let q = 0; q < m; q++)
      if (o.ghost + q < n)
        h += `<div class="tc p ghost" style="grid-column:${o.ghost + q + 1};grid-row:4">${vis(pat[q])}</div>`;
  return h + '</div></div>';
}

export function bitsHTML(v, m, o = {}) {
  // v as Number (m <= 30); bit m-1 on the left, bit 0 on the right
  let h = '<div class="bits">';

  for (let q = m - 1; q >= 0; q--) {
    const b = Math.floor(v / 2 ** q) % 2;

    h += `<div class="bit${b === 0 ? ' z' : ''}${o.top && q === m - 1 ? ' top' : ''}${o.car === q ? ' car' : ''}">${b}<small>${q}</small></div>`;
  }

  return h + '</div>';
}

export const bin = (v, m) => v.toString(2).padStart(m, '0');

/* stepper controls: Back / Step / Autoplay / Reset / range; st = {s}, max() */
export const AUTOPLAY = false;

export function stepperHTML(id) {
  return `<div class="ctrl"><button id="${id}-back">Back</button><button id="${id}-next" class="primary">Step</button>${AUTOPLAY ? `<button id="${id}-play">Autoplay</button>` : ''}<button id="${id}-reset">Reset</button><input type="range" id="${id}-range" min="0" max="0" value="0" aria-label="Step"><span class="mono" id="${id}-lab"></span></div>`;
}

export function bindStepper(id, st, max, draw) {
  const set = (v) => {
    st.s = Math.max(0, Math.min(max(), v));
    const r = $('#' + id + '-range');

    r.max = max();
    r.value = st.s;
    $('#' + id + '-back').disabled = st.s === 0;
    $('#' + id + '-next').disabled = st.s >= max();
    draw();
  };

  $('#' + id + '-next').onclick = () => set(st.s + 1);
  $('#' + id + '-back').onclick = () => set(st.s - 1);
  $('#' + id + '-reset').onclick = () => set(0);
  $('#' + id + '-range').oninput = (e) => set(+e.target.value);
  if (AUTOPLAY)
    player($('#' + id + '-play'), () => {
      if (st.s >= max()) return false;
      set(st.s + 1);
      return st.s < max();
    });
  return set;
}

export function chipsBind(sel, onPick, first = 0) {
  const bs = $$(sel + ' button');
  const pick = (i) => {
    bs.forEach((b, j) => b.classList.toggle('on', i === j));
    onPick(i);
  };

  bs.forEach((b, i) => (b.onclick = () => pick(i)));
  pick(first);
  return pick;
}

/* charts */
export function lineChart(cv, o) {
  const { ctx, w, h } = sizeCanvas(cv, o.h || 270);

  if (!ctx) return;
  const ink = css('--ink'),
    mu = css('--muted'),
    ln = css('--line');
  const padL = 46,
    padR = 14,
    padT = 16,
    padB = 34,
    W = w - padL - padR,
    H = h - padT - padB;
  const ymin = o.ymin ?? 0,
    ymax = o.ymax,
    n = o.cats.length;
  const X = (i) => padL + (n === 1 ? W / 2 : (W * i) / (n - 1)),
    Y = (v) => padT + H * (1 - (v - ymin) / (ymax - ymin));

  ctx.font = '11px ' + css('--font-mono');
  ctx.textBaseline = 'middle';
  const steps = o.ticks || 5;

  for (let k = 0; k <= steps; k++) {
    const v = ymin + ((ymax - ymin) * k) / steps,
      y = Y(v);

    ctx.strokeStyle = ln;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillStyle = mu;
    ctx.textAlign = 'right';
    ctx.fillText(fmt(v, o.yd ?? 1), padL - 6, y);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = mu;
  o.cats.forEach((c, i) => ctx.fillText(c, X(i), h - padB + 8));
  if (o.xTitle) ctx.fillText(o.xTitle, padL + W / 2, h - 13);
  o.series.forEach((s) => {
    const col = css(s.color);

    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.setLineDash(s.dash || []);
    ctx.beginPath();
    s.vals.forEach((v, i) => {
      if (v == null) return;
      const x = X(i),
        y = Y(v);

      if (i === 0 || s.vals[i - 1] == null) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    s.vals.forEach((v, i) => {
      if (v == null) return;
      const x = X(i),
        y = Y(v);

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, 7);
      ctx.fill();
      if (s.nolabel) return;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink;
      const dy = s.below ? 12 : -11;

      ctx.fillText(fmt(v, s.d ?? o.yd ?? 1), x, Math.max(padT + 4, Math.min(h - padB - 4, y + dy)));
    });
  });
}

export function barChart(cv, o) {
  // o: {cats, series:[{name,color,vals}], ymax, yd, h}
  const { ctx, w, h } = sizeCanvas(cv, o.h || 250);

  if (!ctx) return;
  const ink = css('--ink'),
    mu = css('--muted'),
    ln = css('--line');
  const padL = 46,
    padR = 14,
    padT = 16,
    padB = 34,
    W = w - padL - padR,
    H = h - padT - padB,
    ymax = o.ymax,
    ymin = 0;
  const Y = (v) => padT + H * (1 - (v - ymin) / (ymax - ymin));

  ctx.font = '11px ' + css('--font-mono');

  for (let k = 0; k <= 4; k++) {
    const v = (ymax * k) / 4,
      y = Y(v);

    ctx.strokeStyle = ln;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillStyle = mu;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = mu;
    ctx.fillText(fmt(v, o.yd ?? 1), padL - 6, y);
  }

  const gw = W / o.cats.length,
    bw = Math.min(46, (gw * 0.7) / o.series.length);

  o.cats.forEach((c, i) => {
    const x0 = padL + gw * i + gw / 2 - (bw * o.series.length) / 2;

    ctx.fillStyle = mu;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(c, padL + gw * i + gw / 2, h - padB + 8);
    o.series.forEach((s, si) => {
      const v = s.vals[i],
        x = x0 + bw * si,
        y = Y(v);

      ctx.fillStyle = css(s.color);
      ctx.fillRect(x + 1, y, bw - 2, Y(0) - y);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(fmt(v, o.yd ?? 1), x + bw / 2, y - 2);
    });
  });
}

export const swatches = (ss) =>
  `<div class="legend">${ss.map((s) => `<span class="sw"><i style="background:var(${s.color});${s.dash ? 'opacity:.7' : ''}"></i>${s.name}</span>`).join('')}</div>`;

/* quiz block: items [{q, o:[options], a: right index, e: why}] -> buttons, verdict in words, progress dots */
export function quizBind(sel, scoreSel, items) {
  const done = [],
    root = $(sel);

  root.innerHTML = items
    .map(
      (x, i) =>
        `<div class="qbox" data-i="${i}"><p><b>${i + 1}.</b> ${esc(x.q)}</p>${x.o.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}<div class="say" hidden></div></div>`,
    )
    .join('');

  const upd = () => {
    const n = done.filter((v) => v != null).length,
      ok = items.filter((x, i) => done[i] === x.a).length;

    $(scoreSel).innerHTML =
      `<div class="prog">${items.map((x, i) => `<i class="${done[i] == null ? '' : done[i] === x.a ? 'on' : 'bad'}"></i>`).join('')}</div>Answered: ${n} of ${items.length}, correct: ${ok}.`;
  };

  $$('.qbox', root).forEach((box) => {
    const i = +box.dataset.i,
      x = items[i];

    $$('.opt', box).forEach(
      (b) =>
        (b.onclick = () => {
          if (done[i] != null) return;
          const j = +b.dataset.j;

          done[i] = j;
          $$('.opt', box).forEach((c, k) => {
            if (k === x.a) c.classList.add('right');
            else if (k === j) c.classList.add('wrong');
          });
          const s = $('.say', box);

          s.hidden = false;
          s.innerHTML = (j === x.a ? '<b>Correct.</b> ' : '<b>Wrong.</b> ') + esc(x.e);
          upd();
        }),
    );
  });
  upd();
}

/* code lines for <pre class="code">: text after "  # " becomes a muted comment */
export const codeLines = (ls) =>
  ls
    .map((l) => {
      const k = l.indexOf('  # ');

      return k < 0
        ? `<span>${esc(l)}</span>`
        : `<span>${esc(l.slice(0, k))}<span class="cm">${esc(l.slice(k))}</span></span>`;
    })
    .join('');
