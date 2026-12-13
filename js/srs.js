// srs.js – spaced repetition (Leitner, 5 boxes) + mastery + lesson unlocking
window.DL = window.DL || {};

DL.srs = (function () {
  // days until next review for box 1..5
  const INTERVALS = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };

  function getItem(state, id) {
    if (!state.items[id]) state.items[id] = { box: 0, due: null, seen: 0, correct: 0, wrong: 0, fix: 0, mistake: false, learnedOn: null };
    return state.items[id];
  }

  // record one answer. ok = true/false. today = 'yyyy-mm-dd'
  function answer(state, id, ok, today) {
    const it = getItem(state, id);
    it.seen++;
    if (!it.learnedOn) it.learnedOn = today;
    if (ok) {
      it.correct++;
      it.box = Math.min(5, Math.max(1, it.box + 1));
      if (it.mistake) {
        it.fix++;
        if (it.fix >= 3) { it.mistake = false; it.fix = 0; } // fixed after 3 correct answers in a row
      }
    } else {
      it.wrong++;
      it.box = 1;
      it.mistake = true;
      it.fix = 0;
    }
    // items in the Mistakes list come back at the latest tomorrow
    const days = it.mistake ? 1 : INTERVALS[it.box];
    it.due = DL.util.addDays(today, days);
    it.last = today;
    // daily statistics
    const d = state.days[today] || (state.days[today] = { a: 0, c: 0, newWords: 0 });
    d.a++; if (ok) d.c++;
    return it;
  }

  // New / Learning / Familiar / Mastered
  function mastery(item) {
    if (!item || item.box === 0) return 'New';
    if (item.box <= 2) return 'Learning';
    if (item.box <= 4) return 'Familiar';
    return 'Mastered';
  }

  function isDue(item, today) { return item && item.box > 0 && item.due && item.due <= today; }

  // accuracy over the last n days (or the whole history if few answers)
  function recentAccuracy(state, today, nDays) {
    let a = 0, c = 0;
    for (let i = 0; i < nDays; i++) {
      const d = state.days[DL.util.addDays(today, -i)];
      if (d) { a += d.a; c += d.c; }
    }
    return a ? Math.round(100 * c / a) : null;
  }

  // lesson progress
  function lessonState(state, lessonId) {
    if (!state.lessons[lessonId]) state.lessons[lessonId] = { sessions: [], checkpoint: false, done: false, started: null };
    return state.lessons[lessonId];
  }

  // store the accuracy of one session for a lesson
  function recordLessonSession(state, lessonId, acc) {
    const ls = lessonState(state, lessonId);
    ls.sessions.push(acc);
    if (ls.sessions.length > 10) ls.sessions.shift();
  }

  // is the lesson ready for the checkpoint? (accuracy >= threshold over the last N sessions)
  function readyForCheckpoint(state, lessonId) {
    const s = state.settings, ls = lessonState(state, lessonId);
    const n = s.unlockSessions;
    if (ls.sessions.length < n) return false;
    return ls.sessions.slice(-n).every(a => a >= s.unlockAccuracy);
  }

  function passCheckpoint(state, lessonId, acc) {
    const ls = lessonState(state, lessonId);
    if (acc >= state.settings.unlockAccuracy) { ls.checkpoint = true; ls.done = true; return true; }
    return false;
  }

  // struggling = last session or last 3 days below the threshold
  function struggling(state, lessonId, today) {
    const s = state.settings;
    const ls = lessonState(state, lessonId);
    const last = ls.sessions[ls.sessions.length - 1];
    const recent = recentAccuracy(state, today, 3);
    return (last != null && last < s.struggleAccuracy) || (recent != null && recent < s.struggleAccuracy);
  }

  return { INTERVALS, getItem, answer, mastery, isDue, recentAccuracy, lessonState, recordLessonSession, readyForCheckpoint, passCheckpoint, struggling };
})();
