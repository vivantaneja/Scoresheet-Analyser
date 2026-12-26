'use strict';
(() => {
  const key = 'scoresheet:appearance';
  const system = matchMedia('(prefers-color-scheme: dark)');
  let mode = 'light';
  try {
    const stored = localStorage.getItem(key);
    if (['light','dark','system'].includes(stored)) mode = stored;
  } catch {}
  const root = document.documentElement;
  function apply() {
    const dark = mode === 'dark' || (mode === 'system' && system.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    const button = document.getElementById('appearance');
    if (!button) return;
    const action = dark ? 'Switch to light mode' : 'Switch to dark mode';
    button.title = action;
    button.setAttribute('aria-label', action);
  }
  apply();
  system.addEventListener?.('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('appearance').onclick = () => {
      mode = root.dataset.theme === 'dark' ? 'light' : 'dark';
      apply();
      try { localStorage.setItem(key, mode); } catch {}
    };
  });
})();
