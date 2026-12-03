(() => {
  const api = globalThis.RFDModern ||= {};
  const attributes = ['enabled', 'page', 'hide-promotions', 'hide-sidebar', 'compact-profiles'];
  let status = { enabled: false, applied: false, page: 'unsupported', reason: 'disabled' };
  function getStatus() { return { ...status }; }
  function start(document, window) {
    let active = true, generation = 0, current = null, match = null;
    let appliedHref = null;
    let journal = api.dom.createJournal();
    function clear() { journal.restore(); journal = api.dom.createJournal(); }
    function setAttributes(settings) {
      const html = document.documentElement;
      if (!html) return;
      const url = new URL(window.location.href);
      if (url.hostname === 'forums.redflagdeals.com' && url.searchParams.get('view') !== 'print') journal.setAttribute(html, 'data-rfdm-hide-footer', String(settings.clutterEnabled && settings.hideFooter));
      if (url.hostname === 'forums.redflagdeals.com') journal.setAttribute(html, 'data-rfdm-hide-header-banner', String(settings.clutterEnabled && settings.hideHeaderBanner));
      if (match?.kind === 'thread') journal.setAttribute(html, 'data-rfdm-hide-signatures', String(settings.clutterEnabled && settings.hideSignatures));
      if (!match) return;
      const values = { enabled: 'true', page: match.kind,
        'hide-promotions': String(match.kind !== 'home' && settings.clutterEnabled && settings.hidePromotions), 'hide-sidebar': String(settings.clutterEnabled && settings.hideSidebar), 'compact-profiles': String(settings.clutterEnabled && settings.compactProfiles) };
      for (const name of attributes) if (name !== 'enabled' || settings.compactLayout) journal.setAttribute(html, 'data-rfdm-' + name, values[name]);
    }
    // Light/dark follows the OS by writing RFD's own data-theme attribute.
    // Kept in its own journal so layout toggles never clear or restore it.
    let themeJournal = api.dom.createJournal();
    const systemQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    let themeSettings = null;
    function applySystemTheme(settings) {
      if (!active) return;
      themeSettings = settings;
      if (!settings.matchSystemTheme || !systemQuery) { themeJournal.restore(); return; }
      const html = document.documentElement;
      if (html) themeJournal.setAttribute(html, 'data-theme', systemQuery.matches ? 'dark' : 'light');
    }
    const onSystemThemeChange = () => { if (themeSettings) applySystemTheme(themeSettings); };
    systemQuery?.addEventListener?.('change', onSystemThemeChange);
    function apply(settings) {
      if (!active) return;
      if (current?.compactLayout === settings.compactLayout && (current.compactLayout || current.clutterEnabled) && (settings.compactLayout || settings.clutterEnabled) && match?.root?.isConnected && appliedHref === window.location.href) {
        current = settings;
        setAttributes(settings);
        return;
      }
      clear();
      current = settings;
      match = api.adapters.detect(document, new URL(window.location.href));
      appliedHref = window.location.href;
      if (!match) {
        setAttributes(settings);
        status = { enabled: settings.compactLayout, applied: false, page: 'unsupported', reason: settings.compactLayout ? 'unsupported' : 'disabled' };
        return;
      }
      if (!settings.compactLayout && !settings.clutterEnabled) {
        status = { enabled: false, applied: false, page: match.kind, reason: 'disabled' };
        return;
      }
      try {
        setAttributes(settings);
        if (match.kind !== 'home') api.adapters.enhanceShell(document, match, journal);
        if (match.kind === 'list' || match.kind === 'classic-list') api.list?.enhance(match.root, journal);
        if (match.kind === 'thread') api.thread?.enhance(match.root, journal);
        status = { enabled: settings.compactLayout, applied: settings.compactLayout, page: match.kind, reason: settings.compactLayout ? null : 'disabled' };
      } catch (error) {
        clear();
        status = { enabled: true, applied: false, page: match.kind, reason: 'adapter-error' };
        console.warn('RFD appearance:', error);
      }
    }
    const added = new Set();
    let removed = false;
    let scheduled = false;
    const observer = new window.MutationObserver(records => {
      if (!active || !current || (!current.compactLayout && !current.clutterEnabled)) return;
      if (!match) {
        if (!scheduled) { scheduled = true; window.requestAnimationFrame(() => { scheduled = false; if (active && current) apply(current); }); }
        return;
      }
      if (match?.root && !match.root.isConnected) {
        added.clear();
        if (!scheduled) { scheduled = true; window.requestAnimationFrame(() => { scheduled = false; if (active && current) apply(current); }); }
        return;
      }
      if (match.kind === 'home') return;
      for (const record of records) {
        if (match.kind === 'list' || match.kind === 'classic-list') {
          const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
          const score = target?.closest(api.list.SCORE_SELECTOR);
          if (score) added.add(score);
        }
        if (record.type === 'characterData') continue;
        if (record.removedNodes.length) removed = true;
        for (const node of record.addedNodes) {
          if (node.nodeType === 1) added.add(node);
        }
      }
      if ((!added.size && !removed) || scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(() => {
        scheduled = false;
        if (!active || !current || !match) { added.clear(); removed = false; return; }
        if (!match.root.isConnected) { added.clear(); removed = false; apply(current); return; }
        const roots = [...added]; added.clear();
        const containers = new Set();
        for (const node of roots) {
          if (!node.isConnected) continue;
          try {
            api.adapters.enhanceShell(document, match, journal, node);
            if (!match.root.contains(node)) continue;
            const { SELECTORS } = api.adapters;
            const selector = match.kind === 'thread' ? SELECTORS.post : match.kind === 'list' ? SELECTORS.row : SELECTORS.classicRow;
            containers.add(node.closest?.(selector) || node);
          } catch (error) { console.warn('RFD appearance:', error); }
        }
        for (const node of containers) {
          try {
            if (match.kind === 'list' || match.kind === 'classic-list') api.list?.enhance(node, journal);
            if (match.kind === 'thread') api.thread?.enhance(node, journal);
          } catch (error) { console.warn('RFD appearance:', error); }
        }
        journal.prune();
        removed = false;
      });
    });
    const stopSettings = api.settings.subscribe(settings => {
      generation++;
      applySystemTheme(settings);
      apply(settings);
    });
    const message = (request, sender, respond) => { if (request?.type === 'getThemeStatus') respond(getStatus()); };
    chrome.runtime.onMessage.addListener(message);
    // Apply the theme as soon as settings load, before DOMContentLoaded; subscribe() only reports later changes.
    const settingsPromise = api.settings.load().then(settings => { applySystemTheme(settings); return { settings }; }, error => ({ error }));
    async function ready() {
      // Settings come from async extension storage, so the data-rfdm-*
      // attributes land after first paint and RFD's native layout can flash
      // briefly on cold loads. Storage has no synchronous read, so this is
      // inherent to document_start content scripts; the journal keeps the
      // later apply() cheap and the observer catches late DOM.
      if (document.readyState === 'loading') await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
      if (!active) return;
      if (document.documentElement) observer.observe(document.documentElement, { childList: true, characterData: true, subtree: true });
      const started = generation;
      const result = await settingsPromise;
      if (started !== generation || !active) return;
      if (result.error) { clear(); status = { enabled: false, applied: false, page: 'unsupported', reason: 'settings-error' }; }
      else apply(result.settings);
    }
    ready();
    return () => { active = false; stopSettings(); systemQuery?.removeEventListener?.('change', onSystemThemeChange); themeJournal.restore(); chrome.runtime.onMessage.removeListener(message); observer.disconnect(); clear(); };
  }
  api.controller = { start, getStatus };
})();
