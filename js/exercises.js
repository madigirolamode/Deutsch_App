// exercises.js – builds the daily session and turns words/drills into exercises (tasks)
window.DL = window.DL || {};

DL.exercises = (function () {
  const U = () => DL.util;
  const C = () => DL.content;

  // ---------- single tasks ----------
  // every task: {id (item id), kind, prompt, ...} – the UI renders it, the checker grades it

  function intro(w) { return { id: w.id, kind: 'intro', word: w, graded: false }; }

  // recognition (easy, for brand-new words): see German, pick English
  function mcRecognise(w, pool) {
    const others = U().shuffle(pool.filter(x => x.id !== w.id && x.en !== w.en)).slice(0, 3).map(x => x.en);
    return { id: w.id, kind: 'mc', word: w, q: w.de, sub: 'What does this mean?', answer: w.en, options: U().shuffle([w.en].concat(others)), speak: w.de };
  }

  // production: English -> type German (default)
  function typeEnDe(w) {
    const hint = w.type === 'noun' ? 'Type the German noun with its article' : w.type === 'verb' ? 'Type the German infinitive' : 'Type the German';
    return { id: w.id, kind: 'type', word: w, q: w.en, sub: hint, answer: w.de, noun: w.type === 'noun' ? { article: w.article, noun: w.noun } : null, speak: w.de, why: whyForWord(w) };
  }

  function typeDeEn(w) {
    return { id: w.id, kind: 'type', word: w, q: w.de, sub: 'Type the English meaning', answer: w.en, speak: w.de, lang: 'en', why: whyForWord(w) };
  }

  function article(w) {
    return { id: w.id, kind: 'article', word: w, q: w.noun, sub: 'der, die or das? (' + w.en + ')', answer: w.article, options: ['der', 'die', 'das'], speak: w.de, why: 'g-gender',
      explain: w.noun + ' is ' + DL.checker.genderName(w.article) + '.' };
  }

  function plural(w) {
    return { id: w.id, kind: 'type', word: w, q: w.de, sub: 'Type the plural (with "die")', answer: w.plural, speak: w.plural, why: 'g-articles-nom',
      explain: 'Plural of ' + w.de + ': ' + w.plural + '.' };
  }

  function verbForm(w) {
    if (w.perfekt && Math.random() < 0.5) {
      return { id: w.id, kind: 'type', word: w, q: w.de, sub: 'Perfekt: er / sie … (type e.g. "hat gemacht")', answer: w.perfekt, speak: 'er ' + w.perfekt, why: w.perfekt.startsWith('ist') ? 'g-perfekt-sein' : 'g-perfekt-haben',
        explain: w.de + ' → er ' + w.perfekt + '.' };
    }
    return { id: w.id, kind: 'type', word: w, q: w.de, sub: 'Present: er / sie / es …', answer: w.present3, speak: 'er ' + w.present3, why: w.separable ? 'g-separable' : w.irregular ? 'g-strong-verbs' : 'g-present',
      explain: w.de + ' → er ' + w.present3 + '.' };
  }

  function listen(w) {
    return { id: w.id, kind: 'listen', word: w, q: '', sub: 'Listen and type what you hear', answer: w.de, noun: w.type === 'noun' ? { article: w.article, noun: w.noun } : null, speak: w.de, why: whyForWord(w) };
  }

  function whyForWord(w) {
    const l = C().lessonById[w.lessonId];
    if (w.type === 'noun') return 'g-gender';
    return l ? l.grammar : null;
  }

  function fromDrill(d) {
    const l = C().lessonById[d.lessonId];
    const why = l ? l.grammar : null;
    if (d.kind === 'gap') return { id: d.id, kind: 'type', drill: d, q: d.q, sub: d.en, answer: d.answers, explain: d.why, why, speak: null, isGap: true };
    if (d.kind === 'order') {
      const tokens = d.answer.replace(/[.!?]$/, '').split(/\s+/);
      let shuffled = U().shuffle(tokens);
      for (let k = 0; k < 5 && shuffled.join(' ') === tokens.join(' '); k++) shuffled = U().shuffle(tokens);
      return { id: d.id, kind: 'order', drill: d, q: d.en, sub: 'Put the words in the right order', tokens: shuffled, answer: [d.answer].concat(d.alts || []), explain: d.why, why, speak: d.answer };
    }
    if (d.kind === 'spot') return { id: d.id, kind: 'type', drill: d, q: d.wrong, sub: 'Spot the mistake – type the correct sentence', answer: d.answer, prefill: d.wrong, explain: d.why, why, speak: d.answer, sentence: true };
    if (d.kind === 'mc') return { id: d.id, kind: 'mc', drill: d, q: d.q, sub: 'Choose the correct answer', answer: d.answer, options: U().shuffle([d.answer].concat(d.options)), explain: d.why, why };
  }

  // choose an exercise type for a word depending on how well it is known
  function reviewTask(w, item, easy) {
    const box = item ? item.box : 1;
    const r = Math.random();
    if (easy && box <= 1) return r < 0.5 ? mcRecognise(w, poolFor(w)) : typeEnDe(w);
    if (w.type === 'noun') {
      if (box <= 3 && r < 0.25) return article(w);
      if (w.plural && box >= 2 && r < 0.4) return plural(w);
    }
    if (w.type === 'verb' && w.present3 && box >= 2 && r < 0.35) return verbForm(w);
    if (box >= 3 && r > 0.85 && DL.ui && DL.ui.canSpeak()) return listen(w);
    if (box >= 4 && r > 0.75) return typeDeEn(w);
    return typeEnDe(w);
  }

  function poolFor(w) {
    const l = C().lessonById[w.lessonId];
    let pool = l ? l.words.slice() : [];
    if (pool.length < 4) pool = Object.values(C().words).slice(0, 40);
    return pool;
  }

  function taskForItem(state, id, easy) {
    if (C().drills[id]) return fromDrill(C().drills[id]);
    const w = C().word(state, id);
    if (!w) return null;
    return reviewTask(w, state.items[id], easy);
  }

  // ---------- daily session ----------
  // returns {lessonId, tasks: [...], info}
  function buildDaily(state, opts) {
    opts = opts || {};
    const s = state.settings;
    const today = U().today();
    const lesson = opts.lesson || C().currentLesson(state);
    const ls = DL.srs.lessonState(state, lesson.id);
    if (!ls.started) ls.started = today;
    const slow = DL.srs.struggling(state, lesson.id, today);
    const target = Math.max(15, Math.round(s.sessionMinutes * 3)); // ~3 tasks per minute

    // 1) warm-up: due reviews (mistakes first), max ~45% of the session
    const due = Object.keys(state.items).filter(id => DL.srs.isDue(state.items[id], today) && (C().words[id] || C().drills[id] || state.custom.some(x => x.id === id)));
    due.sort((a, b) => (state.items[b].mistake - state.items[a].mistake) || (state.items[a].box - state.items[b].box));
    const reviewIds = due.slice(0, Math.round(target * (slow ? 0.6 : 0.45)));
    const warmup = reviewIds.map(id => taskForItem(state, id, slow)).filter(Boolean);

    // 2) new words from the current lesson (fewer when struggling)
    const todayNew = (state.days[today] && state.days[today].newWords) || 0;
    let nNew = Math.max(0, (slow ? Math.ceil(s.newPerDay / 2) : s.newPerDay) - todayNew);
    const unseen = lesson.words.filter(w => !state.items[w.id] || state.items[w.id].box === 0).map(w => C().word(state, w.id));
    const newWords = unseen.slice(0, nNew);
    const pool = lesson.words;
    const learn = [];
    newWords.forEach(w => { learn.push(intro(w)); learn.push(mcRecognise(w, pool)); });

    // 3) grammar focus: rule card + 4-6 drills of this lesson (least practised first)
    const drills = lesson.drills.slice().sort((a, b) => ((state.items[a.id] || {}).seen || 0) - ((state.items[b.id] || {}).seen || 0));
    const nDrills = slow ? 4 : 6;
    const grammar = [{ id: lesson.grammar, kind: 'rule', card: lesson.grammar, graded: false, again: slow }]
      .concat(drills.slice(0, nDrills).map(fromDrill));

    // 4) mixed practice: produce today's new words + some lesson words already seen
    const seenLesson = lesson.words.filter(w => state.items[w.id] && state.items[w.id].box > 0 && !reviewIds.includes(w.id)).map(w => C().word(state, w.id));
    const mixedWords = newWords.map(w => typeEnDe(w))
      .concat(newWords.filter(w => w.type === 'noun').slice(0, 3).map(article))
      .concat(U().shuffle(seenLesson).slice(0, Math.max(3, target - warmup.length - learn.length - grammar.length - newWords.length)).map(w => reviewTask(w, state.items[w.id], slow)));
    const extraDrills = drills.slice(nDrills, nDrills + 3).map(fromDrill);
    const mixed = U().shuffle(mixedWords.concat(extraDrills));

    const tasks = warmup.concat(learn, grammar, mixed);
    return { type: 'daily', lessonId: lesson.id, tasks, slow, newWordIds: newWords.map(w => w.id), info: { reviews: warmup.length, newWords: newWords.length, drills: grammar.length - 1 } };
  }

  // checkpoint: mixed items from the lesson
  function buildCheckpoint(state, lesson) {
    const n = state.settings.checkpointSize;
    const words = U().shuffle(lesson.words).slice(0, Math.ceil(n / 2)).map(w => typeEnDe(C().word(state, w.id)));
    const drills = U().shuffle(lesson.drills).slice(0, n - words.length).map(fromDrill);
    return { type: 'checkpoint', lessonId: lesson.id, tasks: U().shuffle(words.concat(drills)) };
  }

  // unit test: cumulative review across all lessons in a unit
  function buildUnitTest(state, unit) {
    const words = [], drills = [];
    unit.lessons.forEach(l => {
      U().shuffle(l.words).slice(0, 2).forEach(w => words.push(typeEnDe(C().word(state, w.id))));
      U().shuffle(l.drills).slice(0, 1).forEach(d => drills.push(fromDrill(d)));
    });
    return { type: 'unittest', unitId: unit.id, tasks: U().shuffle(words.concat(drills)).slice(0, 15) };
  }

  // practise only the Mistakes list
  function buildMistakes(state) {
    const ids = Object.keys(state.items).filter(id => state.items[id].mistake);
    return { type: 'mistakes', tasks: U().shuffle(ids).slice(0, 25).map(id => taskForItem(state, id, false)).filter(Boolean) };
  }

  // practise one lesson again (any unlocked lesson)
  function buildLessonPractice(state, lesson) {
    const words = lesson.words.filter(w => state.items[w.id] && state.items[w.id].box > 0).map(w => C().word(state, w.id));
    const tasks = U().shuffle(words).slice(0, 12).map(w => reviewTask(w, state.items[w.id], false))
      .concat(U().shuffle(lesson.drills).slice(0, 6).map(fromDrill));
    return { type: 'practice', lessonId: lesson.id, tasks: [{ id: lesson.grammar, kind: 'rule', card: lesson.grammar, graded: false }].concat(U().shuffle(tasks)) };
  }

  return { buildDaily, buildCheckpoint, buildUnitTest, buildMistakes, buildLessonPractice, typeEnDe, article, plural, fromDrill, taskForItem };
})();
