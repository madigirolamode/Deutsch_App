// ui.js – app shell: tabs, sheets (pop-up cards), pronunciation, shared render helpers
window.DL = window.DL || {};

DL.ui = (function () {
  const $ = sel => document.querySelector(sel);
  let tab = 'today';
  let voice = null;

  function save() { DL.storage.save(DL.state); }

  function go(name) {
    tab = name;
    document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    render();
    $('#view').scrollTop = 0; window.scrollTo(0, 0);
  }

  function render() {
    const v = $('#view');
    if (tab === 'today') DL.views.today(v);
    else if (tab === 'path') DL.views.path(v);
    else if (tab === 'library') DL.views.library(v);
    else if (tab === 'progress') DL.views.progress(v);
  }

  // ----- pop-up sheet -----
  function openSheet(html, onReady) {
    const s = $('#sheet');
    s.innerHTML = '<div class="sheet-inner"><button type="button" class="close" aria-label="Close">✕</button>' + html + '</div>';
    s.hidden = false;
    document.body.classList.add('noscroll');
    s.querySelector('.close').addEventListener('click', closeSheet);
    s.onclick = e => { if (e.target === s) closeSheet(); };
    bindCommon(s);
    if (onReady) onReady(s);
  }
  function closeSheet() {
    const s = $('#sheet'); s.hidden = true; s.innerHTML = '';
    if ($('#overlay').hidden) document.body.classList.remove('noscroll');
  }

  // ----- pronunciation (iOS text-to-speech, German voice) -----
  function canSpeak() { return DL.state.settings.speech && 'speechSynthesis' in window; }
  function pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v => v.lang === 'de-DE' && /anna|helena|markus|petra/i.test(v.name)) || vs.find(v => v.lang === 'de-DE') || vs.find(v => v.lang && v.lang.startsWith('de')) || null;
  }
  function speak(text) {
    if (!canSpeak() || !text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/\(.*?\)/g, '').replace(/…/g, ''));
    u.lang = 'de-DE'; u.rate = 0.9;
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

  // data-speak / data-card / data-word attributes work everywhere
  function bindCommon(root) {
    root.querySelectorAll('[data-speak]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); speak(b.dataset.speak); }));
    root.querySelectorAll('[data-card]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); showCard(b.dataset.card); }));
    root.querySelectorAll('[data-word]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); DL.views.wordDetail(b.dataset.word); }));
  }

  function speakBtn(text) {
    if (!canSpeak() || !text) return '';
    return '<button type="button" class="icon-btn" aria-label="Play pronunciation" data-speak="' + DL.util.esc(text) + '">🔊</button>';
  }

  function gcls(w) { return w && w.type === 'noun' ? 'g-' + w.article : ''; }

  // ----- flashcard back side (word details) -----
  function wordHtml(w) {
    const esc = DL.util.esc;
    let extra = '';
    if (w.type === 'noun') extra = '<div class="meta">' + (w.plural ? 'Plural: ' + esc(w.plural) : 'No plural') + ' · ' + DL.checker.genderName(w.article) + '</div>';
    if (w.type === 'verb') {
      const tags = [w.separable ? 'separable' : '', w.irregular ? 'irregular' : ''].filter(Boolean).join(', ');
      extra = '<div class="meta">er/sie/es ' + esc(w.present3) + (w.perfekt ? ' · Perfekt: ' + esc(w.perfekt) : '') + (tags ? ' · ' + tags : '') + '</div>';
    }
    if (w.case) extra = '<div class="meta">+ ' + esc(w.case) + '</div>';
    if (!extra && w.type && w.type !== 'phrase') extra = '<div class="meta">' + esc(w.type) + '</div>';
    return '<div class="card word ' + gcls(w) + '">' +
      '<div class="en">' + esc(w.en) + '</div>' +
      '<div class="de">' + esc(w.de) + ' ' + speakBtn(w.de) + '</div>' + extra +
      (w.exDe ? '<div class="example"><div>' + esc(w.exDe) + ' ' + speakBtn(w.exDe) + '</div><div class="muted">' + esc(w.exEn) + '</div></div>' : '') +
      '</div>';
  }

  // ----- grammar card -----
  function cardHtml(c, compact) {
    const esc = DL.util.esc;
    if (!c) return '<p class="muted">Rule not found.</p>';
    let h = '<div class="rule"><div class="kicker">' + esc(c.level) + ' · Grammar</div><h2>' + esc(c.title) + '</h2>';
    c.text.forEach(t => { h += '<p>' + esc(t) + '</p>'; });
    if (c.table.length) {
      h += '<div class="table-wrap"><table>';
      c.table.forEach((r, i) => {
        const tag = i === 0 && c.table.length > 2 ? 'th' : 'td';
        h += '<tr>' + r.map(x => '<' + tag + '>' + esc(x) + '</' + tag + '>').join('') + '</tr>';
      });
      h += '</table></div>';
    }
    if (c.italian) h += '<p class="tip"><b>Italian:</b> ' + esc(c.italian) + '</p>';
    if (c.examples.length) h += '<h3>Examples</h3><ul>' + c.examples.map(e => '<li>' + esc(e) + ' ' + speakBtn(e.split('=')[0].trim()) + '</li>').join('') + '</ul>';
    if (c.mistakes.length) h += '<h3>Common mistakes</h3><ul>' + c.mistakes.map(e => '<li>' + esc(e) + '</li>').join('') + '</ul>';
    if (!compact) {
      const l = c.lessonId ? DL.content.lessonById[c.lessonId] : null;
      if (l) {
        h += '<h3>Words from this lesson</h3><p class="chips">' + l.words.map(w => '<button type="button" class="chip" data-word="' + w.id + '">' + esc(w.de) + '</button>').join('') + '</p>';
      }
      h += '<p class="source">Source: ' + esc(c.source) + (l ? ' · Lesson: ' + esc(l.title) : '') + '</p>';
    }
    return h + '</div>';
  }

  function showCard(id) { openSheet(cardHtml(DL.content.cardById[id], false)); }

  return { go, render, save, openSheet, closeSheet, speak, canSpeak, speakBtn, bindCommon, gcls, wordHtml, cardHtml, showCard, get tab() { return tab; } };
})();
