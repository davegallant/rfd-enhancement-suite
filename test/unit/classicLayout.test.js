const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadThemeFixture } = require('../helpers/themeHarness.cjs');
const scripts = ['js/classic/classic.js'];
const REDESIGN = 'https://forums.redflagdeals.com/example-1/viewtopic_v2_replies.css?v=1';
function page(initial) { return loadThemeFixture('thread', { url: 'https://forums.redflagdeals.com/example-1/', initial, scripts }); }
test('classic layout disables the redesign stylesheet and adds the bundled one', async () => {
  const h = page({ 'rfdm.classicLayout': true, 'rfdm.enabled': false });
  const redesign = h.document.createElement('link');
  redesign.rel = 'stylesheet'; redesign.href = REDESIGN;
  h.document.head.appendChild(redesign);
  await h.flush();
  assert.equal(redesign.disabled, true);
  assert.ok(h.document.querySelector('#rfd-classic-stylesheet'));
  assert.match(h.document.querySelector('#rfd-classic-stylesheet').getAttribute('href'), /css\/classic\/viewtopic_v2\.css$/);
  h.dispose();
});
test('classic layout touches up quote and join labels', async () => {
  const h = page({ 'rfdm.classicLayout': true, 'rfdm.enabled': false });
  h.document.body.insertAdjacentHTML('beforeend', '<a id="test-quote" class="post_action_quote" title="Quote Reply"><span class="post_action_text">Quote Reply</span></a>');
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(h.document.querySelector("#test-quote").title, 'Reply with quote');
  assert.equal(h.document.querySelector("#test-quote .post_action_text").textContent, 'Reply with quote');
  h.dispose();
});
test('compact layout leaves the redesign stylesheet alone', async () => {
  const h = page({ 'rfdm.classicLayout': false, 'rfdm.enabled': true });
  const redesign = h.document.createElement('link');
  redesign.rel = 'stylesheet'; redesign.href = REDESIGN;
  h.document.head.appendChild(redesign);
  await h.flush();
  assert.ok(!redesign.disabled);
  assert.equal(h.document.querySelector('#rfd-classic-stylesheet'), null);
  h.dispose();
});
test('classic layout disables a redesign stylesheet that arrives while the page is still parsing', async () => {
  const h = loadThemeFixture('thread', { url: 'https://forums.redflagdeals.com/example-1/', initial: { 'rfdm.classicLayout': true }, scripts: [] });
  Object.defineProperty(h.document, 'readyState', { value: 'loading', configurable: true });
  h.window.eval(require('node:fs').readFileSync('js/classic/classic.js', 'utf8'));
  await h.flush();
  assert.ok(h.document.querySelector('#rfd-classic-stylesheet'));
  const redesign = h.document.createElement('link');
  redesign.rel = 'stylesheet'; redesign.href = REDESIGN;
  h.document.head.appendChild(redesign);
  const wrapper = h.document.createElement('div');
  wrapper.innerHTML = `<link rel="stylesheet" href="${REDESIGN}">`;
  h.document.body.appendChild(wrapper);
  await h.flush();
  assert.equal(redesign.disabled, true);
  assert.equal(wrapper.firstChild.disabled, true);
  assert.equal(redesign.media, 'not all');
  h.dispose();
});
test('classic layout moves the reply date back to the left of the date bar', async () => {
  const h = page({ 'rfdm.classicLayout': true, 'rfdm.enabled': false });
  h.document.body.insertAdjacentHTML('beforeend', '<section id="bar" class="post_dateline"><ul class="dateline_postinfo"><li class="dateline_permalink"><a href="#p4">#388</a></li><li class="dateline_timestamp"> Nov 28th, 2026 9:14 am </li></ul></section>');
  await new Promise(resolve => setTimeout(resolve, 250));
  const bar = h.document.querySelector('#bar');
  assert.equal(bar.firstElementChild.className, 'dateline_timestamp');
  assert.equal(bar.firstElementChild.textContent, 'Nov 28th, 2026 9:14 am');
  assert.equal(bar.querySelectorAll('.dateline_timestamp').length, 1);
  assert.equal(bar.querySelector('ul').textContent, '#388');
  h.dispose();
});
async function parsingPage() {
  const h = loadThemeFixture('thread', { url: 'https://forums.redflagdeals.com/example-1/', initial: { 'rfdm.classicLayout': true }, scripts: [] });
  // Let jsdom fire its own DOMContentLoaded first so tests control when parsing ends.
  await h.flush();
  Object.defineProperty(h.document, 'readyState', { value: 'loading', configurable: true });
  h.window.eval(require('node:fs').readFileSync('js/classic/classic.js', 'utf8'));
  const addSheet = (href) => {
    const link = h.document.createElement('link');
    link.rel = 'stylesheet'; link.href = href;
    h.document.head.appendChild(link);
    return link;
  };
  return { ...h, addSheet };
}
const SHARED = 'https://forums.redflagdeals.com/example-1/shared.css';
test('classic stylesheet takes the redesign position when settings load before the page links', async () => {
  const h = await parsingPage();
  await h.flush();
  h.addSheet(SHARED);
  const redesign = h.addSheet(REDESIGN);
  h.addSheet(SHARED + '?later');
  await h.flush();
  assert.equal(redesign.nextElementSibling?.id, 'rfd-classic-stylesheet');
  assert.equal(h.document.querySelectorAll('#rfd-classic-stylesheet').length, 1);
  h.dispose();
});
test('classic stylesheet takes the redesign position when settings load after the page links', async () => {
  const h = await parsingPage();
  h.addSheet(SHARED);
  const redesign = h.addSheet(REDESIGN);
  h.addSheet(SHARED + '?later');
  await h.flush();
  assert.equal(redesign.nextElementSibling?.id, 'rfd-classic-stylesheet');
  h.dispose();
});
test('classic stylesheet ends up last in the head on pages without the redesign stylesheet', async () => {
  const h = await parsingPage();
  await h.flush();
  h.addSheet(SHARED);
  h.document.dispatchEvent(new h.window.Event('DOMContentLoaded'));
  await h.flush();
  assert.equal(h.document.head.lastElementChild.id, 'rfd-classic-stylesheet');
  h.dispose();
});
