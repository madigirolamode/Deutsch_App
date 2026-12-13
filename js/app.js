// app.js – starts the app
window.DL = window.DL || {};

(async function () {
  DL.state = DL.storage.load();
  try {
    await DL.content.load();
  } catch (e) {
    document.getElementById('view').innerHTML = '<p class="note">Could not load the lessons. Check your connection and reload.<br><small>' + DL.util.esc(e.message) + '</small></p>';
    return;
  }
  document.querySelectorAll('.tabbar button').forEach(b => b.addEventListener('click', () => DL.ui.go(b.dataset.tab)));
  DL.ui.go('today');

  // ask the browser to keep the data (helps against automatic clean-up)
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  // offline support
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
})();
