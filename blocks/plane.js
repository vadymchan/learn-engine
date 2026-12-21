import { $, css, esc, fmt, sizeCanvas, timers } from './common.js';

/* =====================================================================
   plane.js: 2D coordinate plane in the 3Blue1Brown style.
   A 2x2 matrix carries the grid along; vectors, dots, polygons on top;
   draggable handles; timeline (play / scrub) and tweens for smooth steps.
   Matrix format everywhere: columns [ix, iy, jx, jy] = where î and ĵ land.
   ===================================================================== */
export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const lerp = (a, b, t) => a + (b - a) * t;
export const vlerp = (A, B, t) => A.map((x, k) => lerp(x, B[k], t));
export const I2 = [1, 0, 0, 1];
export const mul2 = (M, v) => [M[0] * v[0] + M[2] * v[1], M[1] * v[0] + M[3] * v[1]];
export const mm2 = (B, A) => [...mul2(B, [A[0], A[1]]), ...mul2(B, [A[2], A[3]])]; // B·A: first A, then B
export const det2 = (M) => M[0] * M[3] - M[2] * M[1];
export const vlen = (v) => Math.hypot(...v);
export const vdot = (a, b) => a.reduce((s, x, k) => s + x * b[k], 0);
export const vadd = (a, b) => a.map((x, k) => x + b[k]);
export const vsc = (a, s) => a.map((x) => x * s);

export const rot2 = (deg) => {
  const r = (deg * Math.PI) / 180,
    c = Math.cos(r),
    s = Math.sin(r);

  return [c, s, -s, c];
};

export const PC = () => ({
  i: css('--ivec'),
  j: css('--jvec'),
  k: css('--kvec'),
  v: css('--vvec'),
  w: css('--seq'),
  ok: css('--par'),
  bad: css('--bad'),
  ink: css('--ink'),
  mu: css('--muted'),
  ln: css('--line'),
  bg: css('--panel'),
  grid: css('--accent'),
});
export const nf = (v, d = 2) => fmt(Math.abs(v) < 1e-9 ? 0 : v, d);
export const np = (v, d = 2) => (v < -1e-9 ? `(${nf(v, d)})` : nf(v, d)); // number in a sum: negatives in parentheses

/* plane(canvas, {h, unit, center, snap, grid, ghost}) -> P
   P.M: matrix that carries the grid (I2 = plain grid). P.scene(): items to draw, in world units.
   Items: {t:'arrow', a?, b, c, lab, w, dash}, {t:'line', a, b, c, w, dash}, {t:'poly', pts, c, fill},
          {t:'dot', p, c, r, lab}, {t:'circle', p, r, c, dash}, {t:'text', p, s, c, dx, dy}
   P.handles: [{id, p, c}]; P.onDrag(id, [x, y]) gets the snapped world position. */
