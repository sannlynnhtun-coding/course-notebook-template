import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { CourseApp, type CoursePage } from './app.tsx';
import { initializePageBehavior } from './page-behavior.ts';
import { routeName } from './routes.mjs';

async function startCourse() {
  const mount = document.getElementById('course-app')!;
  const root = createRoot(mount);
  const name = routeName(location.pathname);

  try {
    const response = name ? await fetch('/lessons/' + name + '.json') : null;
    if (!response?.ok) {
      const missing = !response || response.status === 404;
      root.render(<main className="notebook mx-auto">
        <h1>{missing ? 'Lesson not found' : 'Could not load the course'}</h1>
        <a href="/">Back to the course outline</a>
      </main>);
      return;
    }
    const page: CoursePage = await response.json();
    document.title = page.documentTitle;
    document.documentElement.lang = page.burmese ? 'my' : 'en';
    document.body.classList.toggle('has-flags', page.flags.length > 0);
    document.body.toggleAttribute('data-outline', page.outline);
    flushSync(() => root.render(<CourseApp page={page} />));
    initializePageBehavior();

    if (location.hash) {
      let id = location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* Leave a malformed fragment as written. */ }
      document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  } catch (error) {
    console.error(error);
    root.render(<main className="notebook mx-auto">
      <h1>Could not load the course</h1>
      <a href="/">Back to the course outline</a>
    </main>);
  }
}

void startCourse();
