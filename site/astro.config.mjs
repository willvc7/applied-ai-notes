import { defineConfig } from 'astro/config'

// repo 改名時，base 要一起改
export default defineConfig({
  site: 'https://willvc7.github.io',
  // 本機預覽不加前綴，建置時才加
  base: process.argv.includes('dev') ? '/' : '/applied-ai-notes',
  devToolbar: { enabled: false },
})
