import { PC, tc, tn, vadd, vdot, vlen, vsc } from './plane.js';
import { css, sizeCanvas } from './common.js';

/* =====================================================================
   space3d.js: small 3D scene on a 2D canvas, drawn with the same matrices
   the course teaches. y is up, x right, z towards the viewer (right-handed).
   Drag the background to turn the view. 3x3 matrix = columns [î, ĵ, k̂].
   ===================================================================== */
export const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const mul3 = (M, v) => [
  M[0] * v[0] + M[3] * v[1] + M[6] * v[2],
  M[1] * v[0] + M[4] * v[1] + M[7] * v[2],
  M[2] * v[0] + M[5] * v[1] + M[8] * v[2],
];
export const mm3 = (B, A) => [
  ...mul3(B, A.slice(0, 3)),
  ...mul3(B, A.slice(3, 6)),
  ...mul3(B, A.slice(6, 9)),
];
export const det3 = (M) =>
  M[0] * (M[4] * M[8] - M[7] * M[5]) -
  M[3] * (M[1] * M[8] - M[7] * M[2]) +
  M[6] * (M[1] * M[5] - M[4] * M[2]);
export const cross3 = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export const rot3 = (axis, deg) => {
  const r = (deg * Math.PI) / 180,
    c = Math.cos(r),
    s = Math.sin(r);

  if (axis === 'x') return [1, 0, 0, 0, c, s, 0, -s, c];
  if (axis === 'y') return [c, 0, -s, 0, 1, 0, s, 0, c];
  return [c, s, 0, -s, c, 0, 0, 0, 1];
};

export const tmat3 = (M) =>
  String.raw`\begin{pmatrix} ${[0, 1, 2].map((r) => [0, 1, 2].map((k) => tc(['ci', 'cj', 'ck'][k], tn(M[k * 3 + r]))).join(' & ')).join(String.raw` \\ `)} \end{pmatrix}`;
export const TK = String.raw`\hat k`;

/* space3d(canvas, {h, scale, yaw, pitch, grid, cube}) -> S
   S.M: 3x3 matrix applied to the grid and cube. S.scene(): items in world units:
   {t:'arrow', a?, b, c, lab, w, dash, o}, {t:'line', a, b, ...}, {t:'poly', pts, c, alpha}, {t:'dot', p, c, r, lab}
   S.mirror = true draws z flipped (what a left-handed system looks like). */
export function space3d(cv, o = {}) {
  const S = {
    M: I3.slice(),
    h: o.h || 380,
    scale: o.scale || 48,
    yaw: o.yaw ?? -32,
    pitch: o.pitch ?? 20,
    grid: o.grid !== false,
    cube: o.cube !== false,
    mirror: false,
    scene: () => [],
  };

  S.proj = ([x, y, z]) => {
    if (S.mirror) z = -z;
    const a = (S.yaw * Math.PI) / 180,
      b = (S.pitch * Math.PI) / 180;
    const X = x * Math.cos(a) + z * Math.sin(a);
    let Z = -x * Math.sin(a) + z * Math.cos(a);
    const Y = y * Math.cos(b) - Z * Math.sin(b);

    Z = y * Math.sin(b) + Z * Math.cos(b);
    const f = 16 / (16 - Z); // mild perspective: nearer looks a bit bigger

    return [S.cx + X * S.scale * f, S.cy - Y * S.scale * f, Z];
  };

  S.draw = () => {
    const { ctx, w, h } = sizeCanvas(cv, S.h);

    if (!ctx) return;
    const c = PC();

    S.cx = w / 2;
    S.cy = h / 2 + 20;
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, w, h);
    const items = [],
      M = S.M,
      T = (p) => mul3(M, p);
    const L = (a, b, col, wd, alpha, dash) => items.push({ k: 'l', a, b, col, wd, alpha, dash });

    if (S.grid)
      for (let k = -4; k <= 4; k++) {
        // floor grid y = 0: faint plain one and the moving one
        L([k, 0, -4], [k, 0, 4], c.ln, 1, 1);
        L([-4, 0, k], [4, 0, k], c.ln, 1, 1);
        L(T([k, 0, -4]), T([k, 0, 4]), c.grid, 1, 0.4);
        L(T([-4, 0, k]), T([4, 0, k]), c.grid, 1, 0.4);
      }

    if (S.cube) {
      // unit cube carried by M
      const V = [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [0, 1, 1],
      ].map(T);

      [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 4],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7],
      ].forEach(([p, q]) => L(V[p], V[q], c.mu, 1.2, 0.8));
    }

    for (const it of S.scene()) {
      if (it.t === 'line') L(it.a, it.b, it.c || c.v, it.w || 2, it.o ?? 1, it.dash);
      else if (it.t === 'arrow')
        items.push({
          k: 'a',
          a: it.a || [0, 0, 0],
          b: it.b,
          col: it.c || c.v,
          wd: it.w || 3,
          alpha: it.o ?? 1,
          lab: it.lab,
          dash: it.dash,
        });
      else if (it.t === 'poly')
        items.push({
          k: 'p',
          pts: it.pts,
          col: it.c || c.v,
          alpha: it.alpha ?? 0.25,
          o: it.o ?? 1,
        });
      else if (it.t === 'dot')
        items.push({
          k: 'd',
          p: it.p,
          col: it.c || c.v,
          r: it.r || 4,
          lab: it.lab,
          alpha: it.o ?? 1,
        });
    }

    const depth = (it) => {
      const pts = it.k === 'p' ? it.pts : it.k === 'd' ? [it.p] : [it.a, it.b];

      return pts.reduce((s, p) => s + S.proj(p)[2], 0) / pts.length;
    };

    const z = new Map(items.map((it) => [it, depth(it)]));

    items.sort((p, q) => z.get(p) - z.get(q)); // far first
    ctx.font = '13px ' + css('--font-mono');
    ctx.textBaseline = 'middle';

    const label = (s, x, y, col) => {
      const tw = ctx.measureText(s).width;

      ctx.globalAlpha = 0.85;
      ctx.fillStyle = c.bg;
      ctx.fillRect(x - 3, y - 10, tw + 6, 20);
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.fillText(s, x, y);
    };

    for (const it of items) {
      ctx.globalAlpha = it.alpha ?? 1;
      ctx.strokeStyle = it.col;
      ctx.fillStyle = it.col;
      ctx.lineWidth = it.wd || 1;
      ctx.setLineDash(it.dash ? [6, 5] : []);

      if (it.k === 'l' || it.k === 'a') {
        const A = S.proj(it.a),
          B = S.proj(it.b),
          dx = B[0] - A[0],
          dy = B[1] - A[1],
          Ln = Math.hypot(dx, dy);

        if (it.k === 'l') {
          ctx.beginPath();
          ctx.moveTo(A[0], A[1]);
          ctx.lineTo(B[0], B[1]);
          ctx.stroke();
        } else if (Ln > 0.5) {
          const ux = dx / Ln,
            uy = dy / Ln,
            hl = Math.min(12, Ln * 0.45);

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
          if (it.lab) label(it.lab, B[0] + ux * 10 + 4, B[1] + uy * 10 - 6, it.col);
        }
      } else if (it.k === 'p') {
        ctx.beginPath();
        it.pts.forEach((p, k) => {
          const q = S.proj(p);

          k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]);
        });
        ctx.closePath();
        ctx.globalAlpha = it.alpha * it.o;
        ctx.fill();
        ctx.globalAlpha = it.o;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (it.k === 'd') {
        const q = S.proj(it.p);

        ctx.beginPath();
        ctx.arc(q[0], q[1], it.r, 0, 7);
        ctx.fill();
        if (it.lab) label(it.lab, q[0] + 8, q[1] - 10, it.col);
      }

      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = c.mu;
    ctx.font = '12px ' + css('--font-body');
    ctx.fillText('drag to turn the view', 10, h - 12);
  };

  let drag = null;

  cv.classList.add('plane', 'canGrab');
  cv.addEventListener('pointerdown', (e) => {
    drag = [e.clientX, e.clientY, S.yaw, S.pitch];
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    cv.classList.add('grabbing');
    e.preventDefault();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    S.yaw = drag[2] + (e.clientX - drag[0]) * 0.5;
    S.pitch = Math.max(-85, Math.min(85, drag[3] + (e.clientY - drag[1]) * 0.4));
    S.draw();
  });

  const up = () => {
    drag = null;
    cv.classList.remove('grabbing');
  };

  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  return S;
}

