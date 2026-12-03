(() => {
  const root = globalThis.RFDModern ||= {};
  const SELECTORS = Object.freeze({
    list: '#forum-topics.forum-topics', row: 'li.topic-card.topic[data-thread-id]', classicRow: 'li.row.topic[data-thread-id]',
    thread: 'article#thread.thread_details', post: 'article.thread_post[id]',
    promotion: '.ad_box, .ad_sponsored_deal', signature: '.signature',
  });
  function detect(document, url) {
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (url.hostname !== 'forums.redflagdeals.com') return null;
    if (/^(?:\/(?:posting|login|memberlist|ucp|mcp)\.php|\/user\/)/.test(url.pathname) || url.searchParams.get('view') === 'print') return null;
    if (url.pathname === '/search.php') {
      const search = document.querySelector('#site_content #partition_forums .forums_layout > .primary_content > #search_results');
      return search ? { kind: 'search', variant: 'search-sidebar-v1', root: search } : null;
    }
    const thread = document.querySelector(SELECTORS.thread);
    if (thread && thread.querySelector('.thread_posts > ' + SELECTORS.post)) return { kind: 'thread', variant: 'thread-v1', root: thread };
    const list = document.querySelector(SELECTORS.list);
    if (list && document.querySelector('#partition_forums')?.contains(list) && list.querySelector(SELECTORS.row + ' a.topic-card-info.thread_info[href]')) return { kind: 'list', variant: 'card-v1', root: list };
    const classic = document.querySelector('#site_container.hot_deals_page #partition_forums .forums_layout .topiclist.topics');
    if (classic?.querySelector(SELECTORS.classicRow + ' a[href]')) return { kind: 'classic-list', variant: 'classic-sidebar-v1', root: classic };
    if (url.pathname === '/') {
      const home = document.querySelector('#site_content.with_sidebar > #partition_forums > .forums_layout');
      if (home?.querySelector(':scope > .primary_content') && home.querySelector(':scope > .sidebar_content')) return { kind: 'home', variant: 'forum-home-v1', root: home };
    }
    return null;
  }
  function enhanceShell(document, match, journal, root = document) {
    if (!match || !document.querySelector('#site_content')?.contains(match.root)) return;
    const selector = '#site_content .ad_box, #site_content .ad_sponsored_deal, #header_leaderboard, #footer_leaderboard';
    const ads = root === document ? document.querySelectorAll(selector) :
      [root, ...root.querySelectorAll(selector)].filter(node => node.matches(selector));
    for (const ad of ads) {
      if (!ad.contains(match.root) && !ad.closest('li.topic-card.topic, article.thread_post')) journal.setAttribute(ad, 'data-rfdm-role', 'promotion');
    }
  }
  root.adapters = { SELECTORS, detect, enhanceShell };
})();