export function plane(cv, o = {}) {
  const P = {
    M: I2.slice(),
    unit: o.unit || 48,
    h: o.h || 340,
    center: o.center || [0, 0],
    snap: o.snap ?? 0.5,
    grid: o.grid !== false,
    ghost: o.ghost !== false,
    handles: [],
    scene: () => [],
    onDrag: null,
    drag: null,
  };

  P.px = ([x, y]) => [P.cx + (x - P.center[0]) * P.unit, P.cy - (y - P.center[1]) * P.unit];
  P.world = (px, py) => [(px - P.cx) / P.unit + P.center[0], -(py - P.cy) / P.unit + P.center[1]];
  // magnetic snap: the handle moves freely and sticks to a grid line (step P.snap) only within
  // P.magnet pixels of it, per coordinate, so lines and crossings both catch it
  P.magnet = o.magnet ?? 9;

  const S = (v) => {
    if (!P.snap) return v;
    const g = Math.round(v / P.snap) * P.snap;

    return Math.abs(v - g) * P.unit <= P.magnet ? g : Math.round(v * 100) / 100;
  };

  P.draw = () => {
    const { ctx, w, h } = sizeCanvas(cv, P.h);

    if (!ctx) return;
    const c = PC();

    P.w = w;
    P.cx = w / 2;
    P.cy = h / 2;
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, w, h);
    const span = Math.ceil(Math.max(w, h) / P.unit) + 2,
      N = Math.max(span * 3, 24);
    const seg = (a, b) => {
      const A = P.px(a),
        B = P.px(b);

      ctx.beginPath();
      ctx.moveTo(A[0], A[1]);
      ctx.lineTo(B[0], B[1]);
      ctx.stroke();
    };

    if (P.ghost) {
      // the plain grid, faint: what space looked like before
      ctx.strokeStyle = c.ln;
      ctx.lineWidth = 1;

      for (let k = -span; k <= span; k++) {
        seg(
          [k + Math.round(P.center[0]), -span + P.center[1]],
          [k + Math.round(P.center[0]), span + P.center[1]],
        );
        seg(
          [-span + P.center[0], k + Math.round(P.center[1])],
          [span + P.center[0], k + Math.round(P.center[1])],
        );
      }
    }

    if (P.grid) {
      // the moving grid: images of lines x = k and y = k under M
      const M = P.M,
        T = (p) => mul2(M, p);

      ctx.strokeStyle = c.grid;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;

      for (let k = -N; k <= N; k++) {
        if (!k) continue;
        seg(T([k, -N]), T([k, N]));
        seg(T([-N, k]), T([N, k]));
      }

      ctx.globalAlpha = 1;
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.ink;
      ctx.globalAlpha = 0.75;
      seg(T([0, -N]), T([0, N]));
      seg(T([-N, 0]), T([N, 0]));
      ctx.globalAlpha = 1;
    }

    ctx.font = '13px ' + css('--font-mono');
    ctx.textBaseline = 'middle';

    const label = (s, x, y, col) => {
      const tw = ctx.measureText(s).width;

      ctx.fillStyle = c.bg;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x - 3, y - 10, tw + 6, 20);
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.fillText(s, x, y);
    };

    for (const it of P.scene()) {
      const col = it.c || c.v;

      ctx.globalAlpha = it.o ?? 1;
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = it.w || 3;
      ctx.setLineDash(it.dash ? [6, 5] : []);

      if (it.t === 'line') seg(it.a, it.b);
      else if (it.t === 'arrow') {
        const A = P.px(it.a || [0, 0]),
          B = P.px(it.b),
          dx = B[0] - A[0],
          dy = B[1] - A[1],
          L = Math.hypot(dx, dy);

        if (L > 0.5) {
          const ux = dx / L,
            uy = dy / L,
            hl = Math.min(13, L * 0.45);

          ctx.beginPath();
          ctx.moveTo(A[0], A[1]);
          ctx.lineTo(B[0] - ux * hl * 0.8, B[1] - uy * hl * 0.8);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(B[0], B[1]);
          ctx.lineTo(B[0] - ux * hl - uy * hl * 0.5, B[1] - uy * hl + ux * hl * 0.5);
          ctx.lineTo(B[0] - ux * hl + uy * hl * 0.5, B[1] - uy * hl - ux * hl * 0.5);
          ctx.closePath();
          ctx.fill();
        }

        if (it.lab) {
          const nx = L > 0.5 ? dx / L : 1,
            ny = L > 0.5 ? dy / L : 0;

          if (it.mid)
            label(
              it.lab,
              (A[0] + B[0]) / 2 + ny * 14 + (it.dx || 0),
              (A[1] + B[1]) / 2 - nx * 14 + (it.dy || 0),
              col,
            );
          else label(it.lab, B[0] + nx * 10 + (it.dx || 4), B[1] + ny * 10 + (it.dy || -8), col);
        }
      } else if (it.t === 'poly') {
        ctx.beginPath();
        it.pts.forEach((p, k) => {
          const q = P.px(p);

          k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]);
        });
        ctx.closePath();

        if (it.fill !== false) {
          ctx.globalAlpha = (it.alpha ?? 0.22) * (it.o ?? 1);
          ctx.fill();
          ctx.globalAlpha = it.o ?? 1;
        }

        ctx.lineWidth = it.w || 2;
        ctx.stroke();
      } else if (it.t === 'dot') {
        const q = P.px(it.p);

        ctx.beginPath();
        ctx.arc(q[0], q[1], it.r || 5, 0, 7);
        ctx.fill();
        if (it.lab) label(it.lab, q[0] + 9 + (it.dx || 0), q[1] - 10 + (it.dy || 0), col);
      } else if (it.t === 'circle') {
        const q = P.px(it.p || [0, 0]);

        ctx.lineWidth = it.w || 1.5;
        ctx.beginPath();
        ctx.arc(q[0], q[1], it.r * P.unit, 0, 7);
        ctx.stroke();
      } else if (it.t === 'text') {
        const q = P.px(it.p);

        label(it.s, q[0] + (it.dx || 0), q[1] + (it.dy || 0), col);
      }

      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    for (const hd of P.handles) {
      // drag handles: a ring you can grab
      const q = P.px(hd.p);

      ctx.lineWidth = 2;
      ctx.strokeStyle = hd.c || c.ink;
      ctx.fillStyle = c.bg;
      ctx.beginPath();
      ctx.arc(q[0], q[1], 8, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hd.c || c.ink;
      ctx.beginPath();
      ctx.arc(q[0], q[1], 3, 0, 7);
      ctx.fill();
    }
  };

  const pos = (e) => {
    const r = cv.getBoundingClientRect();

    return [e.clientX - r.left, e.clientY - r.top];
  };

  cv.classList.add('plane');
  cv.addEventListener('pointerdown', (e) => {
    if (!P.handles.length) return;
    const [x, y] = pos(e);
    let best = null,
      bd = 22;

    for (const hd of P.handles) {
      const q = P.px(hd.p),
        d = Math.hypot(q[0] - x, q[1] - y);

      if (d < bd) {
        bd = d;
        best = hd;
      }
    }

    if (!best) return;
    P.drag = best.id;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    cv.classList.add('grabbing');
    e.preventDefault();
  });
  cv.addEventListener('pointermove', (e) => {
    const [x, y] = pos(e);

    if (!P.drag) {
      cv.classList.toggle(
        'canGrab',
        P.handles.some((hd) => {
          const q = P.px(hd.p);

          return Math.hypot(q[0] - x, q[1] - y) < 22;
        }),
      );
      return;
    }

    const p = P.world(x, y);

    P.onDrag && P.onDrag(P.drag, [S(p[0]), S(p[1])]);
  });

  const up = () => {
    P.drag = null;
    cv.classList.remove('grabbing');
  };

  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  return P;
}

