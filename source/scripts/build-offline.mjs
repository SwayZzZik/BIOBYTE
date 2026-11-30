import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { URL, fileURLToPath } from 'node:url'
import { join } from 'node:path'

const directory = fileURLToPath(new URL('../dist/', import.meta.url))
const assets = await readdir(join(directory, 'assets'))
const names = [
  'index.html', 'brand.svg', 'biolab.webp', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  ...assets.map((name) => 'assets/' + name),
].sort()
const content = createHash('sha256')
for (const name of names) content.update(name).update(await readFile(join(directory, name)))
const template = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8')
const source = 'const names = ' + JSON.stringify(names) + '\nconst version = ' + JSON.stringify(content.digest('hex').slice(0, 16)) + '\n' + template
await writeFile(join(directory, 'sw.js'), source)
