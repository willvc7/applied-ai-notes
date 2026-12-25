// 搜尋：第一次打開時才下載索引，之後都在瀏覽器裡比對
const dialog = document.querySelector('#search')
const input = dialog.querySelector('input')
const status = dialog.querySelector('.search-status')
const list = dialog.querySelector('ol')
const LIMIT = 40
let index

const load = () => (index ??= fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/search.json`).then((response) => {
  if (!response.ok) throw new Error(response.status)
  return response.json()
}).then((pages) => pages.flatMap((page) => page.sections.map(([heading, id, text]) => ({
  page, heading, text, href: page.href + (id ? `#${encodeURIComponent(id)}` : ''),
  low: { title: page.title.toLowerCase(), heading: heading.toLowerCase(), text: text.toLowerCase() },
})))).catch((error) => { index = undefined; throw error }))

function find(sections, words) {
  const found = []
  for (const s of sections) {
    let score = 0
    for (const word of words) {
      const points = (s.low.heading.includes(word) ? 20 : 0) + (s.low.title.includes(word) ? 10 : 0) +
        Math.min(s.low.text.split(word).length - 1, 5)
      if (!points) { score = 0; break }
      score += points
    }
    // 整節都在講這個詞的排前面；同分時維持課程順序
    if (score) found.push({ s, score })
  }
  return found.sort((a, b) => b.score - a.score).map((f) => f.s)
}

// 標出符合的字
function marked(text, words) {
  const low = text.toLowerCase()
  const out = document.createDocumentFragment()
  let at = 0
  while (at < text.length) {
    let next = -1
    let size = 0
    for (const word of words) {
      const i = low.indexOf(word, at)
      if (i >= 0 && (next < 0 || i < next || (i === next && word.length > size))) { next = i; size = word.length }
    }
    if (next < 0) break
    const mark = document.createElement('mark')
    mark.textContent = text.slice(next, next + size)
    out.append(text.slice(at, next), mark)
    at = next + size
  }
  out.append(text.slice(at))
  return out
}

function excerpt(s, words) {
  const hits = words.map((word) => s.low.text.indexOf(word)).filter((i) => i >= 0)
  const from = hits.length ? Math.max(0, Math.min(...hits) - 30) : 0
  return `${from ? '…' : ''}${s.text.slice(from, from + 120)}${s.text.length > from + 120 ? '…' : ''}`
}

const node = (tag, className, ...children) => {
  const el = document.createElement(tag)
  if (className) el.className = className
  el.append(...children)
  return el
}

async function search() {
  const words = [...new Set(input.value.toLowerCase().split(/\s+/).filter(Boolean))]
  if (!words.length) { list.replaceChildren(); status.textContent = ''; return }
  let sections
  try { sections = await load() } catch { status.textContent = '索引載入失敗，請重新整理再試'; return }
  // 等索引時又改了字，就由較新的那次處理
  if (words.join(' ') !== [...new Set(input.value.toLowerCase().split(/\s+/).filter(Boolean))].join(' ')) return
  const found = find(sections, words)
  status.textContent = !found.length ? '找不到符合的筆記，換個詞或少打幾個字試試'
    : found.length > LIMIT ? `找到 ${found.length} 處，顯示前 ${LIMIT} 處` : `找到 ${found.length} 處`
  list.replaceChildren(...found.slice(0, LIMIT).map((s) => {
    const link = node('a', '',
      node('span', 'search-where', marked(s.page.title, words), node('span', 'kind', [s.page.course, s.page.label].filter(Boolean).join(' '))),
      node('strong', '', marked(s.heading || '開頭', words)),
      node('span', 'search-text', marked(excerpt(s, words), words)))
    link.href = s.href
    return node('li', '', link)
  }))
  dialog.scrollTop = 0
}

function open() {
  if (!dialog.open) dialog.showModal()
  input.select()
  load().catch(() => {})
}

input.addEventListener('input', search)
document.addEventListener('click', (event) => { if (event.target.closest('.search-open')) open() })
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); open() }
  else if (event.key === '/' && !dialog.open && !event.target.closest('input, textarea')) { event.preventDefault(); open() }
})
dialog.addEventListener('keydown', (event) => {
  // 選字中的 Enter 和方向鍵屬於輸入法
  if (event.isComposing) return
  const links = [...list.querySelectorAll('a')]
  const at = links.indexOf(document.activeElement)
  if (event.key === 'ArrowDown') { event.preventDefault(); links[Math.min(at + 1, links.length - 1)]?.focus() }
  else if (event.key === 'ArrowUp') { event.preventDefault(); (at > 0 ? links[at - 1] : input).focus() }
  else if (event.key === 'Enter' && event.target === input) links[0]?.click()
})
// 點視窗外面，或選了結果，就關閉
dialog.addEventListener('click', (event) => {
  if (event.target === dialog || event.target.closest('a')) dialog.close()
})
