import assert from 'node:assert/strict';
import { readFile, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { load } from 'cheerio';
import { build } from 'esbuild';
import MarkdownIt from 'markdown-it';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { routeName } from './routes.mjs';

const content = new URL('../content/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const config = JSON.parse(await readFile(new URL('course.json', content), 'utf8'));
const markdown = new MarkdownIt();
const files = new Set(await readdir(content));
const slugs = config.modules.flatMap(module => module.lessons);
const translations = slugs.map(slug => slug + '-mm').filter(slug => files.has(slug + '.md'));
const pages = ['index', ...slugs, ...translations];
const html = await readFile(new URL('index.html', dist), 'utf8');
const shell = load(html);
assert.equal(shell('#course-app').length, 1);
assert.equal(shell('title').text(), config.title);
assert.equal(shell('meta[name=description]').attr('content'), config.description);
assert.equal(shell('script[type=module]').attr('src'), '/assets/app.js');
assert.equal(shell('link[rel=stylesheet]').attr('href'), '/assets/notebook.css');
assert.deepEqual((await readdir(dist)).filter(file => file.endsWith('.html')), ['index.html']);
assert.deepEqual((await readdir(new URL('lessons/', dist))).sort(), pages.map(slug => slug + '.json').sort());

const appModule = new URL('.verify-app.mjs', dist);
await build({
  entryPoints: [fileURLToPath(new URL('app.tsx', import.meta.url))],
  outfile: fileURLToPath(appModule),
  bundle: true, platform: 'node', format: 'esm', packages: 'external',
});
const { CourseApp } = await import(appModule).finally(() => rm(appModule));

for (const slug of pages) {
  const page = JSON.parse(await readFile(new URL('lessons/' + slug + '.json', dist), 'utf8'));
  const $ = load(renderToStaticMarkup(React.createElement(CourseApp, { page })));
  const outline = slug === 'index';
  const burmese = translations.includes(slug);
  const localize = lesson => burmese && translations.includes(lesson + '-mm') ? lesson + '-mm' : lesson;
  assert.equal(routeName(outline ? '/' : '/' + slug), slug);
  assert.equal(routeName('/' + slug + '.html'), slug);
  assert.equal(page.burmese, burmese, slug);
  assert.equal($('.course-sidebar a[aria-current=page]').attr('href'), outline ? './' : slug);
  assert.deepEqual($('.course-sidebar ol a').map((_, link) => $(link).attr('href')).get(), slugs.map(localize));

  if (outline) {
    assert.equal($('main h1').text(), config.title);
    assert.deepEqual($('main nav a').map((_, link) => $(link).attr('href')).get(), slugs);
    assert.deepEqual($('main [data-myanmar-lesson]').map((_, link) => $(link).attr('data-myanmar-lesson')).get(), translations);
    continue;
  }

  const source = load(markdown.render(await readFile(new URL(slug + '.md', content), 'utf8')));
  const english = burmese ? slug.slice(0, -3) : slug;
  const position = slugs.indexOf(english);
  assert.equal($('main h1').text(), source('h1').text());
  assert.equal($('.course-breadcrumb-menu > summary').text(), config.title);
  assert.equal($('footer a[rel=prev]').attr('href'), localize(slugs[position - 1]));
  assert.equal($('footer a[rel=next]').attr('href'), localize(slugs[position + 1]));
  assert.equal($('.lesson-languages').length, Number(translations.includes(english + '-mm')), slug);
  if ($('.lesson-languages').length) {
    assert.equal($('.lesson-languages a[lang=en]').attr('href'), english);
    assert.equal($('.lesson-languages a[lang=my]').attr('href'), english + '-mm');
  }
  assert.equal($('.study-rail .bookmark').length, source('h2').length);
  assert.equal($('[data-study-mark]').length, source('h2').length);
  for (const bookmark of $('.study-rail .bookmark')) {
    const id = decodeURIComponent($(bookmark).attr('href').slice(1));
    assert($('section').toArray().some(section => $(section).attr('id') === id), slug + '#' + id);
  }
  assert.deepEqual($('pre code').map((_, code) => $(code).text()).get(), source('pre code').map((_, code) => source(code).text()).get());
  assert.equal($('[data-copy-notebook]').length, source('pre code').length);
  assert.equal($('button [data-glossary-term]').length, 0, 'Glossary controls must not be nested in buttons');
}

console.log('Verified ' + pages.length + ' course routes and their content, bookmarks, and navigation.');
