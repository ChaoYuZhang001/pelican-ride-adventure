import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { buildSync } from 'esbuild'
const dev = process.argv.includes('--dev')
const read = (path) => readFileSync(path, 'utf8')
const css = (
  read('src/icons.css') +
  read('src/game.css') +
  read('src/league.css') +
  read('src/islands.css') +
  read('src/eight.css') +
  read('src/solo.css') +
  read('src/language.css') +
  read('src/garage.css') +
  read('src/sharing.css')
).replaceAll(
  /asset\(([^)]+)\)/g,
  (_, file) =>
    'url(data:font/woff2;base64,' +
    readFileSync('assets/' + file + '.woff2').toString('base64') +
    ')',
)
const notices = ['Three', 'Baloo', 'BootIcons', 'Noto', 'Places', 'uqr', 'fflate']
  .map((p) => read('licenses/' + p + '.txt'))
  .join('\n\n')
const js = buildSync({
  entryPoints: ['src/app.js'],
  format: 'iife',
  bundle: true,
  loader: { '.bin': 'base64' },
  minify: !dev,
  write: false,
  legalComments: 'none',
  target: 'es2020',
  charset: 'utf8',
  define: { __DEV__: String(dev) },
}).outputFiles[0].text
const page = read('src/game.html')
  .replace('/*game.css*/', () => css)
  .replace('/*game.js*/', () => js.replace(/<\/script/gi, '<\\/script'))
  .replace('<!--licenses-->', () => '<!--\n' + notices + '\n-->')
writeFileSync(dev ? '.dev.html' : 'index.html', page)
if (!dev) {
  mkdirSync('dist', { recursive: true })
  writeFileSync('dist/index.html', page)
}
console.log(
  'Built ' +
    (dev ? 'development' : 'release') +
    ' single file, ' +
    Math.ceil(Buffer.byteLength(page) / 1024) +
    ' KiB',
)
