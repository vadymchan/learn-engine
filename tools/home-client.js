// Course list page (served at /home.js by serve.js): progress, keyboard, MiniSearch over courses and lesson text
// progress = lessons marked "Got it" (<slug>-done); the card opens the last lesson (<slug>-last)
function paintCard(c) {
  const s = c.dataset.slug,
    n = +c.dataset.n;
  let done = [],
    last = null;

  try {
    done = JSON.parse(localStorage.getItem(s + '-done') || '[]');
    last = localStorage.getItem(s + '-last');
  } catch (e) {}

  const k = done.filter((i) => i < n).length,
    pr = c.querySelector('.pr');

  c.querySelector('.bar i').style.width = (n ? (100 * k) / n : 0) + '%';
  c.querySelector('small').firstChild.textContent = k
    ? k + ' of ' + n + ' '
    : n + (n === 1 ? ' lesson ' : ' lessons ');
  c.querySelectorAll('.cont, .rst').forEach((e) => e.remove());
  c.href =
    '/c/' + encodeURIComponent(s) + '/' + (last != null && +last > 0 ? '#l' + (+last + 1) : '');
  if (last != null && +last > 0)
    pr.insertAdjacentHTML('afterend', '<span class="cont">· lesson ' + (+last + 1) + '</span>');
  if (k || last != null)
    c.querySelector('small').insertAdjacentHTML(
      'beforeend',
      '<span class="rst"><button type="button" class="r0" title="Reset progress">reset</button><span class="rq" hidden>reset? <button type="button" class="ry">yes</button> <button type="button" class="rn">no</button></span></span>',
    );
}

document.querySelectorAll('.card').forEach(paintCard);
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('.rst button');

    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const c = b.closest('.card'),
      r = c.querySelector('.rst');

    if (b.classList.contains('r0')) {
      r.querySelector('.r0').hidden = true;
      r.querySelector('.rq').hidden = false;
    } else if (b.classList.contains('rn')) {
      r.querySelector('.r0').hidden = false;
      r.querySelector('.rq').hidden = true;
    } else {
      try {
        ['done', 'seen', 'last'].forEach((k) => localStorage.removeItem(c.dataset.slug + '-' + k));
        if (localStorage.getItem('learn-last') === c.dataset.slug)
          localStorage.removeItem('learn-last');
      } catch (x) {}

      paintCard(c);
    }
  },
  true,
);
const cards = [...document.querySelectorAll('.card')],
  q = document.getElementById('q'),
  help = document.getElementById('help'),
  res = document.getElementById('res'),
  groups = document.getElementById('groups');
let sel = -1,
  ms = null,
  msLoad = null;
