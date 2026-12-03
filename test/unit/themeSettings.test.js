const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadThemeFixture } = require('../helpers/themeHarness.cjs');
function start(options) { return loadThemeFixture('list-card', options); }
test('new users get clutter removed and compact layout on', async () => {
  const fresh = start();
  const value = await fresh.api.settings.load();
  assert.equal(value.hideSignatures, true);
  assert.equal(value.compactProfiles, true);
  assert.equal(value.compactLayout, true);
  fresh.dispose();
});
test('the pre-1.6 compact layout key is read and migrated on the next save', async () => {
  const h = start({ initial: { 'rfdm.enabled': false, 'rfdm.schemaVersion': 2 } });
  assert.equal((await h.api.settings.load()).compactLayout, false);
  await h.api.settings.save({ hideSidebar: false });
  assert.equal(h.storage['rfdm.compactLayout'], false);
  assert.equal('rfdm.enabled' in h.storage, false);
  assert.equal(h.storage['rfdm.schemaVersion'], 3);
  assert.equal((await h.api.settings.load()).compactLayout, false);
  h.dispose();
});
test('settings from a newer schema fall back to defaults', async () => {
  const h = start({ initial: { 'rfdm.schemaVersion': 99, 'rfdm.hideSidebar': false } });
  assert.equal((await h.api.settings.load()).hideSidebar, true);
  h.dispose();
});
test('missing and corrupt settings use safe defaults', async () => {
  const h = start({ initial: { 'rfdm.compactLayout': 'true', 'rfdm.theme': 'sepia', 'rfdm.fontSize': 15, 'rfdm.hidePromotions': false } });
  const settings = await h.api.settings.load();
  assert.equal(settings.compactLayout, true);
  assert.equal('theme' in settings, false);
  assert.equal('fontSize' in settings, false);
  assert.equal(settings.hidePromotions, false);
  assert.equal('density' in settings, false);
  assert.equal('contentWidth' in settings, false);
  assert.equal(Object.keys(h.storage).length, 4);
  h.dispose();
});
test('saves independent preferences and rejects invalid patches', async () => {
  const h = start({ initial: { config: 'old' } });
  await Promise.all([h.api.settings.save({ compactProfiles: false }), h.api.settings.save({ hideSidebar: false })]);
  assert.equal(h.storage['rfdm.compactProfiles'], false);
  assert.equal(h.storage['rfdm.hideSidebar'], false);
  assert.equal(h.storage.config, 'old');
  await assert.rejects(h.api.settings.save({ theme: 'dark' }), /Invalid/);
  await assert.rejects(h.api.settings.save({ density: 'compact' }), /Invalid/);
  await assert.rejects(h.api.settings.save({ contentWidth: 'wide' }), /Invalid/);
  await assert.rejects(h.api.settings.save({ fontSize: 25 }), /Invalid/);
  assert.equal(h.storage['rfdm.compactProfiles'], false);
  h.dispose();
});
test('reset affects appearance only and subscription ignores unrelated changes', async () => {
  const h = start({ initial: { config: 'old', 'rfdm.compactLayout': true } });
  const events = [];
  const stop = h.api.settings.subscribe(value => events.push(value));
  await h.window.chrome.storage.local.set({ config: 'new' });
  assert.equal(events.length, 0);
  await h.window.chrome.storage.local.set({ 'rfdm.compactProfiles': false });
  await h.flush();
  assert.equal(events.at(-1).compactProfiles, false);
  await h.api.settings.reset();
  assert.equal(h.storage.config, 'new');
  assert.equal(h.storage['rfdm.compactProfiles'], undefined);
  assert.equal((await h.api.settings.load()).compactLayout, true);
  stop(); h.dispose();
});
test('storage failures reject', async () => {
  const h = start({ failRead: true });
  await assert.rejects(h.api.settings.load(), /unavailable/);
  h.dispose();
  const w = start({ failWrite: true });
  await assert.rejects(w.api.settings.save({ compactLayout: true }), /unavailable/);
  w.dispose();
});
test('a partial storage change retains all previously saved preferences', async () => {
  const h = start({ initial: { 'rfdm.compactLayout': false, 'rfdm.hideSidebar': false, 'rfdm.hidePromotions': false } });
  const events = [];
  const stop = h.api.settings.subscribe(value => events.push(value));
  await h.flush();
  await h.api.settings.save({ compactProfiles: false });
  assert.equal(events.at(-1).compactLayout, false);
  assert.equal(events.at(-1).hideSidebar, false);
  assert.equal(events.at(-1).hidePromotions, false);
  assert.equal(events.at(-1).compactProfiles, false);
  stop(); h.dispose();
});
test('classic layout turns compact layout off and back on', async () => {
  const h = start({ initial: { 'rfdm.compactLayout': true } });
  await h.api.settings.save({ classicLayout: true });
  let value = await h.api.settings.load();
  assert.equal(value.classicLayout, true);
  assert.equal(value.compactLayout, false);
  await h.api.settings.save({ compactLayout: true });
  value = await h.api.settings.load();
  assert.equal(value.compactLayout, true);
  assert.equal(value.classicLayout, false);
  h.dispose();
});
test('stored conflicting layouts resolve to classic', async () => {
  const h = start({ initial: { 'rfdm.compactLayout': true, 'rfdm.classicLayout': true } });
  const value = await h.api.settings.load();
  assert.equal(value.classicLayout, true);
  assert.equal(value.compactLayout, false);
  h.dispose();
});