/* 4x4 matrices for the pipeline lessons: 16 numbers, column after column (glm layout), M[c*4 + r] */
export const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const mul4 = (M, v) =>
  [0, 1, 2, 3].map((r) => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r] * v[3]);
export const mm4 = (B, A) => [0, 1, 2, 3].flatMap((c) => mul4(B, A.slice(c * 4, c * 4 + 4)));
export const tr4 = (M) => [0, 1, 2, 3].flatMap((c) => [0, 1, 2, 3].map((r) => M[r * 4 + c]));
export const T4 = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const S4 = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];

export const R4 = (axis, deg) => {
  const R = rot3(axis, deg);

  return [R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1];
};

export const vnorm = (v) => vsc(v, 1 / (vlen(v) || 1));

// camera looking from eye at target: view matrix V (world -> view), the inverse of the camera's own matrix
export const lookAt4 = (eye, target, up = [0, 1, 0]) => {
  const f = vnorm(vadd(target, vsc(eye, -1))),
    r = vnorm(cross3(f, up)),
    u = cross3(r, f);

  return [
    r[0],
    u[0],
    -f[0],
    0,
    r[1],
    u[1],
    -f[1],
    0,
    r[2],
    u[2],
    -f[2],
    0,
    -vdot(r, eye),
    -vdot(u, eye),
    vdot(f, eye),
    1,
  ];
};

// OpenGL perspective: fovy in degrees, NDC z in [-1, 1], w_clip = -z_view
export const persp4 = (fovy, aspect, n, f) => {
  const t = 1 / Math.tan((fovy * Math.PI) / 360);

  return [
    t / aspect,
    0,
    0,
    0,
    0,
    t,
    0,
    0,
    0,
    0,
    -(f + n) / (f - n),
    -1,
    0,
    0,
    (-2 * f * n) / (f - n),
    0,
  ];
};

export const ortho4 = (l, r, b, t, n, f) => [
  2 / (r - l),
  0,
  0,
  0,
  0,
  2 / (t - b),
  0,
  0,
  0,
  0,
  -2 / (f - n),
  0,
  -(r + l) / (r - l),
  -(t + b) / (t - b),
  -(f + n) / (f - n),
  1,
];
export const tmat4 = (M, d = 2) =>
  String.raw`\begin{pmatrix} ${[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => tn(M[c * 4 + r], d)).join(' & ')).join(String.raw` \\ `)} \end{pmatrix}`;