const items = () => (q.value.trim() ? [...res.querySelectorAll('.gh, .hit:not([hidden])')] : cards);
const pick = (i) => {
  const v = items();

  if (!v.length) return;
  sel = (i + v.length) % v.length;
  document.querySelectorAll('.sel').forEach((c) => c.classList.remove('sel'));
  v[sel].classList.add('sel');
  v[sel].scrollIntoView({ block: 'nearest' });
};
const cols = () => {
  if (q.value.trim()) return 1;
  const t = cards[0] && cards[0].offsetTop,
    j = cards.findIndex((c) => c.offsetTop !== t);

  return Math.max(1, j === -1 ? cards.length : j);
};
// apostrophes stay inside a word: "don't" is one term
const tokenize = (t) =>
  t
    .toLowerCase()
    .replace(/[’ʼ`]/g, "'")
    .split(/[^\p{L}\p{N}']+/u)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean);

function index() {
  if (msLoad) return msLoad;
  return (msLoad = fetch('/search.json')
    .then((r) => r.json())
    .then((docs) => {
      ms = new MiniSearch({
        fields: ['title', 'course', 'idea', 'text'],
        storeFields: ['kind', 'slug', 'lesson', 'course', 'title', 'idea', 'text'],
        tokenize,
      });
      ms.addAll(docs);
    }));
}

const escH = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );

function snippet(r) {
  const src = r.text || r.idea || '',
    low = src.toLowerCase(),
    terms = (r.terms || []).slice().sort((a, b) => b.length - a.length);
  let at = -1,
    len = 0;

  for (const t of terms) {
    const k = low.indexOf(t);

    if (k >= 0 && (at < 0 || k < at)) {
      at = k;
      len = t.length;
    }
  }

  if (at < 0) return escH((r.idea || src).slice(0, 150));
  const from = Math.max(0, at - 60),
    to = Math.min(src.length, at + len + 90);
  let h = escH(src.slice(from, to));

  terms.forEach((t) => {
    h = h.replace(
      new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'),
      '<mark>$1</mark>',
    );
  });
  return (from ? '…' : '') + h + (to < src.length ? '…' : '');
}

function search() {
  const w = q.value.trim();

  sel = -1;
  groups.hidden = !!w;
  res.hidden = !w;

  if (!w) {
    document.getElementById('none').hidden = true;
    document.querySelectorAll('.sel').forEach((c) => c.classList.remove('sel'));
    return;
  }

  index()
    .then(() => {
      if (q.value.trim() !== w) return;
      const opt = {
        prefix: true,
        fuzzy: (t) => (t.length > 3 ? 0.25 : 0),
        boost: { title: 4, course: 2, idea: 1.5 },
      };
      let r = ms.search(w, { ...opt, combineWith: 'AND' });

      if (!r.length) r = ms.search(w, opt);
      r = r.slice(0, 60);
      // group by course, course order = its best hit; header looks like the course card on the main screen
      const by = new Map();

      for (const x of r) {
        if (!by.has(x.slug)) by.set(x.slug, []);
        by.get(x.slug).push(x);
      }

      res.innerHTML = [...by]
        .map(([slug, hs]) => {
          const card = cards.find((c) => c.dataset.slug === slug),
            color = card ? card.dataset.color : '#888';
          const icon = card ? card.querySelector('img').getAttribute('src') : '',
            title = hs[0].course,
            ls = hs.filter((x) => x.kind === 'lesson');
          const base = '/c/' + encodeURIComponent(slug) + '/';

          return (
            `<div class="grp" style="--cc:${escH(color)}"><a class="gh" href="${card ? card.href : base}"><img src="${icon}" width="28" height="28" alt=""><b>${escH(title)}</b><small>${ls.length ? 'found in ' + ls.length + (ls.length === 1 ? ' lesson' : ' lessons') : 'match in the title'}</small></a>` +
            ls
              .map(
                (x, i) =>
                  `<a class="hit" href="${base}#l${x.lesson + 1}"${i >= 5 ? ' hidden' : ''}><span class="n">${x.lesson + 1}</span><span class="h">${escH(x.title)}</span><span class="s">${snippet(x)}</span></a>`,
              )
              .join('') +
            (ls.length > 5
              ? `<button class="more" type="button">${ls.length - 5} more</button>`
              : '') +
            '</div>'
          );
        })
        .join('');
      document.getElementById('none').hidden = r.length > 0;

      if (r.length) {
        const v = items(),
          j = v.findIndex((e) => e.classList.contains('hit'));

        pick(by.size === 1 && j >= 0 ? j : 0);
      }
    })
    .catch((e) => {
      res.innerHTML = '<p class="empty">Search is unavailable: ' + escH(e.message) + '</p>';
    });
}

q.oninput = search;
res.addEventListener('click', (e) => {
  const b = e.target.closest('.more');

  if (!b) return;
  b.parentElement.querySelectorAll('.hit[hidden]').forEach((h) => (h.hidden = false));
  b.remove();
});
q.addEventListener('focus', () => index(), { once: true });
const showHelp = (v) => (help.hidden = v === undefined ? !help.hidden : !v);

document.getElementById('keys').onclick = () => showHelp(true);

help.onclick = (e) => {
  if (e.target === help) showHelp(false);
};

const lastCourse = () => {
  try {
    return localStorage.getItem('learn-last');
  } catch (e) {
    return null;
  }
};

document.addEventListener('keydown', (e) => {
  if (e.altKey) return;

  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
    e.preventDefault();
    q.focus();
    q.select();
    return;
  }

  if (e.ctrlKey || e.metaKey) return;

  if (e.key === 'Escape') {
    if (!help.hidden) showHelp(false);
    else if (q.value || document.activeElement === q) {
      q.value = '';
      search();
      q.blur();
    }

    return;
  }

  const typing = document.activeElement === q;

  if (typing) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      q.blur();
      pick(sel < 0 ? 0 : sel);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const v = items();

      if (v.length) location.href = v[Math.max(0, sel)].href;
    }

    return;
  }

  if (e.key === '?' || (e.code === 'Slash' && e.shiftKey)) {
    e.preventDefault();
    showHelp();
    return;
  }

  if (e.key === '/' || (e.code === 'Slash' && !e.shiftKey)) {
    e.preventDefault();
    q.focus();
    return;
  }

  if (e.shiftKey) return;
  const c = document.querySelector(
    '.card[data-k="' + (/^Digit\d$/.test(e.code) ? e.code.slice(5) : e.key) + '"]',
  );

  if (c) {
    location.href = c.href;
    return;
  }

  if (e.code === 'KeyC') {
    const s = lastCourse(),
      card = cards.find((x) => x.dataset.slug === s);

    if (card) location.href = card.href;
    return;
  }

  const n = cols(),
    mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: n, ArrowUp: -n, KeyJ: 1, KeyK: -1 }[
      e.key.startsWith('Arrow') ? e.key : e.code
    ];

  if (mv) {
    e.preventDefault();
    const t = sel < 0 ? 0 : sel + mv;

    if (Math.abs(mv) > 1 && (t < 0 || t >= items().length)) return;
    pick(t);
    return;
  }

  if (e.key === 'Enter' && sel >= 0) {
    location.href = items()[sel].href;
  }
});

{
  const s = lastCourse(),
    i = cards.findIndex((x) => x.dataset.slug === s);

  if (i >= 0) pick(i);
}

// a course page sends / and Ctrl+K here as /#search
if (location.hash === '#search') {
  history.replaceState(null, '', '/');
  q.focus();
}
