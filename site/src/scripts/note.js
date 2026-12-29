const note = document.querySelector('.note')

// 複製程式碼
document.addEventListener('click', async (event) => {
  const button = event.target.closest('.copy')
  if (!button) return
  try {
    await navigator.clipboard.writeText(button.parentElement.querySelector('pre').innerText)
    button.textContent = '已複製'
  } catch {
    button.textContent = '複製失敗'
  }
  setTimeout(() => (button.textContent = '複製'), 1500)
})

// 自我檢核：勾選狀態只存在這台電腦的瀏覽器
{
  const key = `check:${note.dataset.page}`
  let done = []
  try { done = JSON.parse(localStorage.getItem(key)) ?? [] } catch {}
  for (const box of note.querySelectorAll('input[type=checkbox]')) {
    const text = box.closest('li').textContent.trim()
    box.setAttribute('aria-label', text)
    box.checked = done.includes(text)
    box.addEventListener('change', () => {
      done = done.filter((t) => t !== text)
      if (box.checked) done.push(text)
      try { localStorage.setItem(key, JSON.stringify(done)) } catch {}
    })
  }
}

// 互動圖：高度跟著內容，不要出現第二條捲軸。內容較慢畫好或視窗改變大小時，會再調整
for (const frame of note.querySelectorAll('.interactive-embed iframe')) {
  const watch = () => {
    const body = frame.contentDocument?.body
    if (!body || frame.contentDocument.URL === 'about:blank') return
    const fit = () => { frame.style.height = `${body.scrollHeight + 24}px` }
    new frame.contentWindow.ResizeObserver(fit).observe(body)
    fit()
  }
  frame.addEventListener('load', watch)
  if (frame.contentDocument?.readyState === 'complete') watch()
}

// 流程圖：頁面有用到才載入
async function drawDiagrams(root) {
  const diagrams = [...root.querySelectorAll('pre.mermaid:not([data-processed])')]
  if (!diagrams.length) return
  const { default: mermaid } = await import('mermaid')
  mermaid.initialize({
    startOnLoad: false, theme: 'base', securityLevel: 'strict', legacyMathML: true,
    themeVariables: {
      darkMode: true, fontFamily: getComputedStyle(document.body).fontFamily, background: '#15171a',
      primaryColor: '#1e2125', primaryTextColor: '#e8eaec', primaryBorderColor: '#6fd8b2',
      lineColor: '#a9b0b8', edgeLabelBackground: '#15171a',
      clusterBkg: '#15171a', clusterBorder: '#30353b',
    },
  })
  await mermaid.run({ nodes: diagrams })
  // 很寬的圖在手機上縮到整張會看不清楚：最多縮到 70%，改成左右捲動，先停在中間
  for (const box of diagrams) {
    const svg = box.querySelector('svg')
    if (!(svg?.viewBox.baseVal?.width > 700)) continue
    svg.style.minWidth = `${svg.viewBox.baseVal.width * 0.7}px`
    box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2
  }
}
drawDiagrams(note)

// ---------- 連結預覽 ----------

const pages = new Map()
function loadPage(url) {
  if (url.pathname === location.pathname) return Promise.resolve(document)
  if (!pages.has(url.pathname)) {
    pages.set(url.pathname, fetch(url.pathname).then(async (response) => {
      if (!response.ok) throw new Error(response.status)
      return new DOMParser().parseFromString(await response.text(), 'text/html')
    }))
    pages.get(url.pathname).catch(() => pages.delete(url.pathname))
  }
  return pages.get(url.pathname)
}

// 有指定標題就取那一節，沒有就取整篇
async function section(url) {
  const page = await loadPage(url)
  const id = decodeURIComponent(url.hash.slice(1))
  let nodes
  if (id) {
    const heading = page.getElementById(id)
    nodes = [heading]
    for (let next = heading.nextElementSibling; next && !(/^H\d$/.test(next.tagName) && next.tagName <= heading.tagName); next = next.nextElementSibling) nodes.push(next)
  } else nodes = [page.querySelector('.description'), ...page.querySelector('.note').children]
  const box = document.createElement('div')
  box.className = 'note preview'
  box.append(...nodes.map((n) => document.importNode(n, true)))
  box.querySelectorAll('.expand, .expanded, .callout.check').forEach((n) => n.remove())
  box.querySelectorAll('[id]').forEach((n) => { if (!n.closest('svg')) n.removeAttribute('id') })
  return box
}

// 標題本身是連結：在原地展開
note.addEventListener('click', async (event) => {
  const button = event.target.closest('.expand')
  if (!button) return
  const heading = button.parentElement
  if (heading.nextElementSibling?.classList.contains('expanded')) {
    const box = heading.nextElementSibling
    box.hidden = !box.hidden
    button.setAttribute('aria-expanded', String(!box.hidden))
    button.textContent = box.hidden ? '展開' : '收合'
    return
  }
  button.disabled = true
  try {
    const box = await section(new URL(button.dataset.href, location.href))
    box.classList.replace('preview', 'expanded')
    if (new URL(button.dataset.href, location.href).hash) box.firstElementChild.remove()
    box.tabIndex = 0
    heading.after(box)
    drawDiagrams(box)
    button.setAttribute('aria-expanded', 'true')
    button.textContent = '收合'
  } catch {
    button.textContent = '載入失敗，再試一次'
  }
  button.disabled = false
})

// 滑鼠停在筆記連結上：顯示浮動視窗
if (matchMedia('(hover: hover)').matches) {
  let popup = null
  let timer
  let current = null
  const close = () => { clearTimeout(timer); popup?.remove(); popup = null; current = null }
  const open = async (link) => {
    let box
    try { box = await section(new URL(link.href)) } catch { return }
    if (current !== link) return
    popup?.remove()
    popup = box
    popup.classList.add('popup')
    document.body.append(popup)
    const at = link.getClientRects()[0]
    const { offsetWidth: w, offsetHeight: h } = popup
    popup.style.left = `${Math.max(12, Math.min(at.left, innerWidth - w - 12))}px`
    popup.style.top = `${at.bottom + h + 12 < innerHeight || at.top < h + 12 ? Math.min(at.bottom + 6, innerHeight - h - 12) : at.top - h - 6}px`
    drawDiagrams(popup)
  }
  document.addEventListener('mouseover', (event) => {
    const link = event.target.closest('.note a.wiki')
    if (link && !popup?.contains(link)) {
      clearTimeout(timer)
      if (link === current) return
      current = link
      timer = setTimeout(open, 300, link)
    } else if (popup?.contains(event.target)) clearTimeout(timer)
    else if (current) { clearTimeout(timer); timer = setTimeout(close, 200) }
  })
  document.addEventListener('keydown', (event) => event.key === 'Escape' && close())
  document.addEventListener('scroll', close, { passive: true })
}

// 左側大綱標出目前讀到的小節
{
  const links = [...document.querySelectorAll('.side-outline a')]
  const headings = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
  let waiting = false
  const mark = () => {
    waiting = false
    const at = headings.findLastIndex((h) => h.getBoundingClientRect().top < 180)
    links.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')))
  }
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(mark) } }, { passive: true })
  mark()
}
