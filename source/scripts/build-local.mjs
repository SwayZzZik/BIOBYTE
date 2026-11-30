import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'

const template = await readFile(new URL('../index.html', import.meta.url), 'utf8')
const output = new URL('../dist-local/', import.meta.url)
const assets = new URL('assets/', output)
await mkdir(assets, { recursive: true })
await Promise.all(['biobyte.css', 'biobyte.js'].map((name) =>
  rename(new URL(name, output), new URL(name, assets))))

const html = template
  .replace('    <link rel="manifest" href="./manifest.webmanifest" />\n', '')
  .replace('</head>', '  <link rel="stylesheet" href="./assets/biobyte.css" />\n  </head>')
  .replace('<script type="module" src="/src/main.tsx"></script>', '<script src="./assets/biobyte.js" defer></script>')

await Promise.all([
  writeFile(new URL('index.html', output), html),
  writeFile(new URL('dev.html', output), html
    .replace('<html lang="uk">', '<html lang="uk" data-mode="dev">')
    .replace('<title>BIOBYTE — Код життя</title>', '<title>BIOBYTE — Дев Мод</title>')),
])
