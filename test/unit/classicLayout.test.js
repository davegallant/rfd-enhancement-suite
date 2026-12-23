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
