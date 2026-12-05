# Course Notebook Template

Set up a course with Markdown, React, and Tailwind CSS. The starter includes two example lessons about planning a course, plus one optional Myanmar translation.

![Course Notebook Template cover with a paper notebook and pastel bookmarks](docs/showcase/01-project-cover.png)

## Quick start

1. On GitHub, choose **Use this template** to make your own repository.
2. Clone your new repository and run `npm ci`.
3. Run `npm run dev` and open [http://localhost:8000](http://localhost:8000).

Change the title, description, modules, and lesson order in [content/course.json](content/course.json). Put each lesson in [content/](content/) as a Markdown file like `01-introduction.md`, and list its filename without `.md` in the relevant module. Start each lesson with a single `#` title. Each `##` section adds a bookmark and a self-review prompt. The first bold phrase becomes the review cue when one is present.

Add a translation by creating a matching `-mm.md` file, such as `01-introduction-mm.md`. The app adds the English and Myanmar switch when a translation exists. Use ordinary Markdown for text, lists, and tables. For a syntax-highlighted example, label the code fence with a language such as `javascript` or `python`. Use `text` for plain examples. Edit [content/glossary.json](content/glossary.json) to add terms, or use an empty object to turn off the glossary.

Restart `npm run dev` after editing the course. Run `npm run typecheck`, `npm run build`, and `npm run verify` to validate it. Use `npm start` to serve an existing build. Set `PORT` to use a different local port.

To deploy on Vercel, import your new repository. The included configuration builds the site into `dist/` and sends lesson URLs to the React app.

## Showcase

![Illustration of the lesson notebook with a sidebar, pastel bookmarks, a mentor note, and self-review controls](docs/showcase/02-lesson-preview.png)

![From notes to a course: use the template, write in Markdown, then open your course](docs/showcase/03-setup-workflow.png)
