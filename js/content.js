(() => {
  const settingKey = 'linkCleaningEnabled';
  const rulesKey = 'redirects';
  const selector = '.post_content a[href], a.postlink, a.autolinker_link, a.get-deal-button, a[title="RedFlagDeals.com Affiliate Link"]';
  let counted = new WeakSet();
  const lastWritten = new WeakMap();
  const originals = new WeakMap();
  const activity = { count: 0, links: [] };
  let enabled = false;
  let redirects = null;
  let observer = null;

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === 'getActivity') sendResponse({ ...activity, enabled });
  });

  function clean(link) {
    if (!enabled || !redirects || !link.matches(selector)) return;
    const original = link.href;
    if (lastWritten.get(link) === original) return;
    const cleaned = stripRedirect(original, redirects);
    if (cleaned !== original) {
      const textNode = link.childNodes?.length === 1 && link.firstChild?.nodeType === 3 ? link.firstChild : null;
      const originalText = textNode?.nodeValue;
      link.href = cleaned;
      // Read back the browser-normalized href before the observer sees our write.
      const written = link.href;
      const cleanedText = originalText?.trim() === original ? originalText.replace(original, written) : null;
      if (cleanedText !== null) textNode.nodeValue = cleanedText;
      lastWritten.set(link, written);
      originals.set(link, { original, cleaned: written, textNode, originalText, cleanedText });
      if (!counted.has(link)) {
        counted.add(link);
        activity.count++;
      }
      activity.links.push({ original, cleaned: written });
      if (activity.links.length > 50) activity.links.shift();
    }
  }

  function cleanTree(root) {
    if (root.nodeType !== 1) return;
    clean(root);
    root.querySelectorAll(selector).forEach(clean);
  }

  function start() {
    if (observer) return;
    observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'attributes') {
          if (record.attributeName === 'class') {
            if (record.target.matches('a')) clean(record.target);
            else if (record.target.matches('.post_content')) cleanTree(record.target);
          }
          else clean(record.target);
        }
        else record.addedNodes.forEach(cleanTree);
      }
    });
    observer.observe(document.documentElement, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['href', 'class'],
    });
    document.querySelectorAll(selector).forEach(clean);
  }

  function stop() {
    observer?.disconnect();
    observer = null;
    document.querySelectorAll('a').forEach(link => {
      const previous = originals.get(link);
      if (previous && link.href === previous.cleaned) {
        link.href = previous.original;
        if (previous.cleanedText !== null && previous.textNode?.nodeValue === previous.cleanedText) previous.textNode.nodeValue = previous.originalText;
      }
      originals.delete(link);
      lastWritten.delete(link);
    });
    counted = new WeakSet();
    activity.count = 0;
    activity.links = [];
  }

  function setRedirects(value) {
    if (!Array.isArray(value) || JSON.stringify(redirects) === JSON.stringify(value)) return;
    if (observer) stop();
    redirects = value;
    if (enabled) start();
  }

  function setEnabled(value) {
    if (enabled === value) return;
    enabled = value;
    if (!enabled) stop();
    else if (redirects) start();
  }

  // Rules and the on/off setting both live in extension storage; the
  // background seeds bundled rules on install and refreshes them periodically.
  const changed = new Set();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (Object.hasOwn(changes, rulesKey)) {
      changed.add(rulesKey);
      setRedirects(changes[rulesKey].newValue);
    }
    if (Object.hasOwn(changes, settingKey)) {
      changed.add(settingKey);
      setEnabled(changes[settingKey].newValue !== false);
    }
  });
  chrome.storage.local.get([settingKey, rulesKey]).then(values => {
    if (!changed.has(rulesKey)) setRedirects(values[rulesKey]);
    if (!changed.has(settingKey)) setEnabled(values[settingKey] !== false);
  }).catch(error => console.log('rfd-enhancement-suite:', error.message));
})();
