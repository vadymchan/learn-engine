// Renders every lesson of a course in real Chrome, saves screenshots and reports layout problems.
// Usage: node cli/learn.js shoot <slug> [lessons, e.g. 1,3] [--mobile-only|--desktop-only] [--no-png]
// Output: shots/<slug>/lNN-desktop.png, lNN-mobile.png (full page) and a text report on stdout.
const fs = require('fs'),
  path = require('path');
const { chromium } = require('playwright');
const { start } = require('./serve.js');
const { CONTENT: ROOT } = require('./paths.js');
const args = process.argv.slice(2),
  slug = args[0];

if (!slug) {
  console.log(
    'Usage: node cli/learn.js shoot <slug> [1,3] [--mobile-only|--desktop-only] [--no-png]',
  );
  process.exit(1);
}

const only = args[1] && /^[\d,]+$/.test(args[1]) ? args[1].split(',').map(Number) : null;
/** @type {[string, number, number][]} */
const SIZES = [
  ['desktop', 1280, 900],
  ['mobile', 390, 844],
];
const sizes = SIZES.filter(
  ([n]) =>
    !(args.includes('--mobile-only') && n === 'desktop') &&
    !(args.includes('--desktop-only') && n === 'mobile'),
);
const png = !args.includes('--no-png');

// in-page check: text cut by its box, boxes wider than the page, KaTeX errors
function audit() {
  const out = [],
    vw = document.documentElement.clientWidth,
    seen = new Set();
  const name = (el) =>
    el.id
      ? '#' + el.id
      : el.tagName.toLowerCase() +
        (el.className && typeof el.className === 'string'
          ? '.' + el.className.trim().split(/\s+/).join('.')
          : '');
  const scroller = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX;

      if (o === 'auto' || o === 'scroll') return true;
    }

    return false;
  };

  if (document.documentElement.scrollWidth > vw + 1)
    out.push(`page scrolls sideways: ${document.documentElement.scrollWidth}px > ${vw}px`);

  for (const el of document.querySelectorAll('#lesson *')) {
    const r = el.getBoundingClientRect();

    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);

    if (
      el.scrollWidth > el.clientWidth + 1 &&
      el.clientWidth > 0 &&
      cs.overflowX !== 'auto' &&
      cs.overflowX !== 'scroll' &&
      !el.closest('.katex, pre') &&
      el.children.length === 0
    ) {
      const k = 'cut ' + name(el) + text;

      if (!seen.has(k)) {
        seen.add(k);
        out.push(
          `text does not fit ${name(el)} (${el.clientWidth}px, needs ${el.scrollWidth}px): "${text}"`,
        );
      }
    }

    if (r.right > vw + 1 && !scroller(el) && !el.closest('.katex')) {
      const k = 'wide ' + name(el);

      if (!seen.has(k)) {
        seen.add(k);
        out.push(
          `sticks out of the page ${name(el)} (right edge ${Math.round(r.right)}px): "${text}"`,
        );
      }
    }
  }

  const ke = document.querySelectorAll('.katex-error').length;

  if (ke) out.push(`KaTeX errors: ${ke}`);
  return out.slice(0, 15);
}

(async () => {
  const srv = await start(0),
    port = srv.address().port;
  const browser = await chromium.launch({ channel: 'chrome' });
  const dir = path.join(ROOT, 'shots', slug);

  fs.mkdirSync(dir, { recursive: true });
  let total = 0,
    count = 0;

  try {
    for (const [nm, w, h] of sizes) {
      const page = await browser.newPage({
        viewport: { width: w, height: h },
        deviceScaleFactor: 1,
      });
      const errs = [];

      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
      await page.goto(`http://localhost:${port}/c/${slug}/#l1`, { waitUntil: 'networkidle' });
      count = await page.evaluate(() => window.Learn.L.length);

      for (let i = 1; i <= count; i++) {
        if (only && !only.includes(i)) continue;
        await page.evaluate((n) => {
          location.hash = 'l' + n;
        }, i);
        await page.waitForTimeout(350);
        const probs = await page.evaluate(audit);

        errs.splice(0).forEach((e) => probs.push('JS error: ' + e));
        total += probs.length;
        const f = path.join(dir, `l${String(i).padStart(2, '0')}-${nm}.png`);

        if (png) await page.screenshot({ path: f, fullPage: true });
        console.log(
          `L${i} ${nm}: ${probs.length ? probs.length + ' problem(s)' : 'ok'}${png ? '  ' + path.relative(ROOT, f) : ''}`,
        );
        probs.forEach((p) => console.log('   - ' + p));
      }

      await page.close();
    }
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(total ? `${total} problem(s)` : 'no layout problems found');
  process.exitCode = total ? 1 : 0;
})();
