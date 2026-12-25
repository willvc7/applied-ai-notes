// 檢查 dist 裡的站內連結、圖片、錨點都存在。先執行 npm run build
import fs from 'node:fs'
import path from 'node:path'
import config from '../astro.config.mjs'

const BASE = config.base
const dist = path.resolve('dist')
const files = new Set(fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
  .map((f) => path.relative(dist, path.join(f.parentPath, f.name)).replaceAll('\\', '/')))
const pages = [...files].filter((f) => f.endsWith('index.html'))
const html = new Map(pages.map((f) => [f, fs.readFileSync(path.join(dist, f), 'utf8')]))
const ids = new Map(pages.map((f) => [f, new Set([...html.get(f).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1].replaceAll('&amp;', '&')))]))
const bad = new Set()
let count = 0

function check(from, link) {
  if (/^(https?:|data:|mailto:)/.test(link)) return
  count++
  const [url, hash] = link.replaceAll('&#38;', '&').replaceAll('&amp;', '&').split('#')
  let file = from
  if (url) {
    if (!`${url}/`.startsWith(`${BASE}/`)) { bad.add(`${from} → ${link}（缺少 ${BASE}）`); return }
    const target = decodeURIComponent(url.slice(BASE.length + 1))
    file = files.has(target) ? target : path.posix.join(target, 'index.html')
    if (!files.has(file)) { bad.add(`${from} → ${link}（找不到頁面）`); return }
  }
  if (hash && !ids.get(file)?.has(decodeURIComponent(hash))) bad.add(`${from} → ${link}（找不到標題）`)
}

for (const [file, text] of html) {
  const body = text.replace(/<script[\s\S]*?<\/script>/g, (s) => s.slice(0, s.indexOf('>') + 1))
  for (const [, link] of body.matchAll(/\s(?:href|src|data-href)="([^"]*)"/g)) check(file, link)
}
for (const page of JSON.parse(fs.readFileSync(path.join(dist, 'search.json'), 'utf8'))) {
  for (const [, id] of page.sections) check('search.json', page.href + (id ? `#${encodeURIComponent(id)}` : ''))
}
console.log(`${pages.length} 頁、${count} 個站內連結，${bad.size} 個有問題`)
for (const line of bad) console.log(line)
process.exit(bad.size ? 1 : 0)
