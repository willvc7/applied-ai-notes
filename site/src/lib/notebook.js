// 由實作筆記產生 Jupyter notebook：保留標題與程式碼，講解留在網站
import { REPO, SITE } from '../data/courses.js'
import { about, warn } from './warn.js'
import { headingKey } from './markdown.js'
import { href, units } from './notes.js'

// 用到 scikit-learn 的筆記以這個版本為準；已經夠新時不會重裝
const SKLEARN = '# 需要 scikit-learn 1.10 以上\n%pip install -q "scikit-learn>=1.10"'
// 圖上要顯示中文的筆記，先在 Colab 裝好字型；其他環境會略過
const COLAB_FONT = `# Colab 沒有中文字型，先安裝；其他環境會略過
import logging
import sys
if 'google.colab' in sys.modules:
    !apt-get -qq install fonts-noto-cjk
    from matplotlib import font_manager
    font_manager.fontManager.addfont('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc')
    logging.getLogger('matplotlib.font_manager').setLevel(logging.ERROR)  # 不顯示找不到字型的警告`
// 沒有寫 import 就用到時，自動補上
const ALIASES = { np: 'import numpy as np', plt: 'import matplotlib.pyplot as plt', pd: 'import pandas as pd' }

export const notebookFile = (unit) => `${unit.code.name.match(/^[\d.]+/)[0]}.ipynb`
export const hasNotebook = (unit) => Boolean(unit.code) && !unit.practice && /^```python/m.test(unit.code.body)
// CI 會把產生的檔案放到 notebooks 分支，Colab 從那裡開啟
export const colabUrl = (unit) => `https://colab.research.google.com/github/${REPO}/blob/notebooks/${unit.course.id}/${notebookFile(unit)}`

// 依序列出標題與 python 程式碼；提示框裡的程式碼是補充，不列入
function parse(note) {
  const items = []
  let fence = null
  for (const line of note.body.split('\n')) {
    if (fence) {
      if (!line.startsWith('```')) fence.lines.push(line)
      else {
        if (fence.python) items.push({ code: fence.lines.join('\n').trimEnd() })
        fence = null
      }
      continue
    }
    if (line.startsWith('```')) { fence = { python: /^```python/.test(line), lines: [] }; continue }
    const heading = line.match(/^(#{1,6})\s+(.+?)\s*$/)
    if (!heading) continue
    const link = heading[2].match(/^\[\[([^\]#|]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]$/)
    items.push({ depth: heading[1].length, label: link ? link[3] ?? link[1] : heading[2], link: link && { name: link[1].trim(), section: link[2]?.split('#').at(-1) } })
  }
  return items
}

function sectionOf(items, title) {
  const from = items.findIndex((i) => i.label && headingKey(i.label) === headingKey(title))
  if (from < 0) return []
  const length = items.slice(from + 1).findIndex((i) => i.depth <= items[from].depth)
  return items.slice(from + 1, length < 0 ? undefined : from + 1 + length)
}

// 標題連到別篇的某一節時，把那一節的程式碼帶進來
function expand(items, codes, seen = []) {
  return items.flatMap((item) => {
    const source = item.link?.section && codes.get(item.link.name)
    const id = source && `${item.link.name}#${item.link.section}`
    if (!source || seen.includes(id)) return [item]
    const section = sectionOf(parse(source.code), item.link.section)
    if (!section.some((i) => i.code)) warn(`notebook 帶不到程式碼：${id}`)
    return [{ ...item, from: source }, ...expand(section.filter((i) => i.code || i.link), codes, [...seen, id])]
  })
}

// 沒定義就呼叫的函式，到標題連到的筆記裡找定義
function functionsOf(note) {
  return parse(note).filter((i) => i.code).flatMap(({ code }) => code.split(/\n(?=\S)/))
    .filter((part) => part.startsWith('def ')).map((part) => [part.match(/^def (\w+)/)[1], part.trimEnd()])
}
function linkedNotes(note, codes, found = []) {
  for (const { link } of parse(note)) {
    const unit = link && codes.get(link.name)
    if (!unit || found.includes(unit)) continue
    found.push(unit)
    linkedNotes(unit.code, codes, found)
  }
  return found
}
function addHelpers(items, note, codes) {
  const library = new Map()
  for (const unit of linkedNotes(note, codes)) for (const [name, code] of functionsOf(unit.code)) if (!library.has(name)) library.set(name, { code, unit })
  const defined = new Set()
  const withHelpers = (item) => {
    if (!item.code) return [item]
    for (const [, name] of item.code.matchAll(/^def (\w+)/gm)) defined.add(name)
    const helpers = [...library].filter(([name]) => !defined.has(name) && new RegExp(`(?<![\\w.])${name}\\(`).test(item.code))
    return [...helpers.flatMap(([, { code, unit }]) => withHelpers({ code: `# 函式來自 ${unit.code.name}\n${code}` })), item]
  }
  return items.flatMap(withHelpers)
}

function missingImports(items) {
  const all = items.filter((i) => i.code).map((i) => i.code).join('\n').split('\n').map((line) => line.replace(/#.*$/, ''))
  return Object.entries(ALIASES).filter(([alias, line]) => {
    const used = all.findIndex((l) => new RegExp(`(?<![\\w.])${alias}\\.`).test(l))
    const imported = all.findIndex((l) => l.trim().startsWith(line))
    return used >= 0 && (imported < 0 || imported > used)
  }).map(([, line]) => line)
}

// 底下沒有程式碼的標題不留（自我檢核、速查表連結等）
function dropEmptyHeadings(items) {
  return items.filter((item, i) => {
    if (item.code) return true
    const next = items.slice(i + 1)
    const end = next.findIndex((n) => n.depth <= item.depth)
    return next.slice(0, end < 0 ? undefined : end).some((n) => n.code)
  })
}

export function notebook(unit, site) {
  const note = unit.code
  about(note.name)
  const page = (u) => new URL(href(u, 'code'), site).href
  const codes = new Map(units(unit.course).filter((u) => u.code && !u.practice).map((u) => [u.code.name, u]))
  const items = dropEmptyHeadings(addHelpers(expand(parse(note).filter((i) => i.depth !== 1), codes), note, codes))
  const markdown = (text) => ({ cell_type: 'markdown', metadata: {}, source: lines(text) })
  const code = (text) => ({ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source: lines(text) })
  const lines = (text) => text.split(/(?<=\n)/)
  const imports = missingImports(items)
  const uses = (pattern) => items.some((i) => i.code && pattern.test(i.code))
  const intro = [
    `# ${note.name}`,
    `說明、輸出與圖表解釋：[${SITE}](${page(unit)})${note.video ? `　課程影片：[YouTube](${note.video})` : ''}`,
    note.runtime && `> 全部執行約需 **${note.runtime}**，部分儲存格會停留數分鐘沒有輸出，屬正常現象。`,
  ].filter(Boolean).join('\n\n')
  return {
    cells: [
      markdown(intro),
      ...(uses(/^\s*(?:from|import) sklearn\b/m) ? [code(SKLEARN)] : []),
      ...(uses(/Noto Sans CJK/) ? [code(COLAB_FONT)] : []),
      ...(imports.length ? [code(imports.join('\n'))] : []),
      ...items.map((item) => item.code
        ? code(item.code)
        : markdown(`${'#'.repeat(item.depth)} ${item.label}${item.from ? `\n\n程式碼來自 [${item.from.code.name}](${page(item.from)})` : ''}`)),
    ],
    metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' }, language_info: { name: 'python' } },
    nbformat: 4,
    nbformat_minor: 4,
  }
}
