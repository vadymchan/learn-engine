import { L, cur, go } from './state.js';
import { $, esc } from '../blocks/common.js';

/* =====================================================================
   search inside one course: lessons, sections (h3), terms (.lgd), questions (details), "Remember" boxes
   ===================================================================== */
export const CourseSearch = (() => {
  // readable text from LaTeX: L_{95} -> L95, \le -> ≤, other commands, braces and $ dropped (tools/search.js uses it too)
  const TEX = {
    le: '≤',
    ge: '≥',
    approx: '≈',
    cdot: '·',
    times: '×',
    to: '→',
    infty: '∞',
    Sigma: 'Σ',
    sum: 'Σ',
    cap: '∩',
    cup: '∪',
    lceil: '⌈',
    rceil: '⌉',
    dots: '…',
    ldots: '…',
  };
  const untex = (s) =>
    String(s).replace(/\$\$?([^$]*)\$\$?/g, (_, m) =>
      m
        .replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 / $2')
        .replace(/\\([a-zA-Z]+)/g, (__, c) => TEX[c] || ' ')
        .replace(/[_^{}]/g, '')
        .replace(/\\[,;! ]/g, ' '),
    );
  const clean = (s) =>
    untex(String(s || ''))
      .replace(/\s+/g, ' ')
      .trim();
  // numbers stay whole ("52,6"), apostrophes stay inside a word
  const tokenize = (t) =>
    (
      t
        .toLowerCase()
        .replace(/[’ʼ`]/g, "'")
        .match(/[\p{L}\p{N}']+(?:[,.]\d+)*/gu) || []
    )
      .map((w) => w.replace(/^'+|'+$/g, ''))
      .filter(Boolean);

  // the same marks on the indexed copy and on the shown lesson, so a result knows its place
  function tag(root) {
    root.querySelectorAll('h3').forEach((e, k) => (e.dataset.f = 'h' + k));
    root.querySelectorAll('details').forEach((e, k) => (e.dataset.f = 'q' + k));
    root.querySelectorAll('.lgd > b, .gloss > b').forEach((e, k) => (e.dataset.f = 't' + k));
    const r = root.querySelector('.rem');

    if (r) r.dataset.f = 'rem';
  }

  const words = (el) => {
    const c = el.cloneNode(true);

    c.querySelectorAll('script, style, svg, button, summary').forEach((e) => e.remove());
    c.querySelectorAll('*').forEach((e) => e.insertAdjacentText('afterend', ' '));
    return clean(c.textContent);
  };

  function docs() {
    const out = [],
      add = (d) => out.push({ id: out.length, ...d });

    L.forEach((l, i) => {
      const div = document.createElement('div');

      div.innerHTML = l.html || '';
      tag(div);

      const strip = (h) => {
        const d = document.createElement('div');

        d.innerHTML = h;
        return words(d);
      };

      add({ lesson: i, f: '', kind: '', title: clean(l.title), text: strip(l.idea) });
      div.querySelectorAll('details').forEach((e) => {
        const s = e.querySelector('summary');

        if (s)
          add({
            lesson: i,
            f: e.dataset.f,
            kind: e.dataset.kind || (e.closest('.qa') || /\?$/.test(words(s)) ? 'question' : ''),
            title: words(s),
            text: words(e),
          });
      });
      div.querySelectorAll(/** @type {'b'} */ ('.lgd > b, .gloss > b')).forEach((e) => {
        const s = e.nextElementSibling;

        if (s)
          add({
            lesson: i,
            f: e.dataset.f,
            kind: 'term',
            gloss: !!e.closest('.gloss'),
            title: clean(e.textContent),
            text: words(s),
          });
      });
      div.querySelectorAll('details, .lgd, .gloss').forEach((e) => e.remove()); // they have their own entries
      let sec = null;
      const flush = () => {
        if (sec) add({ lesson: i, f: sec.f, kind: '', title: sec.title, text: sec.text.trim() });
      };

      [.../** @type {HTMLCollectionOf<HTMLElement>} */ (div.children)].forEach((e) => {
        if (e.tagName === 'H3') {
          flush();
          sec = { f: e.dataset.f, title: clean(e.textContent), text: '' };
        } else if (sec) sec.text += words(e) + ' ';
      });
      flush();
      add({
        lesson: i,
        f: 'rem',
        kind: '',
        title: 'Remember',
        text: (l.remember || []).map(strip).join(' '),
      });
    });
    return out;
  }

  let ms = null,
    all = [],
    hits = [],
    sel = 0,
    pending = null;
  // exam mode: questions and terms first; a course with a glossary (.gloss) answers from it, not from lesson legends
  let exam = false,
    key = '',
    hasGloss = false;
  const first = (d) => d.kind === 'question' || (d.kind === 'term' && (d.gloss || !hasGloss));
  // words of a spoken question that carry no topic
  const STOP = new Set(
    'a an and are as at be but by can do does for from how in is it its of on or that the this to was what when where which who why will with you your'.split(
      ' ',
    ),
  );
  const $q = () => $('#sq'),
    $r = () => $('#sres');
  const hl = (s, terms) => {
    let h = esc(s);

    if (terms.length)
      h = h.replace(
        new RegExp(
          '(' + terms.map((t) => esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')',
          'gi',
        ),
        '<mark>$1</mark>',
      );
    return h;
  };

  function cut(text, terms, n) {
    // a piece of text around the first found word
    const low = text.toLowerCase();
    let at = -1;

    terms.forEach((t) => {
      const k = low.indexOf(t);

      if (k >= 0 && (at < 0 || k < at)) at = k;
    });
    let a = at > 70 ? at - 60 : 0;

    if (a) a = text.indexOf(' ', a) + 1;
    return (a ? '… ' : '') + hl(text.slice(a, a + n), terms) + (a + n < text.length ? '…' : '');
  }

  function find(w) {
    if (!w)
      return (
        exam
          ? all.filter(first).sort((a, b) => +(a.kind === 'term') - +(b.kind === 'term'))
          : all.filter((d) => !d.kind && !d.f)
      ).map((d) => ({ ...d, terms: [] })); // empty query: the list of lessons, or of questions and terms
    const opt = {
      prefix: true,
      fuzzy: (t) => (t.length > 4 ? 0.25 : 0),
      weights: { fuzzy: 0.3, prefix: 0.7 },
      boost: { title: 3 },
    };
    const key =
      tokenize(w)
        .filter((t) => !STOP.has(t))
        .join(' ') || w;
    let r = ms.search(w, { ...opt, combineWith: 'AND' });

    if (!r.length) r = ms.search(key, { ...opt, combineWith: 'AND' });
    if (!r.length) r = ms.search(key, opt);

    // all query words in the title beat one of them in a short title
    const qs = tokenize(w),
      part = (t) => {
        const ts = tokenize(t);

        return qs.filter((x) => ts.some((y) => y.startsWith(x))).length / qs.length;
      };

    r.forEach((x) => (x.score *= 1 + 3 * part(all[x.id].title) ** 2));
    r.sort((a, b) => b.score - a.score);

    if (exam && r.length) {
      const min = r[0].score * 0.03,
        top = (x) => first(all[x.id]) && x.score >= min;

      r = [...r.filter(top), ...r.filter((x) => !top(x))];
    }

    return r
      .slice(0, 40)
      .map((x) => ({ ...all[x.id], terms: [...x.terms].sort((a, b) => b.length - a.length) }));
  }

  const pick = (i) => {
    const v = [...$r().querySelectorAll('.shit')];

    if (!v.length) return;
    sel = (i + v.length) % v.length;
    v.forEach((e, k) => e.setAttribute('aria-selected', k === sel));
    v[sel].scrollIntoView({ block: 'nearest' });
  };

  function paint() {
    const w = $q().value.trim();

    if (typeof MiniSearch === 'undefined') {
      $r().innerHTML = '<p class="snone">Search is unavailable: MiniSearch did not load.</p>';
      return;
    }

    if (!ms) {
      all = docs();
      ms = new MiniSearch({ fields: ['title', 'text'], storeFields: ['lesson'], tokenize });
      ms.addAll(all);
      hasGloss = all.some((d) => d.gloss);
      $('#sexam').hidden = !all.some((d) => d.kind === 'question');
    }

    hits = find(w);
    $r().innerHTML =
      hits
        .map(
          (d, i) =>
            `<button type="button" class="shit" role="option" data-i="${i}"><span class="n">${d.lesson + 1}</span><span class="b"><b>${hl(d.title, d.terms)}</b>${d.kind ? `<i>${d.kind}</i>` : ''}${w ? (d.kind ? `<span class="s full">${hl(d.text, d.terms)}</span>` : `<span class="s">${cut(d.text, d.terms, 150)}</span>`) : ''}</span></button>`,
        )
        .join('') || '<p class="snone">Nothing found.</p>';
    $r().scrollTop = 0;
    pick(0);
  }

  function open() {
    if (!$('#keyhelp').hidden) $('#keyhelp').hidden = true;
    $('#search').hidden = false;
    paint();
    $q().focus();
    $q().select();
  }

  function close() {
    $('#search').hidden = true;
    $q().blur();
  }

  // called at the end of render() too: the lesson of a result is drawn after the hash changes
  function land() {
    if (pending === null) return;
    const f = pending;

    pending = null;
    const el = f && $('#lesson').querySelector(`[data-f="${f}"]`);

    if (!el) {
      window.scrollTo(0, 0);
      return;
    }

    for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    el.scrollIntoView({ block: f[0] === 'h' ? 'start' : 'center' });
    el.classList.add('found');
    setTimeout(() => el.classList.remove('found'), 2500);
  }

  function choose(i) {
    const d = hits[i];

    if (!d) return;
    close();
    pending = d.f;
    if (d.lesson === cur) land();
    else go(d.lesson);
  }

  function init(slug) {
    key = slug + '-exam';

    const b = $('#sexam'),
      show = () => {
        b.setAttribute('aria-pressed', exam);
        $q().placeholder = exam ? 'A keyword from the question' : 'Search in this course';
      };

    try {
      exam = localStorage.getItem(key) === '1';
    } catch (e) {}

    show();

    b.onclick = () => {
      exam = !exam;

      try {
        localStorage.setItem(key, exam ? '1' : '0');
      } catch (e) {}

      show();
      paint();
      $q().focus();
    };

    $q().oninput = paint;

    $q().onkeydown = (e) => {
      if (e.isComposing) return;
      const mv = { ArrowDown: 1, ArrowUp: -1 }[e.key];

      if (mv) {
        e.preventDefault();
        pick(sel + mv);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        choose(sel);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    };

    $r().onclick = (e) => {
      const b = e.target.closest('.shit');

      if (b) choose(+b.dataset.i);
    };

    $('#search').onclick = (e) => {
      if (e.target.id === 'search') close();
    };

    $('#sopen').onclick = open;
  }

  return { untex, clean, tag, docs, open, close, land, init, isOpen: () => !$('#search').hidden };
})();
