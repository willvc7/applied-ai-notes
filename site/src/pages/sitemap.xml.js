// 網站地圖：列出所有頁面的完整網址，給搜尋引擎用
import { COURSES } from '../data/courses.js'
import { BASE, TABS, courseHome, href, units } from '../lib/notes.js'

export const GET = ({ site }) => {
  const pages = COURSES.flatMap((course) => [
    courseHome(course),
    ...units(course).flatMap((u) => TABS.filter(([id]) => u[id]).map(([id]) => href(u, id))),
  ])
  const urls = [`${BASE}/`, ...pages].map((page) => `<url><loc>${new URL(page, site).href}</loc></url>`)
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } })
}
