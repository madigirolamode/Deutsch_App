// content.js – loads lessons, words and grammar cards from the JSON files in /data
window.DL = window.DL || {};

DL.content = (function () {
  // To add a new level: create data/b1.json with the same structure and add 'data/b1.json' here.
  const LEVEL_FILES = ['data/a1.json', 'data/a2.json'];
  const GRAMMAR_FILE = 'data/grammar.json';

  const C = {
    levels: [],      // [{level, units:[{id,title,goal,lessons:[...]}]}]
    lessons: [],     // flat list in learning order
    lessonById: {},
    unitById: {},
    words: {},       // id -> word (with lessonId)
    drills: {},      // id -> drill (with lessonId)
    cards: [],
    cardById: {}
  };

  async function load() {
    const res = await Promise.all(LEVEL_FILES.concat([GRAMMAR_FILE]).map(f => fetch(f).then(r => {
      if (!r.ok) throw new Error('Cannot load ' + f);
      return r.json();
    })));
    const grammar = res.pop();
    C.levels = res;
    res.forEach(lv => lv.units.forEach(u => {
      u.level = lv.level;
      C.unitById[u.id] = u;
      u.lessons.forEach(l => {
        l.unitId = u.id; l.level = lv.level;
        l.index = C.lessons.length;
        C.lessons.push(l);
        C.lessonById[l.id] = l;
        l.words.forEach(w => { w.lessonId = l.id; C.words[w.id] = w; });
        l.drills.forEach(d => { d.lessonId = l.id; C.drills[d.id] = d; });
      });
    }));
    C.cards = grammar.cards;
    C.cards.forEach(c => { C.cardById[c.id] = c; });
    return C;
  }

  // word with my edits applied + my custom words
  function word(state, id) {
    const w = C.words[id] || state.custom.find(x => x.id === id);
    if (!w) return null;
    const e = state.edits[id];
    return e ? Object.assign({}, w, e) : w;
  }

  function allWords(state) {
    return Object.keys(C.words).map(id => word(state, id)).concat(state.custom);
  }

  // display format: "table = der Tisch (die Tische)"
  function label(w) {
    let s = w.de;
    if (w.type === 'noun' && w.plural) s += ' (' + w.plural + ')';
    return s;
  }

  // the first lesson that is not yet completed = the current lesson
  function currentLesson(state) {
    const start = state.settings.startLesson ? C.lessonById[state.settings.startLesson] : null;
    for (const l of C.lessons) {
      if (start && l.index < start.index) continue;
      const ls = state.lessons[l.id];
      if (!ls || !ls.done) return l;
    }
    return C.lessons[C.lessons.length - 1];
  }

  function isUnlocked(state, lesson) {
    const cur = currentLesson(state);
    const ls = state.lessons[lesson.id];
    return lesson.index <= cur.index || (ls && ls.done);
  }

  return Object.assign(C, { load, word, allWords, label, currentLesson, isUnlocked });
})();
