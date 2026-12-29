// 從 Obsidian 的資料夾讀出週次、筆記與測驗清單。只讀取，不修改。
import fs from 'node:fs'
import path from 'node:path'
import { COURSES } from '../data/courses.js'
import { about, warn } from './warn.js'
import { headingKey, labelHtml, readHeadings, render, searchSections } from './markdown.js'

// 各課程資料夾裡的位置
const at = (course, ...parts) => path.join(path.resolve('..'), course.dir, ...parts)
const notesDir = (course) => at(course, '筆記')
export const quizFile = (course, title) => at(course, '測驗', `${title}.md`)
const list = (dir, options) => (fs.existsSync(dir) ? fs.readdirSync(dir, options) : [])

// 網站根目錄：本機是空字串，上線後是 /applied-ai-notes
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')
export const courseHome = (course) => `${BASE}/${course.id}/`

export const TABS = [['concept', '觀念', ''], ['code', '實作', '/code'], ['quiz', '測驗', '/quiz']]

const quizTitles = (course) =>
  list(at(course, '測驗')).filter((f) => /^\d.*\.md$/.test(f)).map((f) => f.slice(0, -3))

const numberOf = (title) => title.match(/^[\d.]+/)[0].replace(/\.$/, '')

// 圖片與互動圖：檔名 → 完整路徑。課程裡任何位置的 _Assets 都會讀，包含子資料夾；筆記只用檔名引用，所以檔名不可重複
function readAssets(course) {
  const files = new Map()
  for (const f of list(at(course), { recursive: true, withFileTypes: true })) {
    const file = path.join(f.parentPath, f.name)
    if (!f.isFile() || !path.relative(at(course), f.parentPath).split(path.sep).includes('_Assets')) continue
    if (files.has(f.name)) throw new Error(`圖片檔名重複：${files.get(f.name)}、${file}`)
    files.set(f.name, file)
  }
  return files
}
// 開發時每次重讀，存檔後重新整理就看得到；正式建置每門課只讀一次
const cached = (read) => {
  const cache = new Map()
  return (course) => {
    if (!import.meta.env.PROD) return read(course)
    if (!cache.has(course.id)) cache.set(course.id, read(course))
    return cache.get(course.id)
  }
}
export const assets = cached(readAssets)

const byNumber = (a, b) => a.number.localeCompare(b.number, 'en', { numeric: true })

