import { L, SLUG, cur, go, redraw, setCur, setRedraw } from './state.js';
import { $, $$, esc, timers } from '../blocks/common.js';
import { CourseSearch } from './search.js';

/* =====================================================================
   shell
   ===================================================================== */
let seen = new Set();

try {
  seen = new Set(JSON.parse(localStorage.getItem(SLUG + '-seen') || '[]'));
} catch (e) {}

function mark(i) {
  seen.add(i);

  try {
    localStorage.setItem(SLUG + '-seen', JSON.stringify([...seen]));
  } catch (e) {}
}

/* "done" = the user pressed "Got it"; only this counts as progress */
let done = new Set();

try {
  done = new Set(JSON.parse(localStorage.getItem(SLUG + '-done') || '[]'));
} catch (e) {}

function saveDone() {
  try {
    localStorage.setItem(SLUG + '-done', JSON.stringify([...done]));
  } catch (e) {}
}

function toggleDone(i) {
  done.has(i) ? done.delete(i) : done.add(i);
  saveDone();
  paintProgress();
}

function paintProgress() {
  $$('#pills button').forEach((b) => {
    const i = +b.dataset.i;

    b.classList.toggle('done', done.has(i));
  });
  const n = [...done].filter((i) => i < L.length).length,
    pc = $('#pills .pcount');

  if (pc) pc.textContent = n ? `${n}/${L.length}` : '';
  const d = $('#done');

  if (d) {
    const on = done.has(cur);

    d.classList.toggle('on', on);
    d.textContent = on ? '✓ Got it' : 'Got it';
    d.setAttribute('aria-pressed', on);
  }
}

function resetProgress() {
  done.clear();
  seen.clear();

  try {
    ['done', 'seen', 'last'].forEach((k) => localStorage.removeItem(SLUG + '-' + k));
  } catch (e) {}

  render();
}

function render() {
  timers.forEach((t) => t());
  timers.length = 0;
  const m = /^#l(\d+)$/.exec(location.hash);

  setCur(m ? Math.max(0, Math.min(L.length - 1, +m[1] - 1)) : 0);
  const l = L[cur];

  mark(cur);

  try {
    localStorage.setItem(SLUG + '-last', String(cur));
    localStorage.setItem(SLUG + '-total', String(L.length));
    localStorage.setItem('learn-last', SLUG);
  } catch (e) {}

  const cl = $('#crumb-lesson');

  if (cl) cl.textContent = `Lesson ${cur + 1}: ${l.title}`;
  $('#pills').innerHTML =
    L.map(
      (o, i) =>
        `<button class="${i === cur ? 'cur' : seen.has(i) ? 'seen' : ''}" data-i="${i}" title="${esc(o.title)}">${i + 1}</button>`,
    ).join('') + '<span class="pcount" title="Lessons marked “Got it”"></span>';
  $$('#pills button').forEach((b) => (b.onclick = () => go(+b.dataset.i)));
  $('#lesson').innerHTML =
    `<p class="kicker">Lesson ${cur + 1} of ${L.length}</p><h2>${l.title}</h2><div class="idea"><b>Main idea:</b> ${l.idea}</div>${l.html}
    <div class="rem"><b>Remember</b><ul>${l.remember.map((r) => `<li>${r}</li>`).join('')}</ul></div>
    <div class="ref">The same in the text: ${l.ref}</div>
    <div class="foot"><button id="prev" title="Key ←" ${cur === 0 ? 'disabled' : ''}>← Back</button><button id="done" class="donebtn" title="Mark the lesson as understood (E)"></button><button id="next" class="primary" title="Key →" ${cur === L.length - 1 ? 'disabled' : ''}>Next<span class="nt">: ${cur < L.length - 1 ? esc(L[cur + 1].title) : ''}</span> →</button></div>`;
  CourseSearch.tag($('#lesson'));
  $('#prev').onclick = () => go(cur - 1);
  $('#next').onclick = () => go(cur + 1);
  $('#done').onclick = () => toggleDone(cur);
  paintProgress();
  setRedraw(l.redraw || null);
  l.init && l.init();
  typeset();
  window.scrollTo(0, 0);
  CourseSearch.land();
}

let tsPending = false,
  tsObs = null;

function typeset() {
  if (!window.renderMathInElement) return;
  const el = $('#lesson');

  if (tsObs) tsObs.disconnect();

  try {
    renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
      ],
      throwOnError: false,
      trust: true,
      strict: false,
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'button'],
    });
  } catch (e) {}

  if (tsObs) tsObs.observe(el, { childList: true, subtree: true });
}

tsObs = new MutationObserver(() => {
  if (tsPending) return;
  tsPending = true;
  requestAnimationFrame(() => {
    tsPending = false;
    typeset();
  });
});
window.addEventListener('load', typeset);
window.addEventListener('hashchange', render);
/* keys follow common apps: arrows lessons (slides), Home/End first/last (slides), / and Ctrl+K search in this course (GitHub, Slack),
   g then h home (GitHub/Gmail "go to"), E done (GitHub notifications), ? help, Esc closes; letters are off while typing */
const HOME_OK = location.pathname.startsWith('/c/'); // an exported artifact has no course list

if (!HOME_OK) $('#crumbs').classList.add('nohome');

const help = (show) => {
  const k = $('#keyhelp');

  k.hidden = show === undefined ? !k.hidden : !show;
};

$('#keys').onclick = () => help(true);

$('#reset').onclick = () => {
  $('#reset').hidden = true;
  $('#resetq').hidden = false;
};

$('#reset-no').onclick = () => {
  $('#reset').hidden = false;
  $('#resetq').hidden = true;
};

$('#reset-yes').onclick = () => {
  resetProgress();
  $('#reset').hidden = false;
  $('#resetq').hidden = true;
  help(false);
};

$('#keyhelp').onclick = (e) => {
  if (e.target.id === 'keyhelp') help(false);
};

CourseSearch.init(SLUG);
if (!HOME_OK) $('#sall').hidden = true;
let gAt = 0; // time of a lone "g": the next key within 1.5 s completes "g h"

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === 'KeyK') {
    e.preventDefault();
    CourseSearch.open();
    return;
  }

  if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
  const t = /** @type {HTMLElement} */ (e.target);

  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;

  if (e.key === '?' || (e.code === 'Slash' && e.shiftKey)) {
    e.preventDefault();
    help();
    return;
  }

  if (e.key === 'Escape') {
    CourseSearch.close();
    help(false);
    return;
  }

  if (CourseSearch.isOpen()) return;

  if (e.key === '/' || (e.code === 'Slash' && !e.shiftKey)) {
    e.preventDefault();
    CourseSearch.open();
    return;
  }

  if (e.shiftKey) return;
  const g = Date.now() - gAt < 1500;

  gAt = 0;

  if (g && e.code === 'KeyH' && HOME_OK) {
    e.preventDefault();
    location.href = '/';
    return;
  }

  if (e.code === 'KeyG') {
    gAt = Date.now();
    return;
  }

  if (e.code === 'KeyE') {
    e.preventDefault();
    toggleDone(cur);
    return;
  }

  if (e.key === 'Home') {
    e.preventDefault();
    go(0);
    return;
  }

  if (e.key === 'End') {
    e.preventDefault();
    go(L.length - 1);
    return;
  }

  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  go(cur + (e.key === 'ArrowRight' ? 1 : -1));
});
window.addEventListener('resize', () => {
  redraw && redraw();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  redraw && redraw();
});
new MutationObserver(() => {
  redraw && redraw();
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
render();

// tests and the search index read the course through this
window.Learn = { L, render, typeset };
