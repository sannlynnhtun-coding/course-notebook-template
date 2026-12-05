import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { load } from 'cheerio';
import { build } from 'esbuild';
import MarkdownIt from 'markdown-it';
import postcss from 'postcss';
import Prism from 'prismjs';
import tailwind from 'tailwindcss';
import { annotateGlossary } from './glossary.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const content = resolve(root, 'content');
const dist = resolve(root, 'dist');
const assets = resolve(dist, 'assets');
const data = resolve(dist, 'lessons');
const course = JSON.parse(await readFile(resolve(content, 'course.json'), 'utf8'));
const markdown = new MarkdownIt();
const loadGrammar = createRequire(import.meta.url)('prismjs/components/index.js');
const lessonPattern = /^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/;

if (!course.title?.trim() || !course.description?.trim() || !course.modules?.length) {
  throw new Error('Set a title, description, and at least one module in content/course.json.');
}

const slugs = course.modules.flatMap(module => {
  if (!module.title?.trim() || !module.lessons?.length) throw new Error('Each module needs a title and lessons.');
  return module.lessons;
});
if (new Set(slugs).size !== slugs.length || slugs.some(slug => !lessonPattern.test(slug) || slug.endsWith('-mm'))) {
  throw new Error('List each English lesson once, using a name like 01-my-lesson.');
}

const files = new Set(await readdir(content));
const lessons = new Map();
for (const slug of slugs) {
  for (const [file, burmese] of [[slug, false], [slug + '-mm', true]]) {
    if (burmese && !files.has(file + '.md')) continue;
    const source = await readFile(resolve(content, file + '.md'), 'utf8');
    const $ = load(markdown.render(source));
    const body = $('body');
    const title = body.children('h1').first().text().trim();
    if (!title || !body.children().first().is('h1') || body.children('h1').length !== 1) {
      throw new Error(file + '.md needs one title as its first heading.');
    }
    lessons.set(file, { $, body, title, burmese });
  }
}
for (const file of files) {
  if (file.endsWith('.md') && !lessons.has(file.slice(0, -3))) {
    throw new Error('Add ' + file + ' to a module in content/course.json, or remove it.');
  }
}

function groups(burmese, outline = false) {
  return course.modules.map(module => ({
    id: module.lessons[0],
    title: burmese ? module.myanmarTitle || module.title : module.title,
    lessons: module.lessons.map(slug => ({
      ...link(slug, burmese),
      myanmarHref: outline && lessons.has(slug + '-mm') ? slug + '-mm' : undefined,
    })),
  }));
}

function link(slug, burmese) {
  if (!slug) return null;
  const href = burmese && lessons.has(slug + '-mm') ? slug + '-mm' : slug;
  return { href, title: lessons.get(href).title };
}

function contentNodes(nodes) {
  return nodes.flatMap(node => {
    if (node.type === 'text') return [{ type: 'text', data: node.data }];
    if (node.type !== 'tag') return [];
    return [{ type: 'tag', name: node.name, attribs: node.attribs, children: contentNodes(node.children) }];
  });
}

function page(title, fields) {
  return { title, courseTitle: course.title, documentTitle: title === course.title ? title : title + ' | ' + course.title, ...fields };
}

function buildOutline() {
  const $ = load('<header></header><nav aria-label="Course lessons"></nav>');
  $('header').append($('<h1>').text(course.title), $('<p>').text(course.description));
  const modules = groups(false, true);
  for (const module of modules) {
    const list = $('<ol class="list-decimal ps-6">');
    for (const lesson of module.lessons) {
      const anchor = $('<a>').attr('href', lesson.href).text(lesson.title);
      if (lesson.myanmarHref) {
        anchor.attr('data-english-lesson', lesson.href).attr('data-myanmar-lesson', lesson.myanmarHref);
      }
      list.append($('<li>').append(anchor));
    }
    $('nav').append($('<section>').append($('<h2>').text(module.title), list));
  }
  return page(course.title, {
    outline: true, burmese: false, current: './', groups: modules, flags: [],
    nodes: contentNodes($('body').contents().toArray()),
  });
}

