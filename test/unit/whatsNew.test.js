const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const load = () => import('../../scripts/build-whats-new.mjs');

const changelog = `# Changelog

## Unreleased

- Not yet.

## 2.1.1 - 2026-02-02

Patch <summary>.

### Fixed

- Fix \`a<b\` and **bold**.

### Internal

- Hidden detail.

## 2.1.0 - 2026-02-01

### New

- Feature.

## 2.0.0 - 2026-01-01

### New

- Old feature.
`;

test('the committed update page matches the changelog and manifest', async () => {
  const { renderWhatsNew } = await load();
  const { version } = JSON.parse(readFileSync('manifest.json', 'utf8'));
  assert.equal(readFileSync('html/whats-new.html', 'utf8'), renderWhatsNew(readFileSync('CHANGELOG.md', 'utf8'), version),
    'run npm run build:whats-new');
});

test('shows New and Fixed entries for the current minor series only, escaped', async () => {
  const html = (await load()).renderWhatsNew(changelog, '2.1.1');
  assert.match(html, /What's new in 2\.1</);
  assert.match(html, /Patch &lt;summary&gt;\./);
  assert.match(html, /<li>Fix <code>a&lt;b<\/code> and <strong>bold<\/strong>\.<\/li>/);
  assert.match(html, /<li>Feature\.<\/li>/);
  assert.doesNotMatch(html, /Hidden detail|Internal|Old feature|Not yet/);
});

test('fails when the version has no dated section', async () => {
  const { renderWhatsNew } = await load();
  assert.throws(() => renderWhatsNew(changelog, '2.1.2'), /no dated section/);
});