/* timeline: play / pause and a scrubber for one animation; onT(eased t, raw t) */
export function timelineHTML(id, play = 'Play') {
  return `<div class="ctrl tline"><button id="${id}-play" class="primary" data-play="${esc(play)}">▶ ${esc(play)}</button><input type="range" id="${id}-t" min="0" max="1000" value="0" aria-label="Animation time"><span class="tlv" id="${id}-tv">0 %</span></div>`;
}

export function bindTimeline(id, onT, o = {}) {
  const r = $('#' + id + '-t'),
    b = $('#' + id + '-play'),
    lab = b.dataset.play;
  let raf = null;
  const set = (t) => {
    r.value = Math.round(t * 1000);
    $('#' + id + '-tv').textContent = Math.round(t * 100) + ' %';
    onT(ease(t), t);
  };
  const stop = () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = null;
    }

    b.textContent = '▶ ' + lab;
  };

  b.onclick = () => {
    if (raf) {
      stop();
      return;
    }

    // the animated picture must be on screen: the nearest canvas above the controls (or o.fig)
    let fig = o.fig ? $(o.fig) : null;

    for (let el = b.closest('.ctrl'); !fig && el && (el = el.previousElementSibling);)
      fig = el.tagName === 'CANVAS' ? el : el.querySelector && el.querySelector('canvas');

    if (fig && fig.getBoundingClientRect) {
      const r2 = fig.getBoundingClientRect();

      if (r2.top < 0 || r2.bottom > window.innerHeight)
        fig.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const dur = o.ms || 2000,
      from = +r.value >= 1000 ? 0 : +r.value / 1000;
    let start = null;

    b.textContent = '❚❚ Pause';

    const tick = (ts) => {
      if (start == null) start = ts - from * dur;
      const t = Math.min(1, (ts - start) / dur);

      set(t);
      if (t < 1) raf = requestAnimationFrame(tick);
      else stop();
    };

    raf = requestAnimationFrame(tick);
  };

  r.oninput = () => {
    stop();
    set(+r.value / 1000);
  };

  timers.push(stop);
  set(o.start ?? 0);
  return { set, stop };
}

