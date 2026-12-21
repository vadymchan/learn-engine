// Course state shared by the runtime and the lessons. A course module fills it with init()
// before app.js runs (build.js imports the course first), so app.js finds the lessons in place.

export const L = [];
export let SLUG = '';
export let cur = 0;
export let redraw = null;

export function init(slug, lessons) {
  SLUG = slug;
  L.push(...lessons.flat());
}

export function setCur(i) {
  cur = i;
}

// a lesson that redraws on resize or theme change: setRedraw(draw) inside init()
export function setRedraw(fn) {
  redraw = fn;
}

// open lesson i (0-based); app.js renders on hashchange
export function go(i) {
  i = Math.max(0, Math.min(L.length - 1, i));
  if (location.hash !== '#l' + (i + 1)) location.hash = 'l' + (i + 1);
  else window.dispatchEvent(new HashChangeEvent('hashchange'));
}
