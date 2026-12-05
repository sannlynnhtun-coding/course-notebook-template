import { readFile } from 'node:fs/promises';

export const glossary = JSON.parse(await readFile(new URL('../content/glossary.json', import.meta.url), 'utf8'));

const terms = new Map();
for (const [term, entry] of Object.entries(glossary)) {
  if (!entry.definition.trim() || !entry.example.trim()) throw Error('Incomplete glossary entry: ' + term);
  for (const spelling of [term, ...entry.aliases]) {
    const key = spelling.toLowerCase();
    if (terms.has(key)) throw Error('Duplicate glossary term or alias: ' + spelling);
    terms.set(key, term);
  }
}
const variants = [...terms.keys()].sort((a, b) => b.length - a.length)
  .map(term => term.replace(/[.*+?^$\\{}()[\]|]/g, '\\$&'));
const pattern = new RegExp('(?<![A-Za-z0-9_])(?:' + variants.join('|') + ')(?![A-Za-z0-9_])', 'gi');
const skipped = 'a, button:not([data-study-mark]), pre, nav, footer, aside, script, style, summary, kbd';

export function annotateGlossary($, article) {
  if (!terms.size) return;
  function walk(element) {
    for (const node of [...element.contents()]) {
      if (node.type === 'tag') {
        const child = $(node);
        if (!child.is(skipped)) walk(child);
      } else if (node.type === 'text') {
        const fragment = $('<span>');
        function appendText(value) {
          if (value) fragment.append($('<span>').text(value).contents());
        }
        let last = 0;
        for (const match of node.data.matchAll(pattern)) {
          const spelling = match[0];
          const key = spelling.toLowerCase();
          appendText(node.data.slice(last, match.index));
          fragment.append($('<button type="button" class="glossary-term" aria-haspopup="dialog">')
            .attr('data-glossary-term', terms.get(key)).text(spelling));
          last = match.index + spelling.length;
        }
        if (last) {
          appendText(node.data.slice(last));
          $(node).replaceWith(fragment.contents());
        }
      }
    }
  }
  walk(article);
}
