/* Run in <head> before first paint. A blocked store must never block reading. */
(() => {
  const root = document.documentElement;
  const course = root.dataset.course;
  const key = 'mscai:theme:v2';
  const media = matchMedia('(prefers-color-scheme: dark)');
  const modes = ['system', 'light', 'dark'];
  function load(name) {
    try { return localStorage.getItem(name); } catch { return null; }
  }
  const keys = [key, 'cityu:' + course.slice(2) + ':theme', course + ':theme'];
  if (course === 'cs6480') keys.splice(1, 0, 'cs6480-notes-theme');
  let choice = keys.map(load).find(mode => modes.includes(mode)) || 'system';
  function apply() {
    const actual = choice === 'system' ? (media.matches ? 'dark' : 'light') : choice;
    root.dataset.theme = actual;
    root.dataset.choice = choice;
    const menu = document.getElementById('theme-choice');
    const toggle = document.getElementById('site-theme');
    if (!menu || !toggle) return;
    menu.value = choice;
    const label = menu.selectedOptions[0].textContent;
    document.getElementById('site-theme-state').textContent=' · '+label;
    toggle.title = root.lang === 'en'
      ? 'Theme: ' + label + ' · Toggle light/dark. Use the arrow for system mode.'
      : '主题 · ' + label + '　点击切换明暗，右侧箭头可选择跟随系统';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-pressed', String(actual === 'dark'));
  }
  function save(mode) {
    if (!modes.includes(mode)) return;
    choice = mode;
    apply();
    try { localStorage.setItem(key, mode); } catch { /* use this tab's preference */ }
  }
  apply();
  media.addEventListener('change', apply);
  window.addEventListener('storage', e => { if (e.key === key && modes.includes(e.newValue)) { choice = e.newValue; apply(); } });
  window.addEventListener('pageshow', e => {
    const updated = load(key);
    if (e.persisted && modes.includes(updated)) { choice = updated; apply(); }
  });
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('site-theme')?.addEventListener('click', () => save(root.dataset.theme === 'light' ? 'dark' : 'light'));
    document.getElementById('theme-choice')?.addEventListener('change', event => save(event.target.value));
  });
})();
