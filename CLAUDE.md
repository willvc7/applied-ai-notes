# 課程筆記

一律用繁體中文溝通。Obsidian 的 md 是唯一來源，網站（`site/`，Astro）只讀取筆記，不修改。

- 每門課一個資料夾（目前有 `資料科學與迴歸分析/`）：`課程筆記/`（觀念與實作）、`課堂練習/`、`測驗/`、`index.md`（首頁的章節摘要）
- 預覽：`npm --prefix site run dev`；建置：`npm --prefix site run build`
- 檢查連結：建置後執行 `npm --prefix site run check`
- 網址是 `/applied-ai-notes/<課程代號>/<編號>/`，本機預覽沒有 `/applied-ai-notes`；上線後不要改課程代號
- 新增課程：在 `site/src/data/courses.js` 加一筆並建立同名資料夾；課堂練習、測驗、`index.md`、速查表都可以沒有
- 推到 `main` 會自動發布到 GitHub Pages（`.github/workflows/deploy.yml`）；未經使用者要求，不 commit 也不 push；提交訊息和 PR 不加 Claude 署名
- 出題或改題：用 `write-quiz` skill；規則各課程通用，只和一門課有關的事項寫在 skill 的 `courses/<課程資料夾>.md`

## 筆記寫法

- **內容正確優先**：教材可能過時，套件參數與行為對照最新版文件並實際跑過再寫。講義以外的內容標「延伸」。
- **修改前先確認真的有錯**；改完逐檔看差異，確定沒有多刪。
- **以連結取代重複**：同一說明只留一處完整版，其他地方寫重點再連過去。
- **觀念與實作的分界**：換一份資料、換一段程式碼仍成立的放觀念；解釋這段程式碼、這張圖、這個數字的留實作。
- 表格儲存格內不用句點。
- 逐行講解寫成 `> [!note]- 逐行講解`，緊接在程式碼後面、輸出之前。
- 實作裡，程式碼前的說明不用冒號結尾。
- 個人標誌（盯著看的貓）在 `site/public/logo.svg`，只用在網站名稱旁、分頁小圖示；不改圖形和深海藍 `#173f66`，不拿來裝飾內文。
- 圖片放在 `_Assets` 的子資料夾：`plots/`（程式輸出的 png）、`diagrams/`（示意圖 svg）、`memory/`、`interactive/`。筆記只用檔名引用，檔名不可重複。Obsidian 新貼圖片的位置設在 `.obsidian/app.json` 的 `attachmentFolderPath`，開始寫另一門課時要跟著改。
- 圖像記憶卡放在觀念筆記的「## 圖像記憶」，格式是 `> [!memory] 標題`、圖、一句比喻、`*看圖：…*`（說明圖裡每個符號）；圖是 `_Assets/memory/memory-編號.svg`，240×150、黃底 `#ffd43b`、只用黑與白。比喻要和筆記內容一致，畫好先給使用者確認；總覽頁會自動彙整。
- 保持各檔原本的換行格式（CRLF 或 LF）。