/* tween: smooth transition for a step button; returns cancel */
export function tween(ms, onT, done) {
  let raf = null,
    start = null;
  const tick = (ts) => {
    if (start == null) start = ts;
    const t = Math.min(1, (ts - start) / ms);

    onT(ease(t));

    if (t < 1) raf = requestAnimationFrame(tick);
    else {
      raf = null;
      done && done();
    }
  };

  raf = requestAnimationFrame(tick);

  const cancel = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  };

  timers.push(cancel);
  return cancel;
}

/* 2x2 matrix as HTML: first column î (green), second ĵ (red) */
export function matHTML(M, d = 2) {
  return `<span class="mat"><span class="mc ci">${nf(M[0], d)}<br>${nf(M[1], d)}</span><span class="mc cj">${nf(M[2], d)}<br>${nf(M[3], d)}</span></span>`;
}

export const vecHTML = (v, cls = 'cv', d = 2) =>
  `<span class="mat"><span class="mc ${cls}">${v.map((x) => nf(x, d)).join('<br>')}</span></span>`;
export const pt = (v, d = 2) => `(${v.map((x) => nf(x, d)).join('; ')})`;
/* slider with its current value next to it: a slider without a number is unreadable */
export const sliderHTML = (id, label, min, max, step, value) =>
  `<label for="${id}">${esc(label)}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"><output class="tlv sv" id="${id}-v">${esc(label)} = ${nf(+value)}</output>`;

export function bindSlider(id, label, fn) {
  const el = $('#' + id),
    out = $('#' + id + '-v');
  const upd = () => {
    out.textContent = `${label} = ${nf(+el.value)}`;
    fn(+el.value);
  };

  el.oninput = upd;
  return upd;
}

/* inline LaTeX for text that changes with the picture: rendered at once, no auto-render pass */
export const tx = (s, display) =>
  window.katex
    ? katex.renderToString(s, {
        throwOnError: false,
        strict: false,
        trust: true,
        displayMode: !!display,
      })
    : s;
export const tn = (v, d = 2) => nf(v, d).replace('−', '-'); // number for TeX: 1.5, -2
export const tnp = (v, d = 2) => (v < -1e-9 ? `(${tn(v, d)})` : tn(v, d)); // negatives in parentheses inside sums
export const tpt = (v, d = 2) => `(${v.map((x) => tn(x, d)).join(String.raw`;\ `)})`; // point (x;\ y)
export const tc = (cls, s) => String.raw`\htmlClass{${cls}}{${s}}`; // coloured part: ci, cj, cv
export const TI = String.raw`\hat\imath`,
  TJ = String.raw`\hat\jmath`;
/* the same matrix and column vector as TeX: î column green, ĵ column red */
export const tmat = (M) =>
  String.raw`\begin{pmatrix} ${tc('ci', tn(M[0]))} & ${tc('cj', tn(M[2]))} \\ ${tc('ci', tn(M[1]))} & ${tc('cj', tn(M[3]))} \end{pmatrix}`;
export const tvec = (v, cls) =>
  String.raw`\begin{pmatrix} ${v.map((x) => (cls ? tc(cls, tn(x)) : tn(x))).join(String.raw` \\ `)} \end{pmatrix}`;
