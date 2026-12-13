// search.js – one search across words and grammar cards (ignores case and umlauts)
window.DL = window.DL || {};

DL.search = function (state, query) {
  const f = DL.checker.fold;
  const q = f(query);
  if (!q) return { words: [], rules: [] };
  const terms = q.split(' ');
  const hit = text => { const t = f(text); return terms.every(x => t.includes(x)); };

  const words = DL.content.allWords(state).filter(w =>
    hit([w.de, w.en, w.plural, w.exDe, w.exEn, w.type, w.case].join(' ')));
  // exact word matches first
  words.sort((a, b) => (f(b.de).endsWith(q) || f(b.en) === q) - (f(a.de).endsWith(q) || f(a.en) === q));

  const rules = DL.content.cards.filter(c =>
    hit([c.title, c.tags.join(' '), c.text.join(' '), c.italian, c.table.map(r => r.join(' ')).join(' '), c.examples.join(' '), c.mistakes.join(' ')].join(' ')));
  // title/tag matches first
  rules.sort((a, b) => hit(b.title + ' ' + b.tags.join(' ')) - hit(a.title + ' ' + a.tags.join(' ')));
  return { words: words.slice(0, 60), rules: rules.slice(0, 30) };
};
