(() => {
  const fields = {
    compactLayout: document.getElementById('compact-layout-enabled'),
    classicLayout: document.getElementById('classic-layout-enabled'),
    clutterEnabled: document.getElementById('modern-clutter-enabled'),
    hidePromotions: document.getElementById('modern-hide-promotions'),
    hideHeaderBanner: document.getElementById('modern-hide-header-banner'),
    hideSidebar: document.getElementById('modern-hide-sidebar'),
    hideFooter: document.getElementById('modern-hide-footer'),
    hideSignatures: document.getElementById('modern-hide-signatures'), compactProfiles: document.getElementById('modern-compact-profiles'),
    matchSystemTheme: document.getElementById('system-theme-enabled'),
  };
  if (Object.values(fields).some(field => !field)) return;
  const cleanupFields = ['hidePromotions', 'hideHeaderBanner', 'hideSidebar', 'hideFooter', 'hideSignatures', 'compactProfiles'];
  const cleanupForm = document.getElementById('appearance-form');
  function setCleanupEnabled(enabled) {
    cleanupForm.setAttribute('aria-disabled', String(!enabled));
    for (const name of cleanupFields) fields[name].disabled = !enabled;
  }
  const settings = globalThis.RFDModern.settings;
  const status = document.getElementById('appearance-status');
  const pageStatus = document.getElementById('appearance-page-status');
  let saved = settings.DEFAULTS, chain = Promise.resolve(), rendering = false;
  function render(value) {
    rendering = true;
    for (const [name, field] of Object.entries(fields)) {
      field.checked = value[name];
    }
    setCleanupEnabled(value.clutterEnabled);
    rendering = false;
  }
  render(saved);
  settings.load().then(value => { saved = value; render(value); }).catch(error => { status.textContent = error.message; });
  settings.subscribe(value => { saved = value; render(value); });
  function save(name, value) {
    chain = chain.catch(() => {}).then(async () => {
      try { const written = await settings.save({ [name]: value }); saved = { ...saved, ...written }; render(saved); status.textContent = ''; }
      catch (error) { status.textContent = error.message; render(saved); }
    });
  }
  for (const [name, field] of Object.entries(fields)) field.addEventListener('change', () => {
    if (rendering) return;
    const value = field.checked;
    if (name === 'clutterEnabled') setCleanupEnabled(value);
    save(name, value);
  });
  document.getElementById('appearance-reset').addEventListener('click', () => {
    chain = chain.catch(() => {}).then(async () => {
      try { await settings.reset(); saved = settings.DEFAULTS; render(saved); status.textContent = 'Appearance reset'; }
      catch (error) { status.textContent = error.message; render(saved); }
    });
  });
  chrome.tabs.query({ active: true, currentWindow: true }).then(async ([tab]) => {
    const state = await chrome.tabs.sendMessage(tab.id, { type: 'getThemeStatus' });
    pageStatus.textContent = state.applied || state.reason === 'disabled' ? '' : 'Compact layout is unavailable on this page.';
  }).catch(() => { pageStatus.textContent = 'Open or reload an RFD forum tab to apply the extension.'; });
})();
