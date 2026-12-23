const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const HOUR = 60 * 60 * 1000;

function setup(updateStatus, version = '1.0.0') {
  const data = updateStatus ? { updateStatus } : {};
  const listeners = {};
  const event = name => ({ addListener: fn => { listeners[name] = fn; } });
  const alarms = [];
  const requests = [];
  const announcements = [];
  const context = vm.createContext({ console: { ...console, error() {} }, URL, Date,
    announceUpdate: async version => { announcements.push(version); }, restoreUpdateBadge: async () => {},
    chrome: {
      alarms: { onAlarm: event('alarm'), get: (name, done) => done(undefined), create: (name, options) => alarms.push({ name, ...options }) },
      runtime: { onInstalled: event('installed'), onStartup: event('startup'), onMessage: event('message'), getURL: path => path, getManifest: () => ({ version }) },
      storage: { local: {
        async get(keys) { return Object.fromEntries([keys].flat().filter(key => key in data).map(key => [key, data[key]])); },
        async set(values) { Object.assign(data, values); },
        async remove(keys) { for (const key of [keys].flat()) delete data[key]; },
      } },
    },
    fetch: async url => { requests.push(url); return { ok: true, json: async () => [] }; },
  });
  const source = readFileSync('js/utils.js', 'utf8').replaceAll('export ', '') +
    readFileSync('js/background.js', 'utf8').replace(/^import .*$/gm, '');
  vm.runInContext(source, context);
  return { listeners, alarms, requests, data, announcements };
}

const settle = () => new Promise(resolve => setImmediate(resolve));
const ago = ms => new Date(Date.now() - ms).toISOString();

test('startup schedules the alarm and refreshes missing, stale, or unusable update times', async () => {
  for (const status of [undefined, { lastSuccess: null, error: 'offline' }, { lastSuccess: ago(7 * HOUR) },
    { lastSuccess: 'garbage' }, { lastSuccess: ago(-48 * HOUR) }]) {
    const { listeners, alarms, requests, data } = setup(status);
    listeners.startup();
    await settle();
    assert.equal(requests.length, 1, JSON.stringify(status));
    assert.ok(Date.now() - Date.parse(data.updateStatus.lastSuccess) < HOUR);
    assert.deepEqual(alarms, [{ name: 'update-redirects', periodInMinutes: 360 }]);
  }
});

test('startup skips the download when rules were updated recently', async () => {
  const { listeners, alarms, requests } = setup({ lastSuccess: ago(5 * HOUR), error: null });
  listeners.startup();
  await settle();
  assert.equal(requests.length, 0);
  assert.equal(alarms.length, 1);
});

test('the alarm updates rules regardless of age', async () => {
  const { listeners, requests } = setup({ lastSuccess: ago(HOUR), error: null });
  listeners.alarm({ name: 'another-alarm' });
  listeners.alarm({ name: 'update-redirects' });
  await settle();
  assert.equal(requests.length, 1);
});

test('feature updates are announced without opening a tab; patches and installs stay quiet', async () => {
  for (const [details, version, announced] of [
    [{ reason: 'update', previousVersion: '1.6.1' }, '1.7.0', ['1.7.0']],
    [{ reason: 'update', previousVersion: '1.7.0' }, '1.7.1', []],
    [{ reason: 'update', previousVersion: '1.7.0' }, '1.7.0', []],
    [{ reason: 'install' }, '1.7.0', []],
  ]) {
    const { listeners, announcements } = setup(undefined, version);
    listeners.installed(details);
    await settle();
    assert.deepEqual(announcements, announced, JSON.stringify(details));
  }
});
