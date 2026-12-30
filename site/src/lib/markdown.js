// Obsidian md → HTML。只讀取筆記，不修改原檔。
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkBreaks from 'remark-breaks'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeStringify from 'rehype-stringify'
import { SKIP, visit } from 'unist-util-visit'
import katex from 'katex'
import { createCssVariablesTheme, createHighlighter } from 'shiki'
import { warn } from './warn.js'

const highlighter = await createHighlighter({
  langs: ['python', 'bash', 'powershell', 'yaml', 'toml', 'json', 'javascript', 'html', 'css', 'sql', 'cpp'],
  themes: [createCssVariablesTheme({ name: 'site', variablePrefix: '--code-' })],
})

const CALLOUTS = {
  note: '筆記', info: '資訊', tip: '提示', hint: '提示', warning: '注意', important: '重要', question: '思考',
  help: '思考', check: '檢核', success: '重點', example: '範例', quote: '', memory: '圖像記憶',
}

// ---------- 前處理：Obsidian 專有語法 ----------

const width = (space) => [...space].reduce((w, c) => (c === '\t' ? w + 4 - (w % 4) : w + 1), 0)

// Obsidian 允許 $$…$$ 寫在同一行，標準解析器只認獨立成行的 $$
function splitMath(text) {
  let fence = null
  let math = false
  const out = []
  for (const line of text.split('\n')) {
    const prefix = line.match(/^[\s>]*/)[0]
    const body = line.slice(prefix.length)
    const mark = body.match(/^(`{3,}|~{3,})/)?.[1]
    if (!math && mark) {
      if (!fence) fence = mark
      else if (mark[0] === fence[0] && mark.length >= fence.length && body.trim() === mark) fence = null
      out.push(line)
      continue
    }
    const s = body.trimEnd()
    if (fence) out.push(line)
    else if (!math && s.startsWith('$$')) {
      const rest = s.slice(2)
      if (!rest) { math = true; out.push(line) }
      else if (rest.endsWith('$$')) out.push(`${prefix}$$`, prefix + rest.slice(0, -2), `${prefix}$$`)
      else if (rest.includes('$$')) out.push(line)
      else { math = true; out.push(`${prefix}$$`, prefix + rest) }
    } else if (math && s.endsWith('$$')) {
      if (s !== '$$') out.push(prefix + s.slice(0, -2))
      out.push(`${prefix}$$`)
      math = false
    } else out.push(line)
  }
  if (fence || math) {
    warn(`${fence ? '程式碼區塊' : '公式'}沒有結尾，先補在文末`)
    out.push(fence ?? '$$')
  }
  return out.join('\n')
}

// 清單裡的公式若沒有縮排，而後面的文字仍屬於清單，就讓公式沿用清單的縮排
function indentMath(text) {
  const lines = text.split('\n')
  const isMark = (i) => /^\$\$\s*$/.test(lines[i] ?? '')
  const skipBlank = (i) => { while (i < lines.length && !lines[i].trim()) i++; return i }
  const mathEnd = (i) => { i++; while (i < lines.length && !isMark(i)) i++; return i }
  let code = false
  let item = 0
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^[\s>]*(`{3,}|~{3,})/.test(line)) { code = !code; continue }
    if (code) continue
    if (isMark(i)) {
      const end = mathEnd(i)
      let next = skipBlank(end + 1)
      while (isMark(next)) next = skipBlank(mathEnd(next) + 1)
      if (item && width((lines[next] ?? '').match(/^\s*/)[0]) >= 4) {
        for (let k = i; k <= end; k++) lines[k] = ' '.repeat(item) + lines[k].trim()
      }
      i = end
      continue
    }
    const bullet = line.match(/^(\s*)([-*+]|\d+\.)(\s+)/)
    if (bullet) item = width(bullet[1]) + bullet[2].length + 1
    else if (/^\S/.test(line)) item = 0
  }
  return lines.join('\n')
}

