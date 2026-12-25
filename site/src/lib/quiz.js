// 測驗 md → 題目。
//   1. 句子 ==答案== 句子
//   \t- 重點：對答案時顯示（「延伸」也會顯示，並加上標籤）
//   \t- 出處：只給審題用，不輸出到網站
import fs from 'node:fs'
import { mathHtml } from './markdown.js'
import { quizFile } from './notes.js'
import { about } from './warn.js'

function tokens(sentence) {
  return sentence
    .split(/(==.+?==|\$[^$]+\$|`[^`]+`)/)
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith('==')) return { type: 'blank', answer: part.slice(2, -2).trim() }
      if (part.startsWith('$')) return { type: 'math', html: mathHtml(part.slice(1, -1), false) }
      if (part.startsWith('`')) return { type: 'code', text: part.slice(1, -1) }
      return { type: 'text', text: part }
    })
}

export function loadQuiz(course, title) {
  const file = quizFile(course, title)
  const questions = []
  about(`測驗 ${title}`)
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const question = line.match(/^\d+\.\s+(.+)$/)
    if (question) questions.push({ sentence: tokens(question[1]), points: [] })
    const point = line.match(/^\s+-\s+(重點|延伸)：(.+)$/)
    if (point) questions.at(-1).points.push({ extra: point[1] === '延伸', content: tokens(point[2]) })
  }
  return questions
}
