(() => {
  const key = 'scoresheet:appearance';
  const prefersDark = matchMedia('(prefers-color-scheme: dark)');
  let mode = 'light';
  try {
    const stored = localStorage.getItem(key);
    if (['light','dark','system'].includes(stored)) mode = stored;
  } catch {}
  function apply() {
    document.documentElement.dataset.theme = mode === 'system' ? (prefersDark.matches ? 'dark' : 'light') : mode;
  }
  apply();
  prefersDark.addEventListener?.('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const control = document.getElementById('appearance');
    control.value = mode;
    control.onchange = () => {
      mode = control.value;
      apply();
      try { localStorage.setItem(key, mode); } catch {}
    };
  });
})();
