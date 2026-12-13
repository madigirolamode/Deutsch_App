// storage.js – saves all progress on the device (localStorage) + backup export/import
window.DL = window.DL || {};

DL.storage = (function () {
  const KEY = 'deutsch_lernen_state_v1';

  function defaults() {
    return {
      version: 1,
      settings: {
        newPerDay: 10,        // new words per day
        sessionMinutes: 12,   // target session length
        unlockAccuracy: 85,   // % needed to unlock the next lesson
        unlockSessions: 2,    // ... over this many sessions
        checkpointSize: 6,    // items in a lesson checkpoint
        struggleAccuracy: 60, // below this % the app slows down
        speech: true,         // pronunciation button
        startLesson: null     // placement: first lesson to study
      },
      items: {},      // progress per word/drill id
      lessons: {},    // progress per lesson id
      days: {},       // answers per day: { '2026-12-13': {a: 20, c: 17, newWords: 8} }
      custom: [],     // my own words
      edits: {},      // my edits to built-in words
      unitTests: {}   // best result per unit test
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const s = JSON.parse(raw);
      const d = defaults();
      s.settings = Object.assign(d.settings, s.settings || {});
      for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
      return s;
    } catch (e) {
      console.error('Could not read saved data', e);
      return defaults();
    }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function download(filename, text, type) {
    const blob = new Blob([text], { type: type || 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function exportBackup(state) {
    download('deutsch-backup-' + DL.util.today() + '.json', JSON.stringify(state, null, 1));
  }

  // returns a Promise with the imported state (validated)
  function importBackup(file) {
    return file.text().then(t => {
      const s = JSON.parse(t);
      if (!s || typeof s !== 'object' || !s.items || !s.settings) throw new Error('This is not a valid backup file.');
      return s;
    });
  }

  function reset() { localStorage.removeItem(KEY); }

  return { load, save, defaults, exportBackup, importBackup, download, reset, KEY };
})();

// small shared helpers
DL.util = {
  // local date as yyyy-mm-dd
  today(d) {
    d = d || new Date();
    const z = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  },
  addDays(dateStr, n) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return DL.util.today(new Date(y, m - 1, d + n));
  },
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  pct(c, a) { return a ? Math.round((c / a) * 100) : 0; }
};
