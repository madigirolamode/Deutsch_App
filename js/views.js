// views.js – the four tabs: Today, Path, Library (Words / Grammar), Progress (+ Settings)
window.DL = window.DL || {};

DL.views = (function () {
  const esc = s => DL.util.esc(s);
  const C = () => DL.content;
  let libTab = 'words', libQuery = '', wordFilter = { lesson: '', type: '', gender: '', mastery: '' };

  // ================= TODAY =================
  function today(v) {
    const st = DL.state, t = DL.util.today();
    const lesson = C().currentLesson(st);
    const unit = C().unitById[lesson.unitId];
    const ls = DL.srs.lessonState(st, lesson.id);
    const due = Object.keys(st.items).filter(id => DL.srs.isDue(st.items[id], t)).length;
    const unseen = lesson.words.filter(w => !st.items[w.id] || st.items[w.id].box === 0).length;
    const mistakes = Object.values(st.items).filter(i => i.mistake).length;
    const d = st.days[t];
    const slow = DL.srs.struggling(st, lesson.id, t);
    const ready = DL.srs.readyForCheckpoint(st, lesson.id) && !ls.done;
    const doneUnit = unitToTest(st);

    let h = '<header><div class="kicker">' + esc(lesson.level + ' · ' + unit.title) + '</div><h1>' + esc(lesson.title) + '</h1>' +
      '<p class="muted">' + esc(unit.goal) + '</p></header>';
    h += '<div class="stats3"><div><b>' + due + '</b><span>to review</span></div><div><b>' + Math.min(unseen, st.settings.newPerDay) + '</b><span>new words</span></div><div><b>' + streak(st) + '</b><span>day streak</span></div></div>';
    if (d && d.a) h += '<p class="muted small center">Today: ' + d.a + ' answers · ' + DL.util.pct(d.c, d.a) + '% correct</p>';
    if (slow) h += '<p class="note">Your recent accuracy is low, so today\'s session has fewer new words and more review.</p>';
    h += '<button type="button" class="btn primary block" id="start">' + (d && d.a ? 'Continue learning' : 'Start today\'s session') + '</button>';
    if (ready) h += '<button type="button" class="btn block" id="cp">Lesson checkpoint – unlock the next lesson</button>';
    else h += '<p class="muted small center">' + progressLine(st, lesson) + '</p>';
    if (doneUnit) h += '<button type="button" class="btn block" id="ut">Unit test: ' + esc(doneUnit.title) + '</button>';
    if (mistakes) h += '<button type="button" class="btn ghost block" id="mis">Practise my mistakes (' + mistakes + ')</button>';
    h += '<button type="button" class="btn ghost block" data-card="' + lesson.grammar + '">Today\'s grammar: ' + esc(C().cardById[lesson.grammar].title) + '</button>';
    v.innerHTML = h;
    DL.ui.bindCommon(v);
    v.querySelector('#start').addEventListener('click', () => DL.session.start(DL.exercises.buildDaily(st)));
    if (ready) v.querySelector('#cp').addEventListener('click', () => DL.session.start(DL.exercises.buildCheckpoint(st, lesson)));
    if (doneUnit) v.querySelector('#ut').addEventListener('click', () => DL.session.start(DL.exercises.buildUnitTest(st, doneUnit)));
    if (mistakes) v.querySelector('#mis').addEventListener('click', () => DL.session.start(DL.exercises.buildMistakes(st)));
  }

  function progressLine(st, lesson) {
    const s = st.settings, ls = DL.srs.lessonState(st, lesson.id);
    const last = ls.sessions.slice(-s.unlockSessions);
    const seen = lesson.words.filter(w => st.items[w.id] && st.items[w.id].box > 0).length;
    return 'Words introduced: ' + seen + '/' + lesson.words.length + ' · Last sessions: ' + (last.length ? last.map(a => a + '%').join(', ') : '–') +
      ' · Checkpoint after ' + s.unlockSessions + ' sessions ≥ ' + s.unlockAccuracy + '%';
  }

  // the most recent fully completed unit without a passed test
  function unitToTest(st) {
    let found = null;
    C().levels.forEach(lv => lv.units.forEach(u => {
      const done = u.lessons.every(l => st.lessons[l.id] && st.lessons[l.id].done);
      if (done && !(st.unitTests[u.id] >= st.settings.unlockAccuracy)) found = u;
    }));
    return found;
  }

  function streak(st) {
    let n = 0, d = DL.util.today();
    if (!(st.days[d] && st.days[d].a)) d = DL.util.addDays(d, -1);
    while (st.days[d] && st.days[d].a) { n++; d = DL.util.addDays(d, -1); }
    return n;
  }

  // ================= PATH =================
  function path(v) {
    const st = DL.state;
    const cur = C().currentLesson(st);
    let h = '<header><h1>Learning path</h1><p class="muted">A1 → A2. Each lesson unlocks after ' + st.settings.unlockSessions + ' sessions at ≥ ' + st.settings.unlockAccuracy + '% and a short checkpoint.</p></header>';
    C().levels.forEach(lv => {
      h += '<h2 class="level">' + lv.level + '</h2>';
      lv.units.forEach(u => {
        const test = st.unitTests[u.id];
        h += '<section class="unit"><div class="unit-head"><b>' + esc(u.title) + '</b><span class="muted small">' + esc(u.goal) + (test != null ? ' · Unit test ' + test + '%' : '') + '</span></div><ol>';
        u.lessons.forEach(l => {
          const ls = st.lessons[l.id];
          const done = ls && ls.done, isCur = l.id === cur.id, open = C().isUnlocked(st, l);
          const status = done ? '✓' : isCur ? '●' : open ? '○' : '🔒';
          h += '<li><button type="button" class="lesson ' + (done ? 'done' : isCur ? 'cur' : open ? '' : 'locked') + '" data-l="' + l.id + '"><span class="st">' + status + '</span><span>' + esc(l.title) + '</span></button></li>';
        });
        h += '</ol></section>';
      });
    });
    v.innerHTML = h;
    v.querySelectorAll('.lesson').forEach(b => b.addEventListener('click', () => lessonSheet(b.dataset.l)));
    const c = v.querySelector('.lesson.cur'); if (c) c.scrollIntoView({ block: 'center' });
  }

  function lessonSheet(id) {
    const st = DL.state, l = C().lessonById[id];
    const open = C().isUnlocked(st, l), ls = DL.srs.lessonState(st, id);
    let h = '<div class="kicker">' + esc(l.level + ' · ' + C().unitById[l.unitId].title) + '</div><h2>' + esc(l.title) + '</h2>';
    h += '<p class="muted small">Source: ' + esc(l.source) + '</p>';
    h += '<button type="button" class="btn ghost" data-card="' + l.grammar + '">Grammar: ' + esc(C().cardById[l.grammar].title) + '</button>';
    h += '<h3>Words (' + l.words.length + ')</h3><ul class="list">' + l.words.map(w => {
      const it = st.items[w.id];
      return '<li class="' + DL.ui.gcls(w) + '" data-word="' + w.id + '">' + esc(w.en) + ' = <b>' + esc(C().label(w)) + '</b> <span class="muted small">' + DL.srs.mastery(it) + '</span></li>';
    }).join('') + '</ul>';
    if (ls.sessions.length) h += '<p class="muted small">Session accuracy: ' + ls.sessions.map(a => a + '%').join(', ') + '</p>';
    if (open && st.lessons[id] && l.words.some(w => st.items[w.id] && st.items[w.id].box > 0)) h += '<button type="button" class="btn primary block" id="pr">Practise this lesson</button>';
    if (!open) h += '<p class="note">Locked. Finish the previous lessons first, or set a later starting point in Progress → Settings if you already know this material.</p>';
    DL.ui.openSheet(h, s => {
      const b = s.querySelector('#pr');
      if (b) b.addEventListener('click', () => { DL.ui.closeSheet(); DL.session.start(DL.exercises.buildLessonPractice(st, l)); });
    });
  }

  // ================= LIBRARY =================
  function library(v) {
    let h = '<header><h1>Library</h1></header>' +
      '<div class="search"><input type="search" id="q" placeholder="Search words and rules (e.g. dativ, Tisch)" value="' + esc(libQuery) + '" autocapitalize="off" autocorrect="off"></div>' +
      '<div class="seg"><button type="button" data-t="words" class="' + (libTab === 'words' ? 'on' : '') + '">Words</button><button type="button" data-t="grammar" class="' + (libTab === 'grammar' ? 'on' : '') + '">Grammar</button></div>' +
      '<div id="libbody" aria-live="polite"></div>';
    v.innerHTML = h;
    const q = v.querySelector('#q');
    q.addEventListener('input', () => { libQuery = q.value; libBody(v); });
    v.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => { libTab = b.dataset.t; libQuery = ''; library(v); }));
    libBody(v);
  }

  function libBody(v) {
    const body = v.querySelector('#libbody');
    const st = DL.state;
    if (libQuery.trim()) {
      const r = DL.search(st, libQuery);
      let h = '<h3>Words (' + r.words.length + ')</h3>' + (r.words.length ? wordList(r.words) : '<p class="muted">No words found.</p>');
      h += '<h3>Rules (' + r.rules.length + ')</h3>' + (r.rules.length ? ruleList(r.rules) : '<p class="muted">No rules found.</p>');
      body.innerHTML = h;
    } else if (libTab === 'words') {
      body.innerHTML = wordLog(st);
      body.querySelectorAll('select').forEach(s => s.addEventListener('change', () => { wordFilter[s.name] = s.value; libBody(v); }));
      body.querySelector('#add').addEventListener('click', addWord);
      body.querySelector('#csv').addEventListener('click', exportCsv);
    } else {
      body.innerHTML = grammarList(st);
    }
    DL.ui.bindCommon(body);
  }

  // Word Log: only words I have started, grouped by date
  function wordLog(st) {
    const f = wordFilter;
    const all = C().allWords(st).filter(w => st.items[w.id] && st.items[w.id].learnedOn);
    const list = all.filter(w => {
      const l = C().lessonById[w.lessonId];
      if (f.lesson && !(w.lessonId === f.lesson || (l && l.unitId === f.lesson))) return false;
      if (f.type && (f.type === 'other' ? ['noun', 'verb', 'adjective', 'phrase'].includes(w.type) : w.type !== f.type)) return false;
      if (f.gender && !(w.type === 'noun' && w.article === f.gender)) return false;
      if (f.mastery && DL.srs.mastery(st.items[w.id]) !== f.mastery) return false;
      return true;
    });
    const units = [];
    C().levels.forEach(lv => lv.units.forEach(u => units.push(u)));
    const opt = (name, label, opts) => '<select name="' + name + '" aria-label="' + label + '"><option value="">' + label + '</option>' +
      opts.map(o => '<option value="' + esc(o[0]) + '"' + (wordFilter[name] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
    let h = '<div class="filters">' +
      opt('lesson', 'All units', units.map(u => [u.id, u.level + ' · ' + u.title]).concat([['custom', 'My words']])) +
      opt('type', 'All types', [['noun', 'Nouns'], ['verb', 'Verbs'], ['adjective', 'Adjectives'], ['phrase', 'Phrases'], ['other', 'Other']]) +
      opt('gender', 'All genders', [['der', 'der'], ['die', 'die'], ['das', 'das']]) +
      opt('mastery', 'Any level', [['Learning', 'Learning'], ['Familiar', 'Familiar'], ['Mastered', 'Mastered']]) + '</div>';
    h += '<div class="row-actions"><button type="button" class="btn ghost" id="add">+ Add my word</button><button type="button" class="btn ghost" id="csv">Export CSV</button></div>';
    if (!all.length) return h + '<p class="muted">Your learned words will appear here, grouped by day. Start a session on the Today tab.</p>';
    h += '<p class="muted small">' + list.length + ' of ' + all.length + ' words</p>';
    const byDay = {};
    list.forEach(w => { const d = st.items[w.id].learnedOn; (byDay[d] = byDay[d] || []).push(w); });
    Object.keys(byDay).sort().reverse().forEach(d => {
      h += '<h3 class="day">' + formatDay(d) + ' <span class="muted small">(' + byDay[d].length + ')</span></h3>' + wordList(byDay[d]);
    });
    return h;
  }

  function formatDay(d) {
    const t = DL.util.today();
    if (d === t) return 'Today';
    if (d === DL.util.addDays(t, -1)) return 'Yesterday';
    const [y, m, dd] = d.split('-').map(Number);
    return new Date(y, m - 1, dd).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }

  function wordList(words) {
    const st = DL.state;
    return '<ul class="list">' + words.map(w => '<li class="tap ' + DL.ui.gcls(w) + '" data-word="' + w.id + '"><span>' + esc(w.en) + ' = <b>' + esc(C().label(w)) + '</b></span><span class="muted small">' + DL.srs.mastery(st.items[w.id]) + '</span></li>').join('') + '</ul>';
  }

  function ruleList(cards) {
    const st = DL.state;
    return '<ul class="list">' + cards.map(c => {
      const ls = c.lessonId && st.lessons[c.lessonId];
      const learned = !c.lessonId || (ls && ls.started);
      return '<li class="tap" data-card="' + c.id + '"><span>' + esc(c.title) + '</span><span class="muted small">' + esc(c.level) + (learned ? '' : ' · Preview') + '</span></li>';
    }).join('') + '</ul>';
  }

  function grammarList(st) {
    let h = '';
    ['A1', 'A2', 'A1–A2'].forEach(lv => {
      // order by learning path
      const cards = C().cards.filter(c => c.level === lv).sort((a, b) =>
        (a.lessonId ? C().lessonById[a.lessonId].index : 999) - (b.lessonId ? C().lessonById[b.lessonId].index : 999));
      if (cards.length) h += '<h3>' + (lv === 'A1–A2' ? 'Vocabulary topics' : lv + ' grammar') + '</h3>' + ruleList(cards);
    });
    return h;
  }

  // word detail + edit
  function wordDetail(id) {
    const st = DL.state, w = C().word(st, id);
    if (!w) return;
    const it = st.items[id];
    const l = C().lessonById[w.lessonId];
    let h = DL.ui.wordHtml(w);
    h += '<p class="muted small">' + (it ? 'Level: ' + DL.srs.mastery(it) + ' · correct ' + it.correct + ' / wrong ' + it.wrong + (it.due ? ' · next review ' + it.due : '') : 'Not studied yet') + '</p>';
    if (l) h += '<p class="muted small">Lesson: ' + esc(l.title) + '</p>';
    if (l) h += '<button type="button" class="btn ghost" data-card="' + l.grammar + '">Related rule</button> ';
    h += '<button type="button" class="btn ghost" id="edit">Edit</button>';
    DL.ui.openSheet(h, s => s.querySelector('#edit').addEventListener('click', () => editWord(id)));
  }

  function wordForm(w) {
    w = w || { type: 'noun', article: 'der' };
    const f = (n, lbl, val, ph) => '<label>' + lbl + '<input name="' + n + '" value="' + esc(val || '') + '" placeholder="' + (ph || '') + '" autocapitalize="off" autocorrect="off"></label>';
    return '<form id="wf" class="form">' +
      '<label>Type<select name="type">' + ['noun', 'verb', 'adjective', 'phrase', 'other'].map(t => '<option' + (w.type === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      f('en', 'English', w.en, 'e.g. table') +
      '<label>Article (nouns)<select name="article">' + ['der', 'die', 'das'].map(a => '<option' + (w.article === a ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></label>' +
      f('word', 'German (without article)', w.noun || (w.type === 'noun' ? '' : w.de), 'e.g. Tisch') +
      f('plural', 'Plural (nouns)', w.plural, 'e.g. die Tische') +
      f('exDe', 'Example (German, optional)', w.exDe) + f('exEn', 'Example (English, optional)', w.exEn) +
      '<p class="err" id="err" aria-live="polite"></p><button class="btn primary block">Save</button></form>';
  }

  function readForm(s) {
    const g = n => s.querySelector('[name=' + n + ']').value.trim();
    const type = g('type'), word = g('word'), en = g('en');
    if (!en || !word) { s.querySelector('#err').textContent = 'Please fill in English and German.'; return null; }
    const o = { type, en, exDe: g('exDe'), exEn: g('exEn') };
    if (type === 'noun') {
      const noun = word.charAt(0).toUpperCase() + word.slice(1);
      Object.assign(o, { article: g('article'), noun, de: g('article') + ' ' + noun, plural: g('plural') });
    } else o.de = word;
    return o;
  }

  function addWord() {
    DL.ui.openSheet('<h2>Add my word</h2>' + wordForm(null), s => s.querySelector('#wf').addEventListener('submit', e => {
      e.preventDefault();
      const o = readForm(s); if (!o) return;
      const st = DL.state, t = DL.util.today();
      o.id = 'c-' + Date.now(); o.lessonId = 'custom'; o.custom = true;
      st.custom.push(o);
      // schedule for review today
      st.items[o.id] = { box: 1, due: t, seen: 0, correct: 0, wrong: 0, fix: 0, mistake: false, learnedOn: t };
      DL.ui.save(); DL.ui.closeSheet(); DL.ui.render();
    }));
  }

  function editWord(id) {
    const st = DL.state, w = C().word(st, id);
    DL.ui.openSheet('<h2>Edit word</h2>' + wordForm(w) + (w.custom ? '<button type="button" class="btn ghost block" id="del">Delete this word</button>' : ''), s => {
      s.querySelector('#wf').addEventListener('submit', e => {
        e.preventDefault();
        const o = readForm(s); if (!o) return;
        if (w.custom) Object.assign(st.custom.find(x => x.id === id), o);
        else st.edits[id] = o;
        DL.ui.save(); DL.ui.closeSheet(); DL.ui.render();
      });
      const del = s.querySelector('#del');
      if (del) del.addEventListener('click', () => {
        if (!confirm('Delete this word?')) return;
        st.custom = st.custom.filter(x => x.id !== id); delete st.items[id];
        DL.ui.save(); DL.ui.closeSheet(); DL.ui.render();
      });
    });
  }

  function exportCsv() {
    const st = DL.state;
    const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
    const rows = [['date', 'english', 'german', 'plural', 'type', 'level', 'lesson', 'mastery'].join(',')];
    C().allWords(st).filter(w => st.items[w.id] && st.items[w.id].learnedOn)
      .sort((a, b) => st.items[a.id].learnedOn.localeCompare(st.items[b.id].learnedOn))
      .forEach(w => {
        const l = C().lessonById[w.lessonId];
        rows.push([st.items[w.id].learnedOn, w.en, w.de, w.plural || '', w.type, l ? l.level : '', l ? l.title : 'My words', DL.srs.mastery(st.items[w.id])].map(q).join(','));
      });
    DL.storage.download('word-log-' + DL.util.today() + '.csv', '\ufeff' + rows.join('\n'), 'text/csv');
  }

  // ================= PROGRESS + SETTINGS =================
  function progress(v) {
    const st = DL.state, t = DL.util.today();
    const learned = Object.keys(st.items).filter(id => (C().words[id] || st.custom.some(c => c.id === id)) && st.items[id].learnedOn);
    const mastered = learned.filter(id => st.items[id].box >= 5).length;
    let h = '<header><h1>Progress</h1></header>';
    h += '<div class="stats3"><div><b>' + streak(st) + '</b><span>day streak</span></div><div><b>' + learned.length + '</b><span>words learned</span></div><div><b>' + mastered + '</b><span>mastered</span></div></div>';

    // accuracy last 7 days
    h += '<h3>Accuracy – last 7 days</h3><div class="bars">';
    for (let i = 6; i >= 0; i--) {
      const d = DL.util.addDays(t, -i), x = st.days[d];
      const p = x && x.a ? DL.util.pct(x.c, x.a) : 0;
      const [yy, mm, dd] = d.split('-').map(Number);
      const lbl = new Date(yy, mm - 1, dd).toLocaleDateString('en-GB', { weekday: 'short' });
      h += '<div class="bar-col"><div class="bar-v"><span style="height:' + p + '%"></span></div><small>' + (x && x.a ? p + '%' : '–') + '</small><small class="muted">' + lbl + '</small></div>';
    }
    h += '</div>';

    // mastery per unit (only units already started)
    h += '<h3>Mastery per unit</h3>';
    let any = false;
    C().levels.forEach(lv => lv.units.forEach(u => {
      const ids = []; u.lessons.forEach(l => l.words.forEach(w => ids.push(w.id)));
      const started = ids.filter(id => st.items[id] && st.items[id].box > 0);
      if (!started.length) return;
      any = true;
      const score = ids.reduce((s, id) => s + Math.min(5, (st.items[id] || {}).box || 0), 0);
      const p = Math.round(100 * score / (ids.length * 5));
      h += '<div class="hbar"><span class="small">' + esc(lv.level + ' · ' + u.title) + '</span><div><span style="width:' + p + '%"></span></div><small>' + p + '%</small></div>';
    }));
    if (!any) h += '<p class="muted">No units started yet.</p>';

    // weakest items
    const weak = Object.keys(st.items).filter(id => st.items[id].wrong > 0 && (C().words[id] || C().drills[id] || st.custom.some(c => c.id === id)))
      .sort((a, b) => (st.items[b].wrong / st.items[b].seen) - (st.items[a].wrong / st.items[a].seen) || st.items[b].wrong - st.items[a].wrong).slice(0, 10);
    h += '<h3>My 10 weakest items</h3>';
    if (!weak.length) h += '<p class="muted">No mistakes yet.</p>';
    else h += '<ul class="list">' + weak.map(id => {
      const it = st.items[id], w = C().word(st, id), d = C().drills[id];
      const txt = w ? esc(w.en) + ' = <b>' + esc(C().label(w)) + '</b>' : esc(d.kind === 'gap' ? d.q.replace('___', '[' + d.answers[0] + ']') : d.kind === 'spot' ? d.answer : d.kind === 'order' ? d.answer : d.q + ' → ' + d.answer);
      return '<li' + (w ? ' class="tap" data-word="' + id + '"' : '') + '><span>' + txt + '</span><span class="muted small">' + it.wrong + '× wrong</span></li>';
    }).join('') + '</ul>';

    h += settingsHtml(st);
    v.innerHTML = h;
    DL.ui.bindCommon(v);
    bindSettings(v);
  }

  function settingsHtml(st) {
    const s = st.settings;
    const num = (n, lbl, min, max) => '<label>' + lbl + '<input type="number" inputmode="numeric" name="' + n + '" min="' + min + '" max="' + max + '" value="' + s[n] + '"></label>';
    let lessons = '<option value="">Beginning (A1, lesson 1)</option>';
    C().lessons.forEach(l => { lessons += '<option value="' + l.id + '"' + (s.startLesson === l.id ? ' selected' : '') + '>' + esc(l.level + ' · ' + l.title) + '</option>'; });
    return '<h2 class="settings-h">Settings</h2><form id="sf" class="form">' +
      num('newPerDay', 'New words per day', 3, 20) + num('sessionMinutes', 'Session length (minutes)', 5, 30) +
      num('unlockAccuracy', 'Accuracy needed to unlock (%)', 50, 100) + num('unlockSessions', 'Sessions needed at that accuracy', 1, 5) +
      num('checkpointSize', 'Checkpoint size (items)', 4, 12) + num('struggleAccuracy', 'Slow down below (%)', 30, 90) +
      '<label>Start from lesson (placement)<select name="startLesson">' + lessons + '</select></label>' +
      '<label class="check"><input type="checkbox" name="speech"' + (s.speech ? ' checked' : '') + '> Pronunciation (text-to-speech)</label>' +
      '<p class="err" id="serr" aria-live="polite"></p><button class="btn primary block">Save settings</button></form>' +
      '<h3>Backup</h3><p class="muted small">Your progress is stored only on this iPhone. Export a backup regularly (e.g. to Files or OneDrive).</p>' +
      '<div class="row-actions"><button type="button" class="btn ghost" id="exp">Export backup</button><label class="btn ghost file">Import backup<input type="file" id="imp" accept="application/json,.json" hidden></label></div>' +
      '<button type="button" class="btn ghost block danger" id="reset">Reset all progress</button>' +
      '<p class="muted small center">Content: ' + C().lessons.length + ' lessons · ' + Object.keys(C().words).length + ' words · ' + C().cards.length + ' rule cards</p>';
  }

  function bindSettings(v) {
    const st = DL.state;
    v.querySelector('#sf').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, s = st.settings, err = v.querySelector('#serr');
      const ranges = { newPerDay: [3, 20], sessionMinutes: [5, 30], unlockAccuracy: [50, 100], unlockSessions: [1, 5], checkpointSize: [4, 12], struggleAccuracy: [30, 90] };
      for (const k of Object.keys(ranges)) {
        const n = parseInt(f[k].value, 10);
        if (isNaN(n)) { err.textContent = 'Please enter a number for every setting.'; return; }
        s[k] = Math.min(ranges[k][1], Math.max(ranges[k][0], n));
      }
      if (s.struggleAccuracy >= s.unlockAccuracy) s.struggleAccuracy = s.unlockAccuracy - 10;
      s.startLesson = f.startLesson.value || null;
      s.speech = f.speech.checked;
      DL.ui.save();
      progress(v);
      v.querySelector('#serr').textContent = 'Saved.';
    });
    v.querySelector('#exp').addEventListener('click', () => DL.storage.exportBackup(st));
    v.querySelector('#imp').addEventListener('change', e => {
      const file = e.target.files[0]; if (!file) return;
      DL.storage.importBackup(file).then(s => {
        if (!confirm('Replace your current progress with this backup?')) return;
        DL.storage.save(s); DL.state = DL.storage.load(); DL.ui.render(); alert('Backup imported.');
      }).catch(er => alert('Import failed: ' + er.message));
    });
    v.querySelector('#reset').addEventListener('click', () => {
      if (!confirm('Delete ALL progress? Export a backup first if you want to keep it.')) return;
      DL.storage.reset(); DL.state = DL.storage.load(); DL.ui.go('today');
    });
  }

  return { today, path, library, progress, wordDetail, streak };
})();