function buildLesson(slug, { $, body, title, burmese }) {
  const article = $('<article class="space-y-8">');
  const header = $('<header>').append('<div data-lesson-toolbar>');
  article.append(header);
  let container = header;
  const flags = [];
  const ids = new Set();
  for (const element of body.children().toArray()) {
    const node = $(element);
    if (node.is('h2')) {
      const label = node.text().trim();
      const base = label.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
      let id = base;
      for (let suffix = 2; ids.has(id); suffix++) id = base + '-' + suffix;
      ids.add(id);
      const color = flags.length % 5;
      container = $('<section class="space-y-3 notebook-section">').attr('id', id).addClass('notebook-section-' + color);
      article.append(container);
      flags.push({ id, label, color });
    }
    container.append(node);
  }

  for (const flag of flags) {
    const section = article.children('section').filter((_, node) => $(node).attr('id') === flag.id);
    const paragraph = section.children('p').first();
    flag.note = paragraph.text().trim().slice(0, 320) || flag.label;
    const cue = paragraph.children('strong').has('a').length ? $() : paragraph.children('strong').first();
    const mark = $('<button type="button">').addClass('study-mark bookmark-' + flag.color).attr('data-study-mark', flag.id);
    if (cue.length) {
      cue.before(mark);
      mark.append($('<span>').append(cue));
    } else {
      mark.append($('<span>').text(flag.label));
      section.prepend(mark);
    }
  }

  article.find('pre > code').each((index, element) => {
    const code = $(element);
    const id = 'snippet-' + (index + 1);
    const source = code.text();
    const tag = code.attr('class')?.match(/language-(\S+)/)?.[1]?.toLowerCase();
    const language = tag === 'razor' ? 'cshtml' : tag;
    if (language && !['text', 'plain', 'plaintext'].includes(language)) {
      if (!Prism.languages[language]) loadGrammar([language]);
      if (!Prism.languages[language]) throw new Error('Unknown code language ' + tag + ' in ' + slug);
      code.attr('class', 'language-' + language).html(Prism.highlight(source, Prism.languages[language], language));
    }
    code.attr('id', id);
    code.parent().before($('<span>').attr('data-copy-notebook', id)
      .attr('data-copy-label', burmese ? 'နမူနာ ကူးယူပါ' : 'Copy example'));
  });

  annotateGlossary($, article);
  article.find('button[data-study-mark]:has([data-glossary-term])').each((_, element) => {
    const mark = $(element);
    const reveal = $('<button type="button" class="study-reveal">')
      .attr('aria-label', burmese ? 'မှတ်စုကို ကြည့်ပါ' : 'Show mentor note');
    const wrapper = $('<span data-study-split>').attr('class', mark.attr('class'))
      .attr('data-study-mark', mark.attr('data-study-mark'));
    mark.replaceWith(wrapper.append(mark.contents(), reveal));
  });

  if (flags.length) {
    const banner = $('<aside class="mentor-banner" hidden>').append(
      $('<strong>').text(burmese ? 'မှတ်ထားရန်' : 'Mentor note'),
      $('<p role="status" data-study-note>'),
      $('<button type="button" data-clear-study-focus hidden>').text(burmese ? 'ရွေးထားတာ ရှင်းပါ' : 'Clear focus')
    );
    const practice = $('<details class="study-fold" open>').append(
      $('<summary>').text(burmese ? 'ကိုယ်တိုင် စမ်းကြည့်ပါ' : 'Try it yourself'),
      $('<a>').attr('href', '#' + encodeURIComponent(flags.at(-1).id)).text(burmese ? 'နောက်ဆုံးအပိုင်းကို ဖွင့်ပါ' : 'Open the final section')
    );
    article.append(banner, practice);
  }

  const english = burmese ? slug.slice(0, -3) : slug;
  const myanmar = english + '-mm';
  const position = slugs.indexOf(english);
  const previous = link(slugs[position - 1], burmese);
  const next = link(slugs[position + 1], burmese);
  if (previous || next) article.append('<footer><div data-lesson-sequence></div></footer>');

  return page(title, {
    outline: false, burmese, current: slug, english, myanmar: lessons.has(myanmar) ? myanmar : undefined,
    glossary: article.find('[data-glossary-term]').length > 0,
    groups: groups(burmese), flags, previous, next, nodes: contentNodes(article.toArray()),
  });
}

const pages = new Map([['index', buildOutline()]]);
for (const [slug, lesson] of lessons) pages.set(slug, buildLesson(slug, lesson));

await Promise.all([mkdir(data, { recursive: true }), mkdir(assets, { recursive: true })]);
for (const file of await readdir(data)) {
  if (file.endsWith('.json') && !pages.has(file.slice(0, -5))) await rm(resolve(data, file));
}
for (const [slug, entry] of pages) await writeFile(resolve(data, slug + '.json'), JSON.stringify(entry));

await build({ entryPoints: [resolve(root, 'src/client.tsx')], outfile: resolve(assets, 'app.js'),
  bundle: true, minify: true, define: { 'process.env.NODE_ENV': '"production"' } });
const cssPath = resolve(root, 'src/notebook.css');
const compiled = await postcss([tailwind({ content: [resolve(root, 'src/*.{tsx,mjs}')] })])
  .process(await readFile(cssPath, 'utf8'), { from: cssPath });
await writeFile(resolve(assets, 'notebook.css'), compiled.css);
const shell = load(await readFile(resolve(root, 'index.html'), 'utf8'));
shell('title').text(course.title);
shell('meta[name=description]').attr('content', course.description);
await writeFile(resolve(dist, 'index.html'), shell.html());
await copyFile(resolve(root, 'favicon.ico'), resolve(dist, 'favicon.ico'));
console.log('Built ' + pages.size + ' course routes.');
