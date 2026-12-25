// 接著讀上次看的頁面。課程首頁只接同一門課的
try {
  const link = document.querySelector('#resume')
  const last = JSON.parse(localStorage.getItem(`last:${link.dataset.course ?? ''}`))
  if (last?.href?.startsWith('/')) {
    link.href = last.href
    link.textContent = `繼續看：${last.title}（${last.label}）`
    link.hidden = false
  }
} catch {}
