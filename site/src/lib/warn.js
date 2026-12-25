// 筆記有小問題時只提醒，不中斷網站。同一則訊息只顯示一次
const shown = new Set()
let note = ''
// 接下來的提醒屬於哪一篇筆記
export const about = (name) => { note = name }
export function warn(message) {
  const line = `[提醒] ${note ? `${note}：` : ''}${message}`
  if (!shown.has(line)) console.warn(line)
  shown.add(line)
}
