const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

function setup(data = {}, action) {
  const badge = [];
  const dom = new JSDOM(readFileSync('html/popup.html', 'utf8'));
  const context = vm.createContext({ console, document: dom.window.document, chrome: {
    action: action || { setBadgeText: async ({ text }) => { badge.push(text); }, setBadgeBackgroundColor: async () => {} },
    storage: { local: {
      async get(key) { return key in data ? { [key]: data[key] } : {}; },
      async set(values) { Object.assign(data, values); },
      async remove(keys) { for (const key of keys) delete data[key]; },
    } },
  } });
  vm.runInContext(readFileSync('js/updateNotice.js', 'utf8').replaceAll('export ', ''), context);
  return { context, data, badge, document: dom.window.document, line: dom.window.document.getElementById('update-notice') };
}

test('a feature update shows a badge that survives restarts until the popup opens', async () => {
  const { context, data, badge, document, line } = setup();
  await context.announceUpdate('1.7.0');
  await context.restoreUpdateBadge();
  assert.deepEqual(badge, ['NEW', 'NEW']);
  await context.initUpdateNotice(document);
  assert.equal(line.hidden, false);
  assert.match(line.textContent, /Updated to 1\.7(?!\.)/);
  assert.equal(badge.at(-1), '');
  assert.equal(data.updateNotice.badge, false);
  badge.length = 0;
  await context.restoreUpdateBadge();
  assert.deepEqual(badge, []);
});

test('dismissing or following the notice removes it for good', async () => {
  for (const id of ['update-notice-dismiss', 'update-notice-link']) {
    const { context, data, document, line } = setup({ updateNotice: { version: '1.7.0', badge: false } });
    await context.initUpdateNotice(document);
    document.getElementById(id).dispatchEvent(new document.defaultView.Event('click'));
    assert.equal(line.hidden, true);
    assert.equal('updateNotice' in data, false);
  }
});

test('the notice stays hidden without an update and works without badge support', async () => {
  const fresh = setup();
  await fresh.context.initUpdateNotice(fresh.document);
  assert.equal(fresh.line.hidden, true);
  const android = setup({}, {});
  await android.context.announceUpdate('1.7.0');
  await android.context.initUpdateNotice(android.document);
  assert.equal(android.line.hidden, false);
});
