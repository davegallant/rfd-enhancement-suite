#!/usr/bin/env node
// Render html/whats-new.html from the New and Fixed entries in CHANGELOG.md for
// every release in the manifest's major.minor series.
// Run with: npm run build:whats-new
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// The changelog only uses code spans and bold text inline.
const inline = text => escape(text)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

function parseReleases(changelog) {
  return changelog.split(/^## /m).slice(1).flatMap(section => {
    const [heading, ...lines] = section.split('\n');
    const match = /^(\d+\.\d+\.\d+) - (\d{4}-\d{2}-\d{2})$/.exec(heading.trim());
    if (!match) return [];
    const [summary, ...groups] = lines.join('\n').split(/^### /m);
    return [{ version: match[1], date: match[2], summary: summary.trim(),
      groups: groups.map(group => {
        const [name, ...body] = group.split('\n');
        return { name: name.trim(), items: body.filter(line => line.startsWith('- ')).map(line => line.slice(2).trim()) };
      }).filter(({ name, items }) => ['New', 'Fixed'].includes(name) && items.length) }];
  });
}

export function renderWhatsNew(changelog, version) {
  const series = version.split('.').slice(0, 2).join('.');
  const releases = parseReleases(changelog).filter(release => release.version.startsWith(`${series}.`));
  if (!releases.some(release => release.version === version)) throw new Error(`CHANGELOG.md has no dated section for ${version}`);
  const body = releases.map(({ version, date, summary, groups }) => [
    '    <section>',
    `      <h2>${version} <time datetime="${date}">${date}</time></h2>`,
    ...(summary ? [`      <p>${inline(summary)}</p>`] : []),
    ...groups.flatMap(({ name, items }) => [
      `      <h3>${name}</h3>`,
      '      <ul>',
      ...items.map(item => `        <li>${inline(item)}</li>`),
      '      </ul>',
    ]),
    '    </section>',
  ].join('\n')).join('\n');
  return `<!doctype html>
<!-- Generated from CHANGELOG.md by scripts/build-whats-new.mjs. Do not edit. -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>What's new · RFD Enhancement Suite</title>
  <link rel="stylesheet" href="../css/whats-new.css" />
</head>
<body>
  <main>
    <p class="eyebrow">RFD Enhancement Suite</p>
    <h1>What's new in ${series}</h1>
${body}
    <p><a href="https://github.com/davegallant/rfd-enhancement-suite/releases">All releases</a></p>
  </main>
</body>
</html>
`;
}

const script = fileURLToPath(import.meta.url);
if (process.argv[1] === script) {
  const root = join(dirname(script), '..');
  const read = name => readFileSync(join(root, name), 'utf8');
  const { version } = JSON.parse(read('manifest.json'));
  writeFileSync(join(root, 'html/whats-new.html'), renderWhatsNew(read('CHANGELOG.md'), version));
  console.log(`Wrote html/whats-new.html (${version})`);
}
