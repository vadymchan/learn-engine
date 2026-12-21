// Libraries the page loads as <script> tags, outside the bundle, and the handle tests read.
declare const katex: {
  render(tex: string, el: HTMLElement, opts?: object): void;
  renderToString(tex: string, opts?: object): string;
};
declare function renderMathInElement(el: HTMLElement, opts?: object): void;
declare const MiniSearch: any;

interface Window {
  katex?: typeof katex;
  renderMathInElement?: typeof renderMathInElement;
  Learn: { L: any[]; render?: () => void; typeset?: () => void; clean?: (s: string) => string };
}
