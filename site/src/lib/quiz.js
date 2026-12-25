// 測驗 md → 題目。
//   1. 句子 ==答案== 句子
//   \t- 重點：對答案時顯示（「延伸」也會顯示，並加上標籤）
//   \t- 出處：只給審題用，不輸出到網站
import fs from 'node:fs'
import katex from 'katex'
import { quizFile } from './notes.js'

function tokens(sentence) {
  return sentence
    .split(/(==.+?==|\$[^$]+\$|`[^`]+`)/)
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith('==')) return { type: 'blank', answer: part.slice(2, -2).trim() }
      if (part.startsWith('$')) return { type: 'math', html: katex.renderToString(part.slice(1, -1), { throwOnError: true }) }
      if (part.startsWith('`')) return { type: 'code', text: part.slice(1, -1) }
      return { type: 'text', text: part }
    })
}

export function loadQuiz(course, title) {
  const file = quizFile(course, title)
  const questions = []
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const question = line.match(/^\d+\.\s+(.+)$/)
    if (question) questions.push({ sentence: tokens(question[1]), points: [] })
    const point = line.match(/^\s+-\s+(重點|延伸)：(.+)$/)
    if (point) questions.at(-1).points.push({ extra: point[1] === '延伸', content: tokens(point[2]) })
  }
  if (!questions.length) throw new Error(`測驗沒有題目：${file}`)
  return questions
}
