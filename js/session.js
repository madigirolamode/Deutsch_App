// session.js – runs a session: shows each exercise, checks the answer, gives feedback
window.DL = window.DL || {};

DL.session = (function () {
  const esc = s => DL.util.esc(s);
  let S = null; // current session

  function start(session) {
    if (!session.tasks.length) {
      DL.ui.openSheet('<h2>Nothing to practise</h2><p>There are no items for this session right now.</p>');
      return;
    }
    S = Object.assign(session, { pos: 0, results: [], requeued: {}, introduced: [] });
    const o = document.getElementById('overlay');
    o.hidden = false;
    document.body.classList.add('noscroll');
    show();
  }

  function close() {
    const o = document.getElementById('overlay');
    o.hidden = true; o.innerHTML = '';
    document.body.classList.remove('noscroll');
    S = null;
    DL.ui.render();
  }

  function frame(inner) {
    const total = S.tasks.length;
    const pct = Math.round(100 * S.pos / total);
    const o = document.getElementById('overlay');
    delete o.dataset.done; // reset for the new exercise
    o.innerHTML = '<div class="session"><div class="session-top"><button type="button" class="icon-btn" id="quit" aria-label="End session">✕</button>' +
      '<div class="bar"><span style="width:' + pct + '%"></span></div><span class="muted small">' + (S.pos + 1) + '/' + total + '</span></div>' +
      '<div class="session-body">' + inner + '</div></div>';
    o.querySelector('#quit').addEventListener('click', () => {
      if (S.results.length === 0 || confirm('End the session? Your answers so far are saved.')) finish();
    });
    DL.ui.bindCommon(o);
    return o;
  }

  function show() {
    if (S.pos >= S.tasks.length) return finish();
    const t = S.tasks[S.pos];
    if (t.kind === 'intro') return showIntro(t);
    if (t.kind === 'rule') return showRule(t);
    if (t.kind === 'mc' || t.kind === 'article') return showChoice(t);
    if (t.kind === 'order') return showOrder(t);
    return showType(t);
  }

  // ---- new word: study card ----
  function showIntro(t) {
    const w = t.word;
    const o = frame('<div class="kicker">New word</div>' + DL.ui.wordHtml(w) +
      '<button type="button" class="btn primary" id="next">Got it</button>');
    DL.ui.speak(w.de);
    const it = DL.srs.getItem(DL.state, w.id);
    if (!it.learnedOn) {
      it.learnedOn = DL.util.today();
      const d = DL.state.days[it.learnedOn] || (DL.state.days[it.learnedOn] = { a: 0, c: 0, newWords: 0 });
      d.newWords++;
      S.introduced.push(w.id);
      DL.ui.save();
    }
    o.querySelector('#next').addEventListener('click', next);
    o.querySelector('#next').focus();
  }

  function showRule(t) {
    const c = DL.content.cardById[t.card];
    const o = frame((t.again ? '<p class="note">Let\'s look at the rule again before practising.</p>' : '<div class="kicker">Grammar focus</div>') +
      DL.ui.cardHtml(c, true) + '<button type="button" class="btn primary" id="next">Practise</button>');
    o.querySelector('#next').addEventListener('click', next);
  }

  function header(t) {
    let q = '<div class="prompt"><div class="sub">' + esc(t.sub) + '</div>';
    if (t.kind === 'listen') q += '<button type="button" class="btn big-listen" data-speak="' + esc(t.speak) + '">🔊 Play</button>';
    else q += '<div class="q' + (String(t.q).length > 40 ? ' long' : '') + '">' + esc(t.q) + '</div>';
    return q + '</div>';
  }

  // ---- multiple choice / article buttons ----
  function showChoice(t) {
    const o = frame(header(t) + '<div class="options' + (t.kind === 'article' ? ' row' : '') + '">' +
      t.options.map((x, i) => '<button type="button" class="opt" data-i="' + i + '">' + esc(x) + '</button>').join('') + '</div><div id="fb"></div>');
    if (t.kind === 'mc' && t.speak) DL.ui.speak(t.speak);
    o.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      if (o.dataset.done) return; o.dataset.done = 1;
      const given = t.options[+b.dataset.i];
      const ok = given === t.answer;
      o.querySelectorAll('.opt').forEach(x => {
        if (t.options[+x.dataset.i] === t.answer) x.classList.add('right');
        else if (x === b) x.classList.add('wrong');
        x.disabled = true;
      });
      grade(t, given, { ok, status: ok ? 'correct' : 'wrong', best: t.answer, reason: '' }, o);
    }));
  }

  // ---- typed answer (translation, gap, plural, verb form, listening, spot the mistake) ----
  function showType(t) {
    const o = frame(header(t) +
      '<form id="f" autocomplete="off"><input id="ans" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" lang="' + (t.lang === 'en' ? 'en' : 'de') + '" placeholder="Your answer" value="' + esc(t.prefill || '') + '">' +
      '<div class="umlauts">' + ['ä', 'ö', 'ü', 'ß'].map(c => '<button type="button" class="key" data-k="' + c + '">' + c + '</button>').join('') + '</div>' +
      '<button class="btn primary" id="check">Check</button></form><div id="fb"></div>');
    const inp = o.querySelector('#ans');
    o.querySelectorAll('.key').forEach(k => k.addEventListener('click', () => {
      const p = inp.selectionStart ?? inp.value.length;
      inp.value = inp.value.slice(0, p) + k.dataset.k + inp.value.slice(inp.selectionEnd ?? p);
      inp.focus(); inp.setSelectionRange(p + 1, p + 1);
    }));
    if (t.kind === 'listen') DL.ui.speak(t.speak);
    setTimeout(() => inp.focus(), 50);
    o.querySelector('#f').addEventListener('submit', e => {
      e.preventDefault();
      if (o.dataset.done) { next(); return; }
      if (!inp.value.trim()) { inp.focus(); return; }
      o.dataset.done = 1;
      inp.readOnly = true;
      o.querySelector('#check').remove();
      o.querySelector('.umlauts').remove();
      const res = DL.checker.check(inp.value, t.answer, { noun: t.noun, en: t.lang === 'en', strict: !!t.isGap });
      grade(t, inp.value, res, o);
    });
  }

  // ---- tap words into the right order ----
  function showOrder(t) {
    const o = frame(header(t) + '<div class="built" id="built" aria-live="polite"></div><div class="tokens" id="tokens">' +
      t.tokens.map((x, i) => '<button type="button" class="chip" data-i="' + i + '">' + esc(x) + '</button>').join('') +
      '</div><button type="button" class="btn primary" id="check">Check</button><div id="fb"></div>');
    const built = o.querySelector('#built'), tokens = o.querySelector('#tokens');
    tokens.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b || o.dataset.done) return;
      built.appendChild(b);
    });
    built.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b || o.dataset.done) return;
      tokens.appendChild(b);
    });
    o.querySelector('#check').addEventListener('click', () => {
      if (o.dataset.done) return;
      const given = Array.from(built.children).map(b => b.textContent).join(' ');
      if (!given) return;
      o.dataset.done = 1;
      o.querySelector('#check').remove();
      const res = DL.checker.check(given, t.answer, {});
      // no typo tolerance for word order
      if (res.status === 'almost') { res.status = 'wrong'; res.ok = false; }
      grade(t, given, res, o);
    });
  }

  // ---- feedback after every answer ----
  function grade(t, given, res, o) {
    const firstTry = !t.retry;
    if (firstTry && t.graded !== false) {
      DL.srs.answer(DL.state, t.id, res.ok, DL.util.today());
      DL.ui.save();
      S.results.push({ task: t, given, res });
    }
    // wrong answers come back later in this session (once)
    if (!res.ok && !S.requeued[t.id]) {
      S.requeued[t.id] = 1;
      const copy = Object.assign({}, t, { retry: true });
      if (copy.tokens) copy.tokens = DL.util.shuffle(copy.tokens);
      S.tasks.splice(Math.min(S.tasks.length, S.pos + 4), 0, copy);
    }
    const best = res.best || (Array.isArray(t.answer) ? t.answer[0] : t.answer);
    let h = '';
    if (res.status === 'correct') h += '<div class="fb ok"><b>Correct</b>';
    else if (res.status === 'almost') h += '<div class="fb almost"><b>Almost – counted as correct</b>';
    else h += '<div class="fb no"><b>Not quite</b>';

    if (!res.ok || res.status === 'almost') {
      const plain = t.kind === 'mc' || t.kind === 'article';
      const d = plain ? { given: esc(given), correct: '<b>' + esc(best) + '</b>', orderOnly: false } : DL.checker.diffHtml(given, best);
      h += '<div class="cmp"><div><span class="lbl">Your answer</span><span class="val">' + d.given + '</span></div>' +
        '<div><span class="lbl">Correct</span><span class="val">' + d.correct + '</span></div></div>';
      let why = res.reason || '';
      if (!res.ok) {
        if (d.orderOnly) why = 'Right words, wrong order. ' + (t.explain || '');
        else if (!why) why = t.explain || explainWord(t);
        else if (t.explain && t.explain !== why) why += ' ' + t.explain;
      }
      if (why) h += '<p class="why-line">' + esc(why) + '</p>';
    } else if (t.explain && (t.drill || t.kind === 'article')) {
      h += '<p class="why-line muted">' + esc(t.explain) + '</p>';
    }
    if (t.kind === 'type' && t.word && t.word.exDe && !res.ok) h += '<p class="muted small">' + esc(t.word.exDe) + ' – ' + esc(t.word.exEn) + '</p>';
    h += '<div class="fb-actions">' + (t.why ? '<button type="button" class="btn ghost" data-card="' + t.why + '">Why?</button>' : '') +
      (t.speak ? DL.ui.speakBtn(Array.isArray(best) ? best[0] : (t.word && t.speak === t.word.de ? t.word.de : best)) : '') +
      '<button type="button" class="btn primary" id="cont">Continue</button></div></div>';
    const fb = o.querySelector('#fb');
    fb.innerHTML = h;
    if (t.word && t.word.type === 'noun') fb.firstChild.classList.add(DL.ui.gcls(t.word));
    DL.ui.bindCommon(fb);
    const c = fb.querySelector('#cont');
    c.addEventListener('click', next);
    c.focus({ preventScroll: true });
    fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function explainWord(t) {
    const w = t.word;
    if (!w) return '';
    const dot = x => /[.!?]$/.test(x) ? x : x + '.';
    if (t.lang === 'en') return dot(w.de + ' = ' + w.en);
    return dot(w.en + ' = ' + DL.content.label(w));
  }

  function next() { S.pos++; show(); }

  // ---- end of session: summary + progression ----
  function finish() {
    const st = DL.state;
    const graded = S.results;
    const correct = graded.filter(r => r.res.ok).length;
    const acc = DL.util.pct(correct, graded.length);
    let msg = '';

    if (S.lessonId && (S.type === 'daily' || S.type === 'practice')) {
      const lesson = DL.content.lessonById[S.lessonId];
      const lr = graded.filter(r => (r.task.word && r.task.word.lessonId === S.lessonId) || (r.task.drill && r.task.drill.lessonId === S.lessonId));
      if (lr.length >= 3 && S.type === 'daily') {
        const la = DL.util.pct(lr.filter(r => r.res.ok).length, lr.length);
        DL.srs.recordLessonSession(st, S.lessonId, la);
        const ls = DL.srs.lessonState(st, S.lessonId);
        if (DL.srs.readyForCheckpoint(st, S.lessonId) && !ls.done) msg = 'Great work on "' + lesson.title + '" (' + la + '%). The lesson checkpoint is now available on the Today tab.';
        else if (la < st.settings.struggleAccuracy) msg = 'This lesson needs more practice (' + la + '%). Next session will be slower, with more review and the rule shown again.';
        else msg = 'Lesson accuracy: ' + la + '%. Goal: ' + st.settings.unlockAccuracy + '% in ' + st.settings.unlockSessions + ' sessions in a row, then the checkpoint.';
      }
    }
    if (S.type === 'checkpoint') {
      const passed = DL.srs.passCheckpoint(st, S.lessonId, acc);
      const nxt = DL.content.currentLesson(st);
      msg = passed ? 'Checkpoint passed (' + acc + '%). Next lesson unlocked: "' + nxt.title + '".' : 'Checkpoint: ' + acc + '%. You need ' + st.settings.unlockAccuracy + '%. Review your mistakes and try again.';
    }
    if (S.type === 'unittest') {
      const prev = st.unitTests[S.unitId] || 0;
      st.unitTests[S.unitId] = Math.max(prev, acc);
      msg = 'Unit test: ' + acc + '%. ' + (acc >= st.settings.unlockAccuracy ? 'Excellent – this unit is solid.' : 'The missed items were added to your Mistakes list.');
    }
    DL.ui.save();

    const mistakes = graded.filter(r => !r.res.ok);
    const newWords = S.introduced.map(id => DL.content.word(st, id)).filter(Boolean);
    let h = '<div class="summary"><div class="kicker">Session complete</div><div class="big">' + acc + '%</div><p class="muted">' + correct + ' of ' + graded.length + ' correct</p>';
    if (msg) h += '<p class="note">' + esc(msg) + '</p>';
    if (newWords.length) h += '<h3>New words today</h3><ul class="list">' + newWords.map(w => '<li class="' + DL.ui.gcls(w) + '">' + esc(w.en) + ' = <b>' + esc(DL.content.label(w)) + '</b></li>').join('') + '</ul>';
    if (mistakes.length) {
      h += '<h3>Your mistakes</h3><ul class="list">' + mistakes.map(r => {
        const best = r.res.best || r.task.answer;
        return '<li><span class="muted">' + esc(r.task.q || r.task.sub) + '</span><br><s>' + esc(r.given) + '</s> → <b>' + esc(Array.isArray(best) ? best[0] : best) + '</b></li>';
      }).join('') + '</ul>';
    }
    h += '<button type="button" class="btn primary" id="done">Done</button></div>';
    const o = document.getElementById('overlay');
    o.innerHTML = '<div class="session"><div class="session-body">' + h + '</div></div>';
    o.querySelector('#done').addEventListener('click', close);
  }

  return { start, close, get current() { return S; } };
})();