function readFile(file) {
  const source = fs.readFileSync(file, 'utf8').replace(/\r/g, '')
  const [, front = '', body] = source.match(/^(?:---\n([\s\S]*?)\n---\n)?([\s\S]*)$/)
  const field = (name) => front.match(new RegExp(`^${name}: *(.+)$`, 'm'))?.[1].trim().replace(/^(["'])(.*)\1$/, '$2')
  about(path.basename(file, '.md'))
  return { name: path.basename(file, '.md'), body, description: field('description'), video: field('url'), runtime: field('runtime'), headings: readHeadings(body) }
}

// 練習：檔名有「實作」的是主要練習，同一週的其他筆記是它的附錄；沒有「實作」時，每一篇都是練習
function readPractices(course) {
  const dirOf = (week) => at(course, '練習', week)
  const weeks = list(at(course, '練習')).filter((d) => /^W\d+$/.test(d)).sort((a, b) => a.slice(1) - b.slice(1))
  return weeks.flatMap((dir) => {
   const names = fs.readdirSync(dirOf(dir)).filter((f) => f.endsWith('.md'))
   const isMain = (f) => f.includes('實作') || !names.some((n) => n.includes('實作'))
   const mains = names.filter(isMain)
   const extras = names.filter((f) => !isMain(f))
   // 網址：第一篇是 w3、w3-log，同一週還有的話是 w3-2、w3-log-2
   const slugOf = (base, group, f) => base + (group.indexOf(f) ? `-${group.indexOf(f) + 1}` : '')
   return names.map((f) => {
    const note = readFile(path.join(dirOf(dir), f))
    const appendix = !isMain(f)
    const slug = dir.toLowerCase()
    // 第一行是整篇的簡介，移到頁首顯示
    const [, first, rest] = note.body.match(/^\s*([^\n]*)\n?([\s\S]*)$/)
    const code = appendix || /^[>#`|-]/.test(first) ? note : { ...note, description: note.description ?? first, body: rest }
    return { number: appendix ? slugOf(`${slug}-log`, extras, f) : slugOf(slug, mains, f), title: note.name.replace(/（實作）$/, ''), week: Number(dir.slice(1)), code, practice: true, parent: appendix ? slug : undefined }
   })
  })
}

// 速查頁：技能表是一篇筆記；坑總整理由各篇實作裡標題以「坑」開頭的提示框自動彙整；
// 圖像記憶總覽由各篇觀念裡的 [!memory] 卡片自動彙整
function readGuides(course, units) {
  const parts = ['# 實作坑總整理']
  for (const [group, weeks] of course.groups) {
    const found = units.filter((u) => u.code && !u.parent && weeks[u.week]).map((u) => pitfallsOf(u.code)).filter(Boolean)
    if (found.length) parts.push(`## ${group}`, ...found)
  }
  const body = parts.join('\n\n')
  const cards = cardsOf(course, units)
  const skills = path.join(notesDir(course), '入手技能速查表.md')
  return [
    fs.existsSync(skills) && { number: 'skills', title: '入手技能速查表', concept: readFile(skills), guide: true },
    parts.length > 1 && { number: 'pitfalls', title: '實作坑總整理', concept: { name: '實作坑總整理', body, description: '各篇實作筆記裡的坑，自動彙整在這裡；點標題可以回到原文。', headings: readHeadings(body) }, guide: true },
    cards.includes('[!memory]') && { number: 'memory', title: '圖像記憶總覽', concept: { name: '圖像記憶總覽', body: cards, description: '一個概念一張圖，自動彙整自各篇觀念筆記；先看圖回想，再讀文字核對。', headings: readHeadings(cards) }, guide: true },
  ]
}

function cardsOf(course, units) {
  const parts = ['# 圖像記憶總覽']
  for (const [group, weeks] of course.groups) {
    const found = units.filter((u) => u.concept && weeks[u.week]).flatMap((u) =>
      [...u.concept.body.matchAll(/^>\s?\[!memory\].*(?:\n>.*)*/gm)].map(([card]) => `${card}\n>\n> 出處：[[${u.concept.name}]]`))
    if (found.length) parts.push(`## ${group}`, ...found)
  }
  return parts.join('\n\n')
}

function pitfallsOf(note) {
  const found = []
  let heading = ''
  let fence = false
  let box = null
  for (const line of note.body.split('\n')) {
    if (box && line.startsWith('>')) { box.lines.push(line); continue }
    box = null
    if (/^```/.test(line)) fence = !fence
    if (fence) continue
    const title = line.match(/^#{1,6}\s+(.+?)\s*$/)?.[1]
    if (title) heading = title
    if (/^>\s?\[!\w+\][-+]?\s*坑/.test(line)) found.push(box = { heading, lines: [line] })
  }
  if (!found.length) return ''
  // 同一篇裡的連結（[[#標題]]）離開原文後，要補上筆記名稱
  const boxes = found.map(({ heading: at, lines }) => [
    ...lines,
    ...(at.includes('坑') ? [] : ['>', `> 出處：[[${note.name}#${at}|${at}]]`]),
  ].join('\n').replaceAll('[[#', `[[${note.name}#`))
  const section = found.find((f) => f.heading.includes('坑'))?.heading
  return [`### [[${note.name}${section ? `#${section}` : ''}|${note.name.replace(/（實作）$/, '')}]]`, ...boxes].join('\n\n')
}

// 還沒寫題目的測驗檔先不顯示
const hasQuestions = (course, title) => /^\d+\.\s/m.test(fs.readFileSync(quizFile(course, title), 'utf8'))

// 名稱不符合規則的檔案不會出現在網站，提醒一下
function checkNames(course) {
  about(course.title)
  const dirs = fs.readdirSync(notesDir(course), { withFileTypes: true })
  for (const d of dirs) {
    if (d.isDirectory() && !/^W\d+$/.test(d.name) && d.name !== '_Assets') warn(`「筆記/${d.name}」不會顯示，資料夾要叫 W1、W2…`)
    if (d.isFile() && d.name.endsWith('.md') && d.name !== '入手技能速查表.md') warn(`「筆記/${d.name}」不會顯示，要放進 W1、W2… 資料夾`)
  }
  const names = dirs.filter((d) => d.isDirectory() && /^W\d+$/.test(d.name))
    .flatMap((d) => fs.readdirSync(path.join(notesDir(course), d.name)).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)))
  const used = new Map()
  for (const name of names) {
    if (!/^\d/.test(name)) { warn(`「${name}」不會顯示，檔名要以編號開頭，例如 1.1`); continue }
    if (used.has(numberOf(name))) warn(`編號重複，只會顯示其中一篇：「${used.get(numberOf(name))}」、「${name}」`)
    used.set(numberOf(name), name)
  }
  for (const title of quizTitles(course)) if (!names.includes(title)) warn(`測驗「${title}」找不到同名的筆記`)
}

// 一個單元 = 觀念篇＋實作篇（編號多一個 .1）＋測驗；10.x 只有實作篇
function readUnits(course) {
  const quizzes = new Map(quizTitles(course).filter((t) => hasQuestions(course, t)).map((t) => [numberOf(t), t]))
  checkNames(course)
  const units = []
  for (const dir of fs.readdirSync(notesDir(course)).filter((d) => /^W\d+$/.test(d))) {
    const files = fs.readdirSync(path.join(notesDir(course), dir)).filter((f) => /^\d.*\.md$/.test(f)).map((f) => readFile(path.join(notesDir(course), dir, f)))
    const concepts = files.filter((f) => !f.name.includes('實作'))
    const add = (number, title, concept, code) =>
      units.push({ number, title, week: Number(dir.slice(1)), concept, code, quiz: quizzes.get(number) })
    for (const concept of concepts) {
      const number = numberOf(concept.name)
      add(number, concept.name, concept, files.find((f) => f.name.includes('實作') && numberOf(f.name) === `${number}.1`))
    }
    for (const code of files.filter((f) => f.name.includes('實作') && !concepts.some((c) => `${numberOf(c.name)}.1` === numberOf(f.name)))) {
      add(numberOf(code.name), code.name.replace(/（實作）$/, ''), undefined, code)
    }
  }
  const all = [...units.sort(byNumber), ...readPractices(course)]
  return [...all, ...readGuides(course, all)].filter(Boolean).map((u) => ({ ...u, course }))
}

export const units = cached(readUnits)
export const findCourse = (id) => COURSES.find((c) => c.id === id)
// 給各頁面產生網址用：每門課中符合條件的單元
export const paths = (key, filter) => COURSES.flatMap((course) => units(course).filter(filter).map((u) => ({ params: { course: course.id, [key]: u.number } })))

export const href = (unit, tab) => courseHome(unit.course) + (unit.practice ? `practice/${unit.number}/` : `${unit.number}${TABS.find(([id]) => id === tab)[2]}/`)

export const guides = (course) => units(course).filter((u) => u.guide).map((u) => ({ number: u.number, title: u.title, href: href(u, 'concept') }))

export function navigation(course, tab) {
  const all = units(course)
  return course.groups.map(([label, weeks]) => ({
    label,
    weeks: Object.entries(weeks).map(([week, title]) => ({
      week: Number(week),
      title,
      // 換單元時留在同一種分頁；沒有的話開第一個有內容的分頁
      notes: all.filter((u) => u.week === Number(week) && !u.parent).map((u) => ({
        title: u.title, practice: u.practice, number: u.number, href: href(u, u[tab] ? tab : TABS.find(([id]) => u[id])[0]),
        tabs: u.practice ? [] : TABS.filter(([id]) => u[id]).map(([id, name]) => ({ name, href: href(u, id) })),
      })),
    })),
  }))
}

function findHeading(note, raw) {
  const key = headingKey(raw)
  return note.headings.find((h) => h.key === key)
}

function codeOf(note, title, numbers) {
  const heading = findHeading(note, title)
  if (!heading) return undefined
  const lines = note.body.split('\n')
  let inside = false
  let fence = false
  let block = null
  const blocks = []
  for (const line of lines) {
    if (/^```/.test(line)) {
      if (!fence && inside && /^```python/.test(line)) block = []
      else if (fence && block) { blocks.push(block.join('\n')); block = null }
      fence = !fence
      continue
    }
    if (block) block.push(line)
    if (!fence && /^#{1,6}\s/.test(line)) inside = headingKey(line.replace(/^#+\s+/, '')) === heading.key
  }
  return {
    heading,
    blocks: numbers.map((n) => blocks[n - 1]),
  }
}


// 把 [[筆記#標題]] 換成網址；[[#標題]] 指向 note 自己
// 先找同一門課，再找其他課；連結寫了課程資料夾時，只找那一門
function linker(course, note, self) {
  const pagesOf = (c) => new Map(units(c).flatMap((u) => ['concept', 'code'].filter((t) => u[t]).map((t) => [u[t].name, { note: u[t], href: href(u, t) }])))
  const books = [course, ...COURSES.filter((c) => c !== course)].map((c) => ({ dir: c.dir, pages: pagesOf(c) }))
  const lookup = (name) => {
    const folders = name.split('/')
    const title = folders.pop().trim()
    const named = books.filter((b) => folders.includes(b.dir))
    return (named.length ? named : books).map((b) => b.pages.get(title)).find(Boolean)
  }
  return (target) => {
    const [name, ...sections] = target.split('#')
    const page = name ? lookup(name) : { note, href: self }
    if (!page) { warn(`找不到筆記 ${target}`); return null }
    if (!sections.length) return { href: page.href }
    const heading = findHeading(page.note, sections.at(-1))
    if (!heading) warn(`找不到標題 ${target}`)
    return { href: page.href + (heading ? `#${heading.id}` : '') }
  }
}

// 首頁：index.md 裡各週的「章節摘要」
export function weekSummaries(course) {
  const file = at(course, 'index.md')
  if (!fs.existsSync(file)) return new Map()
  const note = readFile(file)
  const resolve = linker(course, note, courseHome(course))
  about(`${course.title} 首頁`)
  const none = () => { warn('章節摘要不支援圖片'); return undefined }
  return new Map(note.body.split(/^(?=## W\d+_)/m).slice(1).map((part) => {
    const week = Number(part.match(/^## W(\d+)_/)[1])
    const lines = part.split('\n')
    const from = lines.findIndex((l) => /^\s*>\s*\[!info\][-+]?\s*章節摘要/.test(l))
    if (from < 0) return [week, '']
    const box = []
    for (const line of lines.slice(from + 1)) {
      if (!/^\s*>/.test(line)) break
      box.push(line.replace(/^\s*> ?/, ''))
    }
    return [week, render(box.join('\n'), { headings: [], resolve, asset: none, imageSize: () => [] }).html]
  }))
}

// 坑總整理和圖像記憶總覽是各篇的副本，不重複列入
export const searchPages = () => COURSES.flatMap(units).filter((u) => !['pitfalls', 'memory'].includes(u.number)).flatMap((u) => ['concept', 'code'].filter((t) => u[t]).map((t) => ({
  title: u.title,
  course: COURSES.length > 1 ? u.course.title : undefined,
  label: u.practice ? '課堂練習' : u.guide ? '速查' : TABS.find(([id]) => id === t)[1],
  href: href(u, t),
  sections: (about(u[t].name), searchSections(u[t].body, u[t].headings)),
})))

// 停住時指出是哪一篇
function tryRender(note, options) {
  try { return render(note.body, options) } catch (error) { throw new Error(`「${note.name}」轉換失敗：${error.message}`, { cause: error }) }
}

export function loadNote(course, number, tab) {
  const unit = units(course).find((u) => u.number === number)
  const note = unit[tab]
  const resolve = linker(course, note, href(unit, tab))

  const excerpts = new Map()
  if (tab === 'concept') {
    for (const [title, sources] of Object.entries(course.excerpts?.[number] ?? {})) {
      const place = findHeading(note, title)
      const found = unit.code ? sources.map(([heading, ...numbers]) => codeOf(unit.code, heading, numbers)) : []
      if (!place || !found.length || !found.every((f) => f?.blocks.every(Boolean))) {
        warn(`「${title}」旁的程式碼摘錄對不上標題或程式碼，先不顯示`)
        continue
      }
      excerpts.set(place.id, {
        blocks: found.flatMap((f) => f.blocks),
        href: `${href(unit, 'code')}#${found[0].heading.id}`,
        label: found[0].heading.label.replace(/`/g, ''),
      })
    }
  }
  const files = assets(course)
  const asset = (file) => {
    if (!files.has(file)) return undefined
    return `${courseHome(course)}assets/${encodeURIComponent(file)}`
  }
  const imageSize = (file) => {
    if (!/\.(png|svg)$/i.test(file)) return []
    const data = fs.readFileSync(files.get(file))
    if (/\.png$/i.test(file)) return [data.readUInt32BE(16), data.readUInt32BE(20)]
    const box = data.toString('utf8').match(/<svg[^>]*\sviewBox="([^"]+)"/)
    if (!box) return []
    return box[1].trim().split(/[\s,]+/).slice(2).map(Number)
  }
  about(note.name)
  const page = tryRender(note, { headings: note.headings, resolve, asset, imageSize, sideBySide: tab === 'code', excerpts })
  if (excerpts.size) warn(`程式碼摘錄沒有放進：${[...excerpts.keys()]}`)

  // 大綱：小節不多時列到第三層
  const sections = note.headings.filter((h) => h.depth === 2 || h.depth === 3)
  const main = sections.filter((h) => h.depth === 2)
  return { ...page, note, outline: (unit.guide || sections.length <= 14 ? sections : main).map((h) => ({ ...h, html: labelHtml(h.label) })) }
}
