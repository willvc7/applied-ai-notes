// 筆記用到的圖片與互動圖，直接從 Obsidian 的 _Assets 輸出
import fs from 'node:fs'
import { COURSES } from '../../../data/courses.js'
import { assets, findCourse } from '../../../lib/notes.js'

const TYPES = { png: 'image/png', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', htm: 'text/html; charset=utf-8', html: 'text/html; charset=utf-8' }
const typeOf = (file) => TYPES[file.split('.').at(-1).toLowerCase()]

export const getStaticPaths = () =>
  COURSES.flatMap((course) => [...assets(course).keys()].filter(typeOf).map((file) => ({ params: { course: course.id, file } })))

export const GET = ({ params }) =>
  new Response(fs.readFileSync(assets(findCourse(params.course)).get(params.file)), { headers: { 'Content-Type': typeOf(params.file) } })
