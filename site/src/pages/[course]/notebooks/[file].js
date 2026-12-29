// 每篇實作的 Jupyter notebook，由筆記自動產生
import { COURSES } from '../../../data/courses.js'
import { findCourse, units } from '../../../lib/notes.js'
import { hasNotebook, notebook, notebookFile } from '../../../lib/notebook.js'

const withNotebook = (course) => units(course).filter(hasNotebook)

export const getStaticPaths = () =>
  COURSES.flatMap((course) => withNotebook(course).map((u) => ({ params: { course: course.id, file: notebookFile(u) } })))

export const GET = ({ params, site }) => {
  const unit = withNotebook(findCourse(params.course)).find((u) => notebookFile(u) === params.file)
  return new Response(`${JSON.stringify(notebook(unit, site), null, 1)}\n`, { headers: { 'Content-Type': 'application/x-ipynb+json; charset=utf-8' } })
}
