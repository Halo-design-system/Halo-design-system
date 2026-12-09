// GitHub Pages serves 404.html for unknown paths, so deep links like /components/button load the app
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

copyFileSync('dist/index.html', 'dist/404.html');

// The frames (an example app's screen, or a block, shown on its own inside the site) are loaded in iframes. Through
// 404.html they still draw, but with a "not found" status, so each gets a real file: the app with a noindex tag.
const shell = readFileSync('dist/index.html', 'utf8').replace('</head>', '    <meta name="robots" content="noindex" />\n  </head>');
const write = (path) => {
  const file = join('dist', `${path}.html`);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, shell);
};

let count = 0;
// Every screen of every example app, read from each app's index.ts: `{ id: 'overview', name: ... }`
for (const app of readdirSync('src/live', { withFileTypes: true })) {
  if (!app.isDirectory() || app.name === 'shared') continue;
  const index = readdirSync(join('src/live', app.name)).find((f) => /^index\.tsx?$/.test(f));
  if (!index) continue;
  const source = readFileSync(join('src/live', app.name, index), 'utf8');
  for (const [, screen] of source.matchAll(/\{ id: '([^']+)', name:/g)) {
    write(`app-frame/${app.name}/${screen}`);
    count++;
  }
}
// Every block, named like the registry does: the file name without its number and extension
for (const file of readdirSync('src/blocks')) {
  if (!file.endsWith('.tsx')) continue;
  write(`block-frame/${file.replace(/^\d+-|\.tsx$/g, '')}`);
  count++;
}
console.log(`Frames: ${count} pages`);
