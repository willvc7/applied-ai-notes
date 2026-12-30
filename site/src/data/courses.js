// 課程清單：自動讀取。專案根目錄裡，有「筆記」子資料夾的就是一門課，資料夾名稱就是課程名稱。
// 每門課的設定寫在自己的 index.md（沒有也可以，會用預設值）：
//   開頭的 id：網址代號，上線後不要再改；description：首頁的簡介
//   order：課程的排列順序，數字小的在前；沒寫的排在最後
//   unit：首頁「第 1 週」的單位，預設是「週」，可以改成「章」或「單元」；寫英文會排在數字前面，如 Lecture 1
//   「## 目錄」：左側目錄的分組與各單元標題
// 練習、測驗、入手技能速查表.md 都可以沒有。
import fs from 'node:fs'
import path from 'node:path'

export const SITE = 'Applied AI Notes'
export const REPO = 'willvc7/applied-ai-notes'

export const weekLabel = (course, week) => (/^[A-Za-z]/.test(course.unit) ? `${course.unit} ${week}` : `第 ${week} ${course.unit}`)

const ROOT = path.resolve('..')
const excerpts = import.meta.glob('./excerpts/*.js', { eager: true, import: 'default' })
const folders = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [])

// ## 目錄
// - 分組名稱
// 	- W1 單元標題
function readGroups(body) {
  const groups = []
  const section = body.split(/^## 目錄[ \t]*$/m)[1]?.split(/^#{1,2} /m)[0] ?? ''
  for (const line of section.split('\n')) {
    const unit = line.match(/^\s+[-*]\s+W(\d+)\s*(.*?)\s*$/)
    const group = line.match(/^[-*]\s+(.+?)\s*$/)
    if (unit && groups.length) groups.at(-1)[1][unit[1]] = unit[2]
    else if (group) groups.push([group[1], {}])
  }
  return groups
}

function readCourse(dir) {
  const file = path.join(ROOT, dir, 'index.md')
  const source = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r/g, '') : ''
  const [, front = '', body] = source.match(/^(?:---\n([\s\S]*?)\n---\n)?([\s\S]*)$/)
  const field = (name) => front.match(new RegExp(`^${name}: *(.+)$`, 'm'))?.[1].trim().replace(/^(["'])(.*)\1$/, '$2')
  const id = field('id') ?? dir.trim().toLowerCase().replace(/\s+/g, '-')

  // 目錄沒列到的單元，自動排在最後
  const groups = readGroups(body)
  const listed = new Set(groups.flatMap(([, weeks]) => Object.keys(weeks)))
  const rest = [...new Set(['筆記', '練習'].flatMap((d) => folders(path.join(ROOT, dir, d))))]
    .map((d) => d.match(/^W(\d+)$/)?.[1]).filter((week) => week && !listed.has(week))
  if (rest.length) groups.push([groups.length ? '其他單元' : '單元', Object.fromEntries(rest.map((week) => [week, '']))])

  return { id, title: dir, dir, description: field('description') ?? '', unit: field('unit') ?? '週', order: Number(field('order') ?? 1000), groups, excerpts: excerpts[`./excerpts/${id}.js`] }
}

export const COURSES = folders(ROOT).filter((dir) => fs.existsSync(path.join(ROOT, dir, '筆記'))).map(readCourse)
  .sort((a, b) => a.order - b.order)

if (!COURSES.length) throw new Error('找不到課程：課程資料夾裡要有「筆記」子資料夾')
const same = COURSES.find((c, i) => COURSES.findIndex((other) => other.id === c.id) !== i)
if (same) throw new Error(`課程的 id 重複：${same.id}`)
