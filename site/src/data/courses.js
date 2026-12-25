// 課程清單。新增一門課：在這裡加一筆，並建立同名資料夾（裡面放「課程筆記/W1/…」）。
//   id：網址代號，上線後不要再改；dir：課程資料夾；groups：左側目錄的分組與各週標題
// 課堂練習、測驗、index.md（章節摘要）、入手技能速查表.md 都可以沒有。
import dataScience from './excerpts/data-science.js'

export const SITE = 'Applied AI Notes'

export const COURSES = [
  {
    id: 'data-science',
    title: '資料科學與迴歸分析',
    dir: '資料科學與迴歸分析',
    description: '從線性迴歸到 Gaussian Mixtures：觀念、scikit-learn 實作與概念填空測驗。',
    groups: [
      ['迴歸', { 1: '機器學習基礎與線性迴歸', 2: '最小平方法與梯度下降', 3: '多項式擴展與正則化' }],
      ['分類與評估', { 4: '邏輯斯迴歸與 Softmax', 5: '模型評估與超參數調整', 6: '支持向量機', 7: 'SVM 迴歸與多類別分類' }],
      ['決策樹與集成', { 8: '決策樹', 9: 'Bagging 與隨機森林', 10: 'Boosting 與 Stacking' }],
      ['專案實例', { 11: '迴歸與分類實例' }],
      ['非監督式學習', { 12: '降維', 13: '分群', 14: 'Gaussian Mixtures 與應用' }],
    ],
    excerpts: dataScience,
  },
]