// 套用 fn 到程式碼區塊與獨立公式以外的每一行
function eachTextLine(text, fn) {
  let fence = false
  let math = false
  return text.split('\n').map((line) => {
    if (!math && /^[\s>]*(`{3,}|~{3,})/.test(line)) { fence = !fence; return line }
    if (!fence && /^[\s>]*\$\$\s*$/.test(line)) { math = !math; return line }
    return fence || math ? line : fn(line)
  }).join('\n')
}

const INLINE = /(`+[^`]*`+)|(\$\$.+?\$\$|\$[^$\n]+\$)|(!?)\[\[([^\]\n]+)\]\]|==(?=\S)([^=\n]*?\S)==/g

function obsidianInline(line) {
  return line.replace(INLINE, (all, code, math, embed, link, mark) => {
    if (code || math) return all
    if (mark) return `<mark>${mark}</mark>`
    const [target, ...label] = link.split(/\\?\|/)
    if (embed) return `![${label.join('|')}](embed:${encodeURIComponent(target.trim())})`
    const text = label.join('|') || target.replace(/^#/, '').replaceAll('#', ' › ')
    return `[${text}](wiki:${encodeURIComponent(target.trim())})`
  })
}

// 文字下一行直接接 --- 時當成分隔線，不要把上一行變成標題
function separateRules(text) {
  let before = ''
  return eachTextLine(text, (line) => {
    const rule = /^ {0,3}(-{3,}|={3,})\s*$/.test(line) && before.trim()
    before = line
    return rule ? `\n${line}` : line
  })
}

export const prepare = (text) => eachTextLine(separateRules(indentMath(splitMath(text))), obsidianInline)

// ---------- 標題 ----------

const plain = (raw) => raw.replace(/!?\[\[([^\]]+)\]\]/g, (_, l) => l.split(/\\?\|/).at(-1))
// 比對標題時只看文字和數字，因為 Obsidian 會省略 ^、| 等符號
export const headingKey = (raw) => plain(raw).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

export function readHeadings(text) {
  const used = new Map()
  const found = []
  eachTextLine(splitMath(text), (line) => {
    const match = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (match) {
      const label = plain(match[2]).trim()
      const slug = label.replace(/\\\w+/g, '').replace(/[^\p{L}\p{N}.]+/gu, '-').replace(/^-|-$/g, '') || 's'
      const n = (used.get(slug) ?? 0) + 1
      used.set(slug, n)
      found.push({ depth: match[1].length, label, key: headingKey(match[2]), id: n > 1 ? `${slug}-${n}` : slug })
    }
    return line
  })
  return found
}

const SYMBOLS = { ge: '≥', geq: '≥', le: '≤', leq: '≤', ne: '≠', times: '×', cdot: '·', in: '∈', to: '→', approx: '≈', sum: 'Σ', pm: '±', infty: '∞', ldots: '…', dots: '…', quad: ' ' }
// 搜尋用的純文字：依標題切段 → [標題, 錨點, 內文]
export function searchSections(source, headings) {
  const index = [...headings]
  const sections = [['', '', []]]
  let fence = false
  let math = false
  for (const line of splitMath(source).split('\n')) {
    if (!math && /^[\s>]*(`{3,}|~{3,})/.test(line)) { fence = !fence; continue }
    if (fence) { sections.at(-1)[2].push(line.replace(/^[\s>]+/, '')); continue }
    if (/^[\s>]*\$\$\s*$/.test(line)) { math = !math; continue }
    if (math || /^[\s>]*(---+|\|[\s:|-]+\|)\s*$/.test(line)) continue
    if (/^#{1,6}\s+\S/.test(line)) {
      const heading = index.shift()
      // 只有第一層標題的頁首併入開頭
      if (heading.depth > 1) sections.push([heading.label.replace(/[`*$]/g, ''), heading.id, []])
      continue
    }
    // 影片時間與自我檢核不列入
    if (/^[\s>]*- (\[.\]|\d+:\d\d)/.test(line)) continue
    const clean = plain(line.replace(/!\[\[[^\]]*\]\]/g, ''))
      .replace(/^[\s>]*(\[!\w+\][-+]?\s*)?((?:[-*+]|\d+\.)\s+)?/, '')
      .replace(/<[a-z/][^>]*>/gi, ' ').replace(/\*\*|==|`/g, '')
      .replace(/\$([^$]+)\$/g, (_, m) => m.replace(/\\(?:mathbfit|mathbf|mathrm|text|hat|bar|vec|left|right|lVert|rVert)\b\s*/g, '').replace(/\\([a-zA-Z]+)/g, (_, name) => SYMBOLS[name] ?? name).replace(/[{}]/g, ''))
      .replace(/\\?\|/g, ' ').replace(/\s+/g, ' ').trim()
    if (clean && !/^(逐行講解|自我檢核|官方資訊)$/.test(clean)) sections.at(-1)[2].push(clean)
  }
  if (index.length) throw new Error(`搜尋索引少了標題：${index[0].label}`)
  return sections.map(([label, id, lines]) => [label, id, lines.join(' ').replace(/\s+/g, ' ')]).filter(([label, , body]) => label || body)
}

const escape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
// 大綱裡的標題：保留公式和程式碼字樣，拿掉粗體符號
export const labelHtml = (label) => label.split(/(\$[^$]+\$|`[^`]+`)/).map((part) => {
  if (/^\$.+\$$/.test(part)) return mathHtml(part.slice(1, -1), false)
  if (/^`.+`$/.test(part)) return `<code>${escape(part.slice(1, -1))}</code>`
  return escape(part.replaceAll('**', ''))
}).join('')

// ---------- 轉換 ----------

const isParagraph = (node) => node?.tagName === 'p'
const isBlank = (node) => node.type === 'text' && !node.value.trim()
const el = (tagName, properties, children = []) => ({ type: 'element', tagName, properties, children })
const text = (value) => ({ type: 'text', value })
const textOf = (node) => node.value ?? (node.children ?? []).map(textOf).join('')
// 整段只有圖片，或圖片加上斜體圖說
const isPicture = (node) => isParagraph(node) && node.children.some((c) => c.tagName === 'img') &&
  node.children.every((c) => ['img', 'br', 'em'].includes(c.tagName) || isBlank(c))

export function mathHtml(value, displayMode) {
  const options = { displayMode, strict: false, macros: { '\\mathbfit': '\\boldsymbol' } }
  try {
    return katex.renderToString(value, { ...options, throwOnError: true })
  } catch (error) {
    warn(`公式有誤：${value.trim()}（${error.message}）`)
    return katex.renderToString(value, { ...options, throwOnError: false })
  }
}

function codeBlock(node) {
  const code = node.children[0]
  const lang = (code.properties.className ?? []).join(' ').match(/language-(\S+)/)?.[1]
  const source = textOf(code).replace(/\n$/, '')
  if (lang === 'mermaid') return el('pre', { className: ['mermaid'] }, [text(source)])
  if (!highlighter.getLoadedLanguages().includes(lang)) return el('pre', { className: ['output'], tabIndex: 0 }, [el('code', {}, [text(source)])])
  const pre = highlighter.codeToHast(source, { lang, theme: 'site' }).children[0]
  return el('div', { className: ['code'] }, [
    el('pre', { tabIndex: 0 }, pre.children),
    el('button', { type: 'button', className: ['copy'] }, [text('複製')]),
  ])
}

// 測驗題目裡的程式碼：只上色，不加複製按鈕
export function codeHtml(source, lang) {
  const { children } = highlighter.codeToHast(source, { lang, theme: 'site' }).children[0]
  return unified().use(rehypeStringify).stringify({ type: 'root', children: [el('div', { className: ['code'] }, [el('pre', { tabIndex: 0 }, children)])] })
}

// > [!type]± 標題 → 提示框；有 ± 的可以收合
function callout(node) {
  const first = node.children.find((c) => !isBlank(c))
  if (!isParagraph(first) || first.children[0]?.type !== 'text') return null
  const match = first.children[0].value.match(/^\s*\[!(\w+)\]([-+]?)\s*/)
  if (!match) return null
  const kind = match[1].toLowerCase()
  // 沒有列出的類型，用類型名稱當標題
  const label = CALLOUTS[kind] ?? match[1]
  const cut = first.children.findIndex((c) => c.tagName === 'br')
  const title = first.children.slice(0, cut < 0 ? undefined : cut)
  title[0] = text(title[0].value.slice(match[0].length))
  if (!title.some((c) => !isBlank(c))) title.splice(0, title.length, ...(label ? [text(label)] : []))
  const rest = cut < 0 ? [] : first.children.slice(cut + 1)
  while (rest.length && isBlank(rest[0])) rest.shift()
  const body = node.children.flatMap((c) => (c === first ? (rest.length ? [el('p', {}, rest)] : []) : [c]))
  const className = ['callout', kind]
  if (match[2]) {
    return el('details', { className, open: match[2] === '+' }, [
      el('summary', {}, title), el('div', { className: ['callout-body'] }, body),
    ])
  }
  return el('div', { className }, [...(title.length ? [el('p', { className: ['callout-title'] }, title)] : []), ...body])
}

// 由內往外處理，巢狀的提示框才會完整
function wrap(node) {
  node.children = node.children?.map((child) => {
    wrap(child)
    if (child.tagName === 'blockquote') return callout(child) ?? child
    if (child.tagName === 'table') return el('div', { className: ['table'], tabIndex: 0 }, [child])
    return child
  })
}

// 連續的圖像記憶卡排成格狀
function groupCards(root) {
  root.children = root.children.reduce((out, node) => {
    if (!hasClass(node, 'memory')) return [...out, node]
    // 圖排在標題前面
    node.children = [...node.children.filter(isPicture), ...node.children.filter((c) => !isPicture(c))]
    if (hasClass(out.at(-1) ?? {}, 'cards')) out.at(-1).children.push(node)
    else out.push(el('div', { className: ['cards'] }, [node]))
    return out
  }, [])
}

const isCallout = (node, title) => (node.properties?.className ?? []).includes('callout') &&
  textOf(node.children[0]).trim() === title

function takeChapters(root) {
  const at = root.children.findIndex((n) => isCallout(n, '官方資訊'))
  if (at < 0) return []
  const items = textOf(root.children[at]).split('\n').map((l) => l.trim()).filter((l) => l && l !== '官方資訊')
  const chapters = items.map((l) => l.match(/^((?:\d+:)?\d+:\d\d)\s*(.*)$/))
  if (chapters.some((c) => !c)) return []
  root.children.splice(at, 1)
  return chapters.map(([, time, title]) => ({
    time, title, seconds: time.split(':').reduce((sum, part) => sum * 60 + Number(part), 0),
  }))
}

const hasClass = (node, name) => (node.properties?.className ?? []).includes(name)
const isNarrowTable = (node) => {
  if (!hasClass(node, 'table')) return false
  let columns = 0
  visit(node, { tagName: 'th' }, () => { columns++ })
  return columns <= 3
}

// 提示框後面緊接著同一段的圖（或沒有講解的畫圖程式碼＋圖）時，圖排到提示框前面。
// 提示框上方是輸出時不動：它多半在解讀那段輸出
function picturesFirst(nodes) {
  const out = [...nodes]
  const isNote = (node) => hasClass(node, 'callout') && !isCallout(node, '逐行講解')
  for (let i = 1; i < out.length; i++) {
    if (!isNote(out[i]) || isNote(out[i - 1])) continue
    if (!hasClass(out[i - 1], 'code') && !isPicture(out[i - 1]) && !isCallout(out[i - 1], '逐行講解')) continue
    let from = i
    while (out[from] && isNote(out[from])) from++
    let to = from
    while (out[to] && hasClass(out[to], 'code')) to++
    if (!out[to] || !isPicture(out[to])) continue
    while (out[to] && isPicture(out[to])) to++
    if (out[to] && isCallout(out[to], '逐行講解')) continue
    const moved = out.splice(from, to - from)
    out.splice(i, 0, ...moved)
    i += moved.length
  }
  return out
}

// 實作分頁：程式碼、輸出和圖放左側，說明文字和逐行講解放右側；其他提示框與寬表格維持滿版。
// 連續幾組包成一個 .pairs，程式碼自成一欄，講解展開時不會推動它
function codeRows(nodes) {
  const out = []
  let before = []
  let code = []
  let after = []
  const close = () => {
    if (code.length) {
      if (!hasClass(out.at(-1) ?? {}, 'pairs')) out.push(el('div', { className: ['pairs'] }, []))
      // 講解要排在程式碼前面，浮動到右側時才會和程式碼頂端對齊
      out.at(-1).children.push(el('div', { className: ['pair'] }, [
        ...(before.length ? [el('div', { className: ['pair-text'] }, before)] : []),
        ...after, el('div', { className: ['pair-code'] }, code),
      ]))
    } else out.push(...before)
    before = []
    code = []
    after = []
  }
  for (const node of nodes) {
    const picture = isPicture(node)
    if (hasClass(node, 'code') || picture || (code.length && (hasClass(node, 'output') || isNarrowTable(node)))) {
      // 講解之後又出現程式碼：另起一列；只有圖的話，是同一段的輸出
      if (after.length && !picture) close()
      // 右欄放不下的大圖，點一下在新分頁看原尺寸
      if (picture) {
        node.children = node.children.map((c) => (c.tagName === 'img' && c.properties.width > 560
          ? el('a', { href: c.properties.src, target: '_blank', className: ['zoom'], title: '看原尺寸' }, [c]) : c))
      }
      code.push(node)
    } else if (code.length && isCallout(node, '逐行講解')) after.push(node)
    else if (['p', 'ul', 'ol'].includes(node.tagName) || hasClass(node, 'formula')) {
      if (code.length) close()
      before.push(node)
    } else { close(); out.push(node) }
  }
  close()
  return out
}

const isHeading = (node) => /^h[1-6]$/.test(node?.tagName ?? '')

/**
 * @param {string} source 去掉 frontmatter 的筆記
 * @param {object} options resolve(target) → {href} 或 null；asset(name) → 網址，找不到是 undefined；imageSize(name) → [寬, 高]，不知道是空陣列；sideBySide：程式碼放左側、講解放右側；excerpts：標題 → 右側摘錄
 */
export function render(source, { headings, resolve, asset, imageSize, sideBySide = false, excerpts = new Map() }) {
  const index = [...headings]
  const parser = unified().use(remarkParse).use(remarkGfm, { singleTilde: false }).use(remarkMath).use(remarkBreaks)
    .use(remarkRehype, { allowDangerousHtml: true }).use(rehypeRaw)
  const root = parser.runSync(parser.parse(prepare(source)))
  root.children = root.children.filter((n) => !isBlank(n))

  visit(root, 'element', (node, i, parent) => {
    const classes = node.properties.className ?? []
    if (node.tagName === 'code' && classes.includes('math-inline')) {
      parent.children[i] = { type: 'raw', value: mathHtml(textOf(node), false) }
      return SKIP
    }
    if (node.tagName === 'pre') {
      const display = (node.children[0]?.properties?.className ?? []).includes('math-display')
      parent.children[i] = display
        ? el('div', { className: ['formula'], tabIndex: 0 }, [{ type: 'raw', value: mathHtml(textOf(node), true) }])
        : codeBlock(node)
      return SKIP
    }
    if (node.tagName === 'a') {
      const href = node.properties.href ?? ''
      if (href.startsWith('wiki:')) {
        const link = resolve(decodeURIComponent(href.slice(5)))
        if (link) node.properties = { href: link.href, className: ['wiki'] }
        else { node.tagName = 'span'; node.properties = {} }
      } else if (/^[^:#]+\.md(#.*)?$/.test(href)) {
        const link = resolve(decodeURIComponent(href).replace(/^.*\//, '').replace(/\.md(?=#|$)/, ''))
        if (link) node.properties = { href: link.href, className: ['wiki'] }
        else { node.tagName = 'span'; node.properties = {} }
      } else if (/^https?:/.test(href)) Object.assign(node.properties, { target: '_blank', rel: 'noopener' })
    }
    if (node.tagName === 'img' && !/^(https?|data):/.test(node.properties.src ?? '')) {
      const target = decodeURIComponent((node.properties.src ?? '').replace(/^embed:/, ''))
      const file = target.split('/').at(-1)
      const src = asset(file)
      if (!src) {
        // ![[筆記]] 改成連結；真的找不到的圖片，顯示檔名
        const link = /\.\w{2,4}$/.test(file) ? warn(`找不到圖片 ${file}`) : resolve(target)
        parent.children[i] = link ? el('a', { href: link.href, className: ['wiki'] }, [text(target)]) : text(`（找不到圖片：${file}）`)
        return SKIP
      }
      // ![[圖.png|替代文字|寬度]]：兩者都可以省略
      const labels = (node.properties.alt ?? '').split('|')
      const wanted = /^\d+$/.test(labels.at(-1)) ? Number(labels.pop()) : undefined
      // 先寫好尺寸，圖片載入時頁面才不會跳動
      const [w, h] = imageSize(file)
      const width = wanted || w
      node.properties = {
        src, alt: labels.join('|'), width, height: w && Math.round((h * width) / w), loading: 'lazy',
      }
    }
    if (node.tagName === 'iframe' && !/^https?:/.test(node.properties.src)) node.properties.src = asset(node.properties.src.split('/').at(-1))
    if (node.tagName === 'input' && node.properties.type === 'checkbox') delete node.properties.disabled
  })
  wrap(root)
  groupCards(root)

  for (const node of root.children.filter(isHeading)) {
    const heading = index.shift()
    if (Number(node.tagName[1]) !== heading?.depth) throw new Error(`標題對不上：${textOf(node)}／${heading?.label}`)
    node.properties = { id: heading.id }
    // 標題本身是連結時，加上「展開」按鈕，內容在瀏覽器載入
    const link = node.children.find((c) => c.properties?.className?.includes('wiki'))
    if (link) node.children.push(el('button', { type: 'button', className: ['expand'], ariaExpanded: 'false', dataHref: link.properties.href }, [text('展開')]))
  }
  if (index.length) throw new Error(`少了標題：${index[0].label}`)

  const chapters = takeChapters(root)
  const h1 = root.children.findIndex((n) => n.tagName === 'h1')
  if (h1 >= 0) root.children.splice(h1, 1)
  // 小節之間已有間隔線，不需要緊鄰標題的 ---
  root.children = root.children.filter((n, i, all) => n.tagName !== 'hr' || (i > 0 && all[i + 1] && !isHeading(all[i + 1])))

  // 依標題切段：有摘錄的小節，把摘錄放在右側
  const parts = []
  for (const node of root.children) {
    const last = parts.at(-1)
    // 有摘錄的標題底下若只有更小的標題，就把它們一起放進來
    const nested = isHeading(node) && last?.length && excerpts.has(last[0].properties.id) &&
      node.tagName > last[0].tagName && (last.length === 1 || last.nested)
    if (nested) last.nested = true
    else if (isHeading(node) || !last) parts.push([])
    parts.at(-1).push(node)
  }
  root.children = parts.flatMap((part) => {
    const paired = sideBySide ? codeRows(picturesFirst(part)) : part
    const excerpt = isHeading(part[0]) && excerpts.get(part[0].properties.id)
    if (!excerpt) return paired
    excerpts.delete(part[0].properties.id)
    const code = excerpt.blocks.map((source) => codeBlock(el('pre', {}, [el('code', { className: ['language-python'] }, [text(source)])])))
    const [head, ...body] = paired
    if (!body.length) return paired
    const wide = body.some((n) => n.properties.className?.includes('table'))
    return [head, el('div', { className: ['with-excerpt', wide ? 'stacked' : 'beside'] }, [
      el('div', { className: ['excerpt-text'] }, body),
      el('aside', { className: ['excerpt'], ariaLabel: '程式碼摘錄' }, [
        ...code, el('p', {}, [el('a', { href: excerpt.href }, [text(`完整實作：${excerpt.label}`)])]),
      ]),
    ])]
  })
  return { html: unified().use(rehypeStringify, { allowDangerousHtml: true }).stringify(root), chapters }
}
