// Classic layout: restores RFD's previous thread stylesheet and the few text/DOM details CSS cannot reach.
// The bundled stylesheet (css/classic/viewtopic_v2.css) is adapted from RFD Classic Layout 1.2.0 by CalgaryBen.
// Runs at document_start; toggling the setting reloads the page so DOM touch-ups are applied or removed cleanly.
(() => {
  const api = globalThis.RFDModern;
  if (!api?.settings || document.contentType !== 'text/html') return;
  const REDESIGN_CSS = 'viewtopic_v2_replies.css';
  const CLASSIC_HREF = chrome.runtime.getURL('css/classic/viewtopic_v2.css');

  const classicLink = document.createElement('link');
  classicLink.rel = 'stylesheet';
  classicLink.id = 'rfd-classic-stylesheet';
  classicLink.href = CLASSIC_HREF;
  let redesignLink = null;

  function disableRedesign(root) {
    if (root.nodeType !== 1) return;
    const links = root.localName === 'link' ? [root] : root.querySelectorAll('link');
    for (const link of links) {
      if (!link.href?.includes(REDESIGN_CSS)) continue;
      link.disabled = true;
      // Chromium can still apply a disabled stylesheet that was already downloading.
      link.media = 'not all';
      redesignLink = link;
    }
  }

  // Settings can load before or after RFD's own <link> tags are parsed, so appending once gives a random
  // cascade order. Take the redesign stylesheet's place, or the end of the head on pages without it.
  function placeClassicStyles() {
    if (redesignLink?.isConnected) {
      // Moving a stylesheet reloads it, so leave it alone when it is already in place.
      if (redesignLink.nextSibling !== classicLink) redesignLink.after(classicLink);
      return;
    }
    const parent = document.head || document.documentElement;
    if (parent.lastElementChild !== classicLink) parent.append(classicLink);
  }

  const icon = (cls) => { const i = document.createElement('i'); i.className = cls; return i; };
  const backToTop = () => location.href.split('#')[0] + '#top';

  function fixup(root = document) {
    // The redesign moved the reply date into the right-hand list; put it back on the left.
    root.querySelectorAll('.post_dateline .dateline_postinfo > .dateline_timestamp').forEach((item) => {
      const date = document.createElement('span');
      date.className = 'dateline_timestamp';
      date.textContent = item.textContent.trim();
      item.parentElement.before(date);
      item.remove();
    });
    // "Quote Reply" -> "Reply with quote"
    root.querySelectorAll('.post_action_quote').forEach((a) => {
      if (a.title === 'Quote Reply') a.title = 'Reply with quote';
      const t = a.querySelector('.post_action_text');
      if (t && t.textContent.trim() === 'Quote Reply') t.textContent = 'Reply with quote';
    });
    // "Joined 2008" -> full join date (kept in the title attribute)
    root.querySelectorAll(".postprofile .profile_datejoined[title^='Joined ']").forEach((dd) => {
      if (dd.dataset.rfdClassic) return;
      dd.dataset.rfdClassic = '1';
      const full = dd.title.slice(7).trim();
      const txt = Array.from(dd.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim());
      if (txt && full) txt.textContent = ' ' + full + ' ';
    });
    // Reply button: restore "+ Reply to Thread"
    root.querySelectorAll('.reply_to_thread_cta').forEach((a) => {
      if (a.dataset.rfdClassic) return;
      a.dataset.rfdClassic = '1';
      a.replaceChildren(icon('fa fa-plus'), document.createTextNode(' Reply to Thread '));
    });
    // "Quick Reply" heading
    const qr = root.querySelector('#quickreply_container');
    if (qr && !qr.querySelector('.quickreply_title')) {
      const h = document.createElement('h2');
      h.className = 'quickreply_title';
      h.textContent = 'Quick Reply';
      qr.prepend(h);
    }
    // "Topic Information" heading in the who's-online block
    root.querySelectorAll('.whosonline_v2').forEach((w) => {
      if (w.querySelector(':scope > h3')) return;
      const h = document.createElement('h3');
      h.textContent = 'Topic Information';
      w.prepend(h);
    });
    // "Back to top" links
    const ta = root.querySelector('.thread_actions.below_postlist');
    if (ta && !ta.querySelector('.thread_actions_back_to_top')) {
      const a = document.createElement('a');
      a.className = 'thread_actions_back_to_top';
      a.href = backToTop();
      a.append('Back to top ', icon('fa fa-level-up'));
      ta.appendChild(a);
    }
    const ns = root.querySelector('.thread_navigation.below_postlist .thread_navigation_secondary');
    if (ns && !ns.querySelector('.thread_navigation_back_to_top')) {
      const a = document.createElement('a');
      a.className = 'thread_navigation_back_to_top';
      a.href = backToTop();
      a.append(icon('fa fa-arrow-up'), ' Top');
      ns.prepend(a);
    }
  }

  function start() {
    disableRedesign(document.documentElement);
    placeClassicStyles();
    let timer = null;
    const runFixups = () => { try { fixup(document); } catch (error) { console.warn('RFD classic layout:', error); } };
    const observer = new MutationObserver((records) => {
      const previous = redesignLink;
      for (const record of records) for (const node of record.addedNodes) disableRedesign(node);
      if (redesignLink !== previous) placeClassicStyles();
      if (document.readyState === 'loading') return;
      clearTimeout(timer);
      timer = setTimeout(runFixups, 100);
    });
    // Watch from the start: the redesign stylesheet usually arrives while the page is still parsing.
    observer.observe(document.documentElement, { childList: true, subtree: true });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { placeClassicStyles(); runFixups(); }, { once: true });
    else runFixups();
  }

  let applied = null;
  api.settings.load().then((settings) => {
    applied = settings.classicLayout === true;
    if (applied) start();
  }).catch(() => {});
  // Stylesheet and DOM changes can't be cleanly undone in place, so reload to apply the new state.
  api.settings.subscribe((settings) => {
    if (applied === null) return;
    if ((settings.classicLayout === true) !== applied) location.reload();
  });
})();
