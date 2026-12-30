# Applied AI Notes

AI 相關課程的筆記與網站：觀念、Python 實作、概念填空測驗。

## 課程

| 課程 | 內容 | 課程來源 |
|---|---|---|
| [高等Python程式設計與AI應用](https://willvc7.github.io/applied-ai-notes/python-ai/) | Python 基礎、資料結構、資料視覺化、物件導向、NumPy、pandas | 顏增昌教授 |
| [資料科學與迴歸分析](https://willvc7.github.io/applied-ai-notes/data-science/) | 迴歸、分類、SVM、決策樹、集成學習、降維、分群 | 林長鋆教授，[機器學習實作影片](https://www.youtube.com/@chang-yunlin3868) |

## 特色

- 觀念與 Python 實作互相對照，內容以最新版套件的行為為準
- 概念填空測驗、入手技能速查表、圖像記憶卡
- 程式碼以 Python 3.13、scikit-learn 1.10 為準
- 每篇實作都可以在 Colab 開啟或下載 ipynb，檔案在 [`notebooks` 分支](https://github.com/willvc7/applied-ai-notes/tree/notebooks)
- 筆記用 Obsidian 撰寫，網站用 Astro 自製，支援公式、流程圖、互動圖與全文搜尋

## 資料夾

| 位置 | 內容 |
|---|---|
| `site/` | 網站程式（Astro） |
| `高等Python程式設計與AI應用/`、`資料科學與迴歸分析/` | 各課程的筆記原始檔（Obsidian Markdown） |

## 在本機預覽

需要 Node.js 24。

```bash
cd site
npm ci
npm run dev
```
