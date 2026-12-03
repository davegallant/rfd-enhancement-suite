(() => {
  const api = globalThis.RFDModern ||= {};
  const DEFAULTS = Object.freeze({ compactLayout: true, classicLayout: false, clutterEnabled: true, hidePromotions: true, hideSidebar: true, hideHeaderBanner: true, hideFooter: true, hideSignatures: true, compactProfiles: true, matchSystemTheme: true });
  const PREFIX = 'rfdm.';
  // Compact layout was stored as `rfdm.enabled` before 1.6.0; read it until a save replaces it.
  const LEGACY_COMPACT_KEY = PREFIX + 'enabled';
  const SCHEMA_KEY = PREFIX + 'schemaVersion';
  const SCHEMA_VERSION = 3;
  const names = Object.keys(DEFAULTS);
  const allKeys = names.map(name => PREFIX + name);
  const isSetting = name => Object.hasOwn(DEFAULTS, name);
  function normalize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return out;
    for (const name of names) if (typeof raw[name] === 'boolean') out[name] = raw[name];
    // Classic and Compact layouts are mutually exclusive; Classic wins if both are stored.
    if (out.classicLayout) out.compactLayout = false;
    return out;
  }
  async function load() {
    const raw = await chrome.storage.local.get([...allKeys, LEGACY_COMPACT_KEY, SCHEMA_KEY]);
    // Settings written by a newer, unknown schema fall back to defaults.
    if (raw[SCHEMA_KEY] > SCHEMA_VERSION) return normalize();
    const values = Object.fromEntries(names.map(name => [name, raw[PREFIX + name]]));
    values.compactLayout ??= raw[LEGACY_COMPACT_KEY];
    return normalize(values);
  }
  async function save(patch) {
    if (!patch || typeof patch !== 'object' || !Object.keys(patch).length || Object.entries(patch).some(([name, value]) => !isSetting(name) || typeof value !== 'boolean')) throw new Error('Invalid appearance settings');
    // Enforce the layout exclusion in the written patch so both keys always agree.
    const expanded = { ...patch };
    if (patch.compactLayout === true) expanded.classicLayout = false;
    if (patch.classicLayout === true) expanded.compactLayout = false;
    if (expanded.compactLayout === undefined) {
      // Carry a legacy compact choice forward before the schema version moves past it.
      const legacy = (await chrome.storage.local.get([PREFIX + 'compactLayout', LEGACY_COMPACT_KEY]));
      if (legacy[PREFIX + 'compactLayout'] === undefined && typeof legacy[LEGACY_COMPACT_KEY] === 'boolean') expanded.compactLayout = legacy[LEGACY_COMPACT_KEY];
    }
    await chrome.storage.local.set(Object.fromEntries([...Object.entries(expanded).map(([name, value]) => [PREFIX + name, value]), [SCHEMA_KEY, SCHEMA_VERSION]]));
    await chrome.storage.local.remove([LEGACY_COMPACT_KEY]);
    return expanded;
  }
  async function reset() { await chrome.storage.local.remove([...allKeys, LEGACY_COMPACT_KEY, SCHEMA_KEY]); }
  function subscribe(fn) {
    let current = null;
    let pending = {};
    let active = true;
    const listener = (changes, area) => {
      if (!active || area !== 'local') return;
      const patch = {};
      for (const name of names) if (Object.hasOwn(changes, PREFIX + name)) patch[name] = changes[PREFIX + name].newValue;
      if (!Object.keys(patch).length) return;
      if (current === null) pending = { ...pending, ...patch };
      else { current = normalize({ ...current, ...patch }); fn(current); }
    };
    chrome.storage.onChanged.addListener(listener);
    load().catch(() => normalize()).then(value => {
      if (!active) return;
      current = normalize({ ...value, ...pending });
      if (Object.keys(pending).length) fn(current);
      pending = {};
    });
    return () => { active = false; chrome.storage.onChanged.removeListener(listener); };
  }
  api.settings = { DEFAULTS, normalize, load, save, reset, subscribe };
})();
