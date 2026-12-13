// tests.js – simple self-tests (open tests.html)
(async function () {
  const out = document.getElementById('out');
  let pass = 0, fail = 0;
  function t(name, cond) {
    const li = document.createElement('li');
    li.className = cond ? 'pass' : 'fail';
    li.textContent = (cond ? '✓ ' : '✗ ') + name;
    out.appendChild(li);
    cond ? pass++ : fail++;
  }
  const ck = DL.checker.check;
  const noun = { article: 'der', noun: 'Tisch' };

  // ---- answer checking ----
  t('exact noun with article is correct', ck('der Tisch', 'der Tisch', { noun }).status === 'correct');
  t('capitals are ignored', ck('DER TISCH', 'der Tisch', { noun }).ok);
  t('wrong article is an error', !ck('die Tisch', 'der Tisch', { noun }).ok);
  t('wrong article is explained', /Wrong article/.test(ck('das Tisch', 'der Tisch', { noun }).reason));
  t('missing article is an error', !ck('Tisch', 'der Tisch', { noun }).ok);
  t('small typo counts as almost', ck('der Tich', 'der Tisch', { noun: { article: 'der', noun: 'Tisch' } }).status === 'almost' || ck('die Kartofel', 'die Kartoffel', { noun: { article: 'die', noun: 'Kartoffel' } }).status === 'almost');
  t('ue accepted for ü', ck('muessen', 'müssen').ok);
  t('ae/oe accepted for ä/ö', ck('Aepfel', 'Äpfel').ok && ck('hoeren', 'hören').ok);
  t('ss accepted for ß', ck('Strasse', 'Straße').ok);
  t('umlaut replacement shows exact spelling', ck('muessen', 'müssen').status === 'almost');
  t('alternatives with ; accepted', ck('Schicke', 'Schick;Schicke').ok);
  t('alternatives with / accepted', ck('diese', 'dieser / diese / dieses').ok);
  t('grammar ending is not a typo (arbeitest/arbeitet)', !ck('arbeitest', 'arbeitet').ok);
  t('gap drills are strict (fahrt ≠ fährt)', !ck('fahrt', 'fährt', { strict: true }).ok);
  t('typo inside a long word is tolerated', ck('Kartofel', 'Kartoffel').status === 'almost');
  t('short answers have no typo tolerance (den/dem)', !ck('den', 'dem').ok);
  t('der/die/das are strict', !ck('die', 'der').ok);
  t('sentence: punctuation ignored', ck('ich bin neu im team', 'Ich bin neu im Team.').status === 'correct');
  t('sentence with wrong word is wrong', !ck('Ich fahre mit der Zug', 'Ich fahre mit dem Zug').ok);
  t('English: "to" ignored', ck('work', 'to work', { en: true }).ok);
  t('English: alternatives', ck('subway', 'underground / subway / metro', { en: true }).ok);
  t('empty answer is wrong', !ck('', 'der Tisch').ok);
  const d = DL.checker.diffHtml('Gestern ich war krank', 'Gestern war ich krank');
  t('word-order mistakes are detected', d.orderOnly === true);
  t('diff marks the wrong letters', /mark class="bad"/.test(DL.checker.diffHtml('arbeitest', 'arbeitet').given));

  // ---- spaced repetition ----
  const st = DL.storage.defaults();
  const day = '2026-01-10';
  let it = DL.srs.answer(st, 'x', true, day);
  t('first correct answer -> box 1, due in 1 day', it.box === 1 && it.due === '2026-01-11');
  DL.srs.answer(st, 'x', true, day); DL.srs.answer(st, 'x', true, day);
  t('three correct -> box 3, due in 4 days', st.items.x.box === 3 && st.items.x.due === '2026-01-14');
  DL.srs.answer(st, 'x', true, day); DL.srs.answer(st, 'x', true, day); DL.srs.answer(st, 'x', true, day);
  t('box never above 5 (16 days)', st.items.x.box === 5 && st.items.x.due === '2026-01-26');
  t('mastery = Mastered at box 5', DL.srs.mastery(st.items.x) === 'Mastered');
  DL.srs.answer(st, 'x', false, day);
  t('wrong answer -> back to box 1 + Mistakes list', st.items.x.box === 1 && st.items.x.mistake);
  DL.srs.answer(st, 'x', true, day); DL.srs.answer(st, 'x', true, day);
  t('still a mistake after 2 correct', st.items.x.mistake === true);
  t('mistakes come back after max 1 day', st.items.x.due === '2026-01-11');
  DL.srs.answer(st, 'x', true, day);
  t('mistake fixed after 3 correct in a row', st.items.x.mistake === false);
  t('daily statistics recorded', st.days[day].a === 10 && st.days[day].c === 9);

  // ---- unlock logic ----
  const s2 = DL.storage.defaults();
  DL.srs.recordLessonSession(s2, 'L1', 90);
  t('1 session is not enough', !DL.srs.readyForCheckpoint(s2, 'L1'));
  DL.srs.recordLessonSession(s2, 'L1', 80);
  t('2nd session below 85% -> not ready', !DL.srs.readyForCheckpoint(s2, 'L1'));
  DL.srs.recordLessonSession(s2, 'L1', 88);
  t('only 1 of last 2 >= 85% -> not ready', !DL.srs.readyForCheckpoint(s2, 'L1'));
  DL.srs.recordLessonSession(s2, 'L1', 92);
  t('last 2 sessions >= 85% -> checkpoint ready', DL.srs.readyForCheckpoint(s2, 'L1'));
  t('failing checkpoint does not unlock', !DL.srs.passCheckpoint(s2, 'L1', 70) && !s2.lessons.L1.done);
  t('passing checkpoint completes the lesson', DL.srs.passCheckpoint(s2, 'L1', 85) && s2.lessons.L1.done);
  s2.settings.unlockAccuracy = 95;
  t('threshold is adjustable', !DL.srs.readyForCheckpoint(s2, 'L1'));
  DL.srs.recordLessonSession(s2, 'L2', 40);
  t('struggling detected below 60%', DL.srs.struggling(s2, 'L2', day));

  // ---- content + sessions ----
  try {
    await DL.content.load();
    const C = DL.content;
    t('content loaded (' + C.lessons.length + ' lessons, ' + Object.keys(C.words).length + ' words)', C.lessons.length >= 40);
    t('every lesson has a grammar card', C.lessons.every(l => C.cardById[l.grammar]));
    t('every noun has an article', Object.values(C.words).filter(w => w.type === 'noun').every(w => ['der', 'die', 'das'].includes(w.article)));
    const s3 = DL.storage.defaults();
    t('current lesson is A1 lesson 1 at the start', C.currentLesson(s3).id === C.lessons[0].id);
    const sess = DL.exercises.buildDaily(s3);
    t('daily session has new words, a rule and drills', sess.info.newWords === 10 && sess.tasks.some(x => x.kind === 'rule') && sess.info.drills >= 4);
    s3.lessons[C.lessons[0].id] = { sessions: [90, 90], checkpoint: true, done: true };
    t('after completing lesson 1, lesson 2 is current', C.currentLesson(s3).id === C.lessons[1].id);
    t('lesson 3 still locked', !C.isUnlocked(s3, C.lessons[2]));
    const r = DL.search(s3, 'mussen');
    t('search ignores umlauts ("mussen" finds müssen)', r.words.some(w => w.de === 'müssen'));
    t('search finds rules ("dativ")', DL.search(s3, 'dativ').rules.length > 0);
    t('search works in English ("table")', DL.search(s3, 'table').words.some(w => w.de === 'der Tisch'));
    let allOk = true;
    C.lessons.forEach(l => l.drills.forEach(dr => { const task = DL.exercises.fromDrill(dr); if (!task || !task.answer) allOk = false; }));
    t('all drills can be turned into exercises', allOk);
  } catch (e) {
    t('content test failed: ' + e.message, false);
  }

  document.getElementById('sum').innerHTML = '<b class="' + (fail ? 'fail' : 'pass') + '">' + pass + ' passed, ' + fail + ' failed</b>';
})();
