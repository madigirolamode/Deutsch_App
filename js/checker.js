// checker.js – checks typed answers and explains mistakes
window.DL = window.DL || {};

DL.checker = (function () {
  const ARTICLES = ['der', 'die', 'das'];

  // lower case, unify umlauts (ä = ae), remove punctuation and double spaces
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/\(.*?\)/g, ' ')
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[.,!?;:"'„“”‚‘’–\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // folding used for search: "mussen", "muessen" and "müssen" all match
  function fold(s) {
    return norm(s).replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
  }

  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function tolerance(len) {
    if (len >= 12) return 2;
    if (len >= 5) return 1;
    return 0;
  }

  // split an expected answer into accepted variants
  // "dieser / diese / dieses" -> 3 variants; "Schick;Schicke" -> 2 variants
  function variants(expected) {
    const list = Array.isArray(expected) ? expected : [expected];
    const out = [];
    list.forEach(e => String(e).split(/\s\/\s|;/).forEach(v => { if (v.trim()) out.push(v.trim()); }));
    return out;
  }

  /**
   * check(given, expected, opts)
   * opts.noun: {article, noun} -> article errors are reported
   * opts.strictArticle: true -> wrong/missing article = wrong
   * returns {status: 'correct'|'almost'|'wrong', ok: bool, best, reason}
   */
  function check(given, expected, opts) {
    opts = opts || {};
    let g = norm(given);
    let vars = variants(expected);
    if (opts.en) {
      // English answers: ignore "to", "the", "a" at the start
      const strip = x => norm(x).replace(/^(to|the|a|an) /, '');
      g = strip(given);
      vars = vars.map(v => v.replace(/^(to|the|a|an) /i, ''));
      const hit = vars.find(v => { const n = strip(v); return n === g || (n.length >= 5 && lev(n, g) <= 1); });
      if (hit) return { status: 'correct', ok: true, best: hit };
    }
    if (!g) return { status: 'wrong', ok: false, best: vars[0], reason: 'No answer given.' };

    // noun with article
    if (opts.noun) {
      const parts = g.split(' ');
      const art = ARTICLES.includes(parts[0]) ? parts[0] : null;
      const rest = art ? parts.slice(1).join(' ') : g;
      const target = norm(opts.noun.noun);
      const d = lev(rest, target);
      const nounOk = d === 0 || typoOnly(rest, target);
      if (nounOk && art === opts.noun.article) {
        return d === 0 ? { status: 'correct', ok: true, best: vars[0] }
          : { status: 'almost', ok: true, best: vars[0], reason: 'Small spelling mistake – check the exact spelling.' };
      }
      if (nounOk && !art) return { status: 'wrong', ok: false, best: vars[0], reason: 'Article missing. "' + opts.noun.noun + '" is ' + genderName(opts.noun.article) + ' → ' + vars[0] + '.' };
      if (nounOk && art) return { status: 'wrong', ok: false, best: vars[0], reason: 'Wrong article. "' + opts.noun.noun + '" is ' + genderName(opts.noun.article) + ' → ' + vars[0] + '.' };
      // fall through to general comparison
    }

    let bestD = Infinity, best = vars[0];
    for (const v of vars) {
      const d = lev(g, norm(v));
      if (d < bestD) { bestD = d; best = v; }
    }
    if (bestD === 0) {
      // exact apart from case/umlaut spelling: if the user typed ae for ä, show the real spelling
      const soft = x => String(x).toLowerCase().replace(/[.,!?;:"'„“”–]/g, ' ').replace(/\s+/g, ' ').trim();
      const exact = soft(given) === soft(best);
      return { status: exact ? 'correct' : 'almost', ok: true, best, reason: exact ? '' : 'Correct. Exact spelling: ' + best };
    }
    // article-only drill (gap answer is der/die/das): no typo tolerance
    if (ARTICLES.includes(norm(best)) || norm(best).length <= 4) {
      return { status: 'wrong', ok: false, best, reason: '' };
    }
    if (!opts.strict && typoOnly(g, norm(best))) {
      return { status: 'almost', ok: true, best, reason: 'Almost – small spelling mistake. Exact spelling: ' + best };
    }
    return { status: 'wrong', ok: false, best, reason: '' };
  }

  // a "typo" is a 1-letter slip inside a long word – never in short words or in endings
  // (endings carry grammar: neue/neuen, arbeitest/arbeitet, der/dem)
  function typoOnly(g, v) {
    const gw = g.split(' '), vw = v.split(' ');
    if (gw.length !== vw.length) return false;
    let slips = 0;
    for (let i = 0; i < gw.length; i++) {
      if (gw[i] === vw[i]) continue;
      const a = gw[i], b = vw[i];
      if (b.length < 6 || lev(a, b) > 1 || a.slice(-2) !== b.slice(-2) || a[0] !== b[0]) return false;
      slips++;
    }
    return slips > 0 && slips <= tolerance(v.length);
  }

  function genderName(a) {
    return a === 'der' ? 'masculine (der)' : a === 'die' ? 'feminine (die)' : a === 'das' ? 'neuter (das)' : 'plural';
  }

  // HTML diff: marks wrong parts of the user's answer and the missing/correct parts of the solution
  function diffHtml(given, correct) {
    const esc = DL.util.esc;
    const gw = String(given || '').trim().split(/\s+/).filter(Boolean);
    const cw = String(correct || '').trim().split(/\s+/).filter(Boolean);
    if (gw.length <= 1 && cw.length <= 1) return charDiff(gw[0] || '', cw[0] || '');
    // word-level LCS on normalised words
    const n = gw.length, m = cw.length;
    const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      L[i][j] = norm(gw[i]) === norm(cw[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const keepG = new Set(), keepC = new Set();
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (norm(gw[i]) === norm(cw[j])) { keepG.add(i); keepC.add(j); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    }
    // same words but different order -> mark order
    const sameBag = norm(gw.join(' ')).split(' ').sort().join(' ') === norm(cw.join(' ')).split(' ').sort().join(' ');
    const g = gw.map((w, k) => keepG.has(k) ? esc(w) : '<mark class="bad">' + esc(w) + '</mark>').join(' ');
    const c = cw.map((w, k) => keepC.has(k) ? esc(w) : '<mark class="good">' + esc(w) + '</mark>').join(' ');
    return { given: g || '—', correct: c, orderOnly: sameBag && gw.length === cw.length };
  }

  function charDiff(a, b) {
    const esc = DL.util.esc;
    // mark characters of a that differ from b (simple LCS on characters)
    const n = a.length, m = b.length;
    const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      L[i][j] = a[i].toLowerCase() === b[j].toLowerCase() ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0, ga = '', cb = '';
    const ka = new Set(), kb = new Set();
    while (i < n && j < m) {
      if (a[i].toLowerCase() === b[j].toLowerCase()) { ka.add(i); kb.add(j); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    }
    for (let k = 0; k < n; k++) ga += ka.has(k) ? esc(a[k]) : '<mark class="bad">' + esc(a[k]) + '</mark>';
    for (let k = 0; k < m; k++) cb += kb.has(k) ? esc(b[k]) : '<mark class="good">' + esc(b[k]) + '</mark>';
    return { given: ga || '—', correct: cb, orderOnly: false };
  }

  return { norm, fold, lev, typoOnly, check, variants, diffHtml, genderName };
})();
