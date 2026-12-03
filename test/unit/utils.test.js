const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const DEFAULT_URL = 'https://raw.githubusercontent.com/davegallant/rfd-enhancement-suite/main/redirects.json';

function setup(values = {}, failStorage = false) {
  const data = new Map(Object.entries(values));
  const bundled = [{ name: 'Bundled', pattern: '(?<baseUrl>https://example.com)' }];
  const context = vm.createContext({ console, URL, Date, chrome: {
    runtime: { getURL: path => `extension://${path}` },
    storage: { local: {
      async get(keys) {
        if (failStorage) throw new Error("unavailable");
        const names = keys === null ? [...data.keys()] : Array.isArray(keys) ? keys : [keys];
        return Object.fromEntries(names.filter(key => data.has(key)).map(key => [key, data.get(key)]));
      },
      async set(values) { for (const [key, value] of Object.entries(values)) data.set(key, value); },
      async remove(keys) { for (const key of [keys].flat()) data.delete(key); },
    } },
  },
    fetch: async url => {
      assert.equal(url, 'extension://redirects.json');
      return { ok: true, json: async () => bundled };
    },
  });
  vm.runInContext(readFileSync('js/utils.js', 'utf8').replaceAll('export ', ''), context);
  return { context, data, bundled };
}

test('overlapping updates commit in request order', async () => {
  const { context, data } = setup();
  let release;
  context.fetch = url => url.includes('slow')
    ? new Promise(resolve => { release = () => resolve({ ok: true, json: async () => [{ name: 'Slow', pattern: '(?<baseUrl>https://slow.example)' }] }); })
    : Promise.resolve({ ok: true, json: async () => [{ name: 'New', pattern: '(?<baseUrl>https://new.example)' }] });
  const first = context.updateRedirects('https://slow.example/rules');
  await new Promise(resolve => setImmediate(resolve));
  const second = context.updateRedirects('https://new.example/rules');
  release();
  await Promise.all([first, second]);
  assert.equal(data.get('config'), 'https://new.example/rules');
  assert.equal(data.get('redirects')[0].name, 'New');
});

test('serves bundled rules without a network request on a fresh installation', async () => {
  const { context, bundled } = setup();
  assert.equal(typeof context.getRedirects, 'function');
  assert.deepEqual(await context.getRedirects(), bundled);
});

test('serves cached rules, including an intentionally empty configuration', async () => {
  for (const cached of [[], [{ name: 'Custom', pattern: '(?<baseUrl>https://shop.com)' }]]) {
    const { context } = setup({ redirects: cached });
    assert.equal(typeof context.getRedirects, 'function');
    assert.deepEqual(await context.getRedirects(), cached);
  }
});

test('falls back to bundled rules when storage is unavailable', async () => {
  const { context, bundled } = setup({}, true);
  assert.equal(typeof context.getRedirects, 'function');
  assert.deepEqual(await context.getRedirects(), bundled);
});

test('initialization preserves an existing custom config URL and cached rules', async () => {
  const cached = [{ name: 'Custom', pattern: '(?<baseUrl>https://shop.com)' }];
  const { context, data } = setup({ config: 'https://example.com/custom.json', redirects: cached });
  await context.initStorage();
  assert.equal(data.get('config'), 'https://example.com/custom.json');
  assert.equal(data.get('redirects'), cached);
});

test('initialization seeds bundled rules and drops a stored default URL', async () => {
  const { context, data, bundled } = setup();
  data.set('config', DEFAULT_URL);
  await context.initStorage();
  assert.deepEqual(data.get('redirects'), bundled);
  assert.equal(data.has('config'), false);
});

test('updating from the default URL does not store it', async () => {
  const { context, data, bundled } = setup({ config: 'https://example.com/custom.json' });
  context.fetch = async () => ({ ok: true, json: async () => bundled });
  await context.updateRedirects(DEFAULT_URL);
  assert.equal(data.has('config'), false);
  await context.updateRedirects();
  assert.equal(data.has('config'), false);
});

test('invalid remote rules retain the last valid config and record an error', async () => {
  const oldRules = [{ name: 'Valid', pattern: '(?<baseUrl>https://shop.com)' }];
  for (const invalid of [{}, [null], [{ pattern: '[' }], [{ pattern: '(https://shop.com)' }],
    [{ pattern: '\\(?<baseUrl>literal' }],
    [{ pattern: '(?<baseUrl>.*)', removeParams: 'tag' }],
    [{ pattern: '(?<baseUrl>.*)', destinationParam: 5 }],
    [{ pattern: '(?<baseUrl>.*)', removePathRef: 'yes' }],
    [{ hostPattern: '', removeParams: ['tag'] }],
    [{ host: 'shop.com', pathPattern: '', removeParams: ['tag'] }],
    [{ host: '', removeParams: ['tag'] }]]) {
    const { context, data } = setup({ config: 'https://old.com/rules', redirects: oldRules,
      updateStatus: { lastSuccess: '2026-01-01T00:00:00.000Z' } });
    context.fetch = async () => ({ ok: true, json: async () => invalid });
    await assert.rejects(context.updateRedirects('https://new.com/rules'));
    assert.equal(data.get('config'), 'https://old.com/rules');
    assert.equal(data.get('redirects'), oldRules);
    assert.equal(data.get('updateStatus').lastSuccess, '2026-01-01T00:00:00.000Z');
    assert.ok(data.get('updateStatus').error);
  }
});

test('successful update fetches once and saves config, rules, and success status', async () => {
  const { context, data, bundled } = setup();
  let requests = 0;
  context.fetch = async url => {
    requests++; assert.equal(url, 'https://new.com/rules');
    return { ok: true, json: async () => bundled };
  };
  await context.updateRedirects('https://new.com/rules');
  assert.equal(requests, 1);
  assert.equal(data.get('config'), 'https://new.com/rules');
  assert.equal(data.get('redirects'), bundled);
  assert.ok(data.get('updateStatus').lastSuccess);
  assert.equal(data.get('updateStatus').error, null);
});

test('HTTP and network errors are reported without replacing cached rules', async () => {
  for (const fetch of [async () => ({ ok: false, status: 503 }), async () => { throw new Error('offline'); }]) {
    const { context, data, bundled } = setup({ config: 'https://example.com/rules' });
    data.set('redirects', bundled);
    context.fetch = fetch;
    await assert.rejects(context.updateRedirects());
    assert.equal(data.get('redirects'), bundled);
    assert.ok(data.get('updateStatus').error);
  }
});
