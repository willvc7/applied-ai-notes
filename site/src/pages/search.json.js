// 搜尋索引：每一頁依標題切段。測驗不放進來，避免搜尋時看到答案
import { searchPages } from '../lib/notes.js'

export const GET = () => new Response(JSON.stringify(searchPages()), { headers: { 'Content-Type': 'application/json' } })
