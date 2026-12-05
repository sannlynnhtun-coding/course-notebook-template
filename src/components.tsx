import React, { type ReactNode, useEffect, useState } from 'react';

export interface StudyFlag {
  id: string;
  label: string;
  note: string;
  color: number;
}

export interface StudyFlagsProps {
  flags: StudyFlag[];
  burmese: boolean;
}

interface LessonLink {
  href: string;
  title: string;
}

export function Notebook({ children, title }: { children: ReactNode; title: string }) {
  return <main className="notebook mx-auto w-full max-w-5xl" aria-label={title}>{children}</main>;
}

export function CourseSidebar({ groups, current, burmese, courseTitle, breadcrumb = false }: {
  breadcrumb?: boolean;
  groups: { id: string; title: string; lessons: (LessonLink & { myanmarHref?: string })[] }[];
  current: string;
  burmese: boolean;
  courseTitle: string;
}) {
  const label = burmese ? 'သင်ခန်းစာများ' : 'Course lessons';
  return <details className={breadcrumb ? "course-breadcrumb-menu" : "course-sidebar"} open={!breadcrumb}>
    <summary>{breadcrumb ? courseTitle : label}</summary>
    <nav aria-label={breadcrumb ? (burmese ? "လမ်းကြောင်း" : "Breadcrumb") : label}>
      <a className="course-outline-link" href="./"
        aria-current={current === './' ? 'page' : undefined}>
        {burmese ? 'သင်ခန်းစာ မာတိကာ' : 'Course outline'}
      </a>
      {groups.map(({ id, title, lessons }, index) =>
        <details key={id} className="course-sidebar-group" data-sidebar-group={id}
          open={lessons.some(lesson => lesson.href === current) || (current === './' && index === 0)}>
          <summary>{title}</summary>
          <ol>
            {lessons.map(({ href, title: lessonTitle, myanmarHref }) => <li key={href}>
              <a href={href} aria-current={href === current ? 'page' : undefined}
                data-english-lesson={myanmarHref ? href : undefined} data-myanmar-lesson={myanmarHref}>
                {lessonTitle}
              </a>
            </li>)}
          </ol>
        </details>
      )}
    </nav>
  </details>;
}

export function StudyFlags({ flags, burmese }: StudyFlagsProps) {
  const [active, setActive] = useState('');
  const [focused, setFocused] = useState('');
  const [noteAnchor, setNoteAnchor] = useState<Element | null>(null);
  const [review, setReview] = useState(false);
  const [revealed, setRevealed] = useState<string[]>([]);
  const selected = flags.find(item => item.id === focused);
  const revealLabel = burmese ? 'အဖြေ ဖော်ပြပါ' : 'Reveal highlighted text';

  function clearFocus() {
    setActive('');
    setFocused('');
    setNoteAnchor(null);
  }

  useEffect(() => {
    const notebook = document.querySelector('.notebook');
    if (!notebook) return;
    function handleClick(event: Event) {
      if (!(event.target instanceof Element) || event.target.closest('[data-glossary-term]')) return;
      const mark = event.target.closest<HTMLElement>('[data-study-mark]');
      const id = mark?.dataset.studyMark;
      if (id) {
        setNoteAnchor(mark.closest("p, li") ?? mark);
        setFocused(id);
        if (review) setRevealed(items => items.includes(id) ? items.filter(item => item !== id) : [...items, id]);
      }
      if (event.target.closest('[data-clear-study-focus]')) clearFocus();
    }
    notebook.addEventListener('click', handleClick);
    return () => notebook.removeEventListener('click', handleClick);
  }, [review]);

  useEffect(() => {
    for (const mark of document.querySelectorAll<HTMLElement>('[data-study-mark]')) {
      const id = mark.dataset.studyMark;
      if (!id) continue;
      const masked = review && !revealed.includes(id);
      mark.classList.toggle('study-masked', masked);
      mark.classList.toggle('study-dimmed', Boolean(active && active !== id));
      mark.classList.toggle('study-focused', focused === id);
      mark.firstElementChild?.setAttribute('aria-hidden', String(masked));
      const reveal = mark.querySelector('.study-reveal');
      if (reveal) {
        reveal.setAttribute('aria-label', review
          ? (masked ? revealLabel : burmese ? 'အဖြေ ဖျောက်ပါ' : 'Hide highlighted text')
          : (burmese ? 'မှတ်စုကို ကြည့်ပါ' : 'Show mentor note'));
      } else if (masked) {
        mark.setAttribute('aria-label', revealLabel);
      } else {
        mark.removeAttribute('aria-label');
      }
    }
    const note = document.querySelector<HTMLElement>('[data-study-note]');
    const banner = note?.closest<HTMLElement>('.mentor-banner');
    if (banner) {
      banner.hidden = !selected;
      if (selected) {
        const section = document.getElementById(selected.id);
        const anchor = noteAnchor ?? section?.querySelector('h2, h3') ?? section?.firstElementChild;
        anchor?.after(banner);
      }
    }
    if (note) note.textContent = selected ? selected.label + ' — ' + selected.note : note.dataset.studyDefault ?? '';
    const clearButton = document.querySelector<HTMLButtonElement>('[data-clear-study-focus]');
    if (clearButton) clearButton.hidden = !selected;
  }, [active, burmese, focused, noteAnchor, review, revealed, revealLabel, selected]);

  useEffect(() => {
    if (!active) return;
    document.getElementById(active)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [active]);

  function showAll() {
    setReview(false);
    setRevealed([]);
    clearFocus();
  }

  function startReview() {
    setReview(true);
    setRevealed([]);
    clearFocus();
  }

  return <aside className="study-rail" aria-label={burmese ? 'သင်ခန်းစာ လမ်းညွှန်' : 'Lesson bookmarks'}>
    <nav aria-label={burmese ? 'အပိုင်းများ' : 'Sections'}>
      {flags.map(({ id, label, color }) => <a key={id} href={'#' + encodeURIComponent(id)}
        className={'bookmark bookmark-' + color} aria-current={active === id ? 'location' : undefined}
        onClick={() => {
          setNoteAnchor(null);
          setActive(id);
          setFocused(id);
        }}>{label}</a>)}
    </nav>
    <div className="study-actions">
      <button type="button" aria-pressed={!review} onClick={showAll}>
        {burmese ? 'အားလုံးပြပါ' : 'Show All'}
      </button>
      <button type="button" aria-pressed={review} onClick={startReview}>
        {burmese ? 'ပြန်စဉ်းစားမယ်' : 'Self-Review Quiz'}
      </button>
    </div>
  </aside>;
}

export function CopyCode({ id, label, burmese }: { id: string; label: string; burmese: boolean }) {
  const [status, setStatus] = useState('');
  async function copy() {
    try {
      const code = document.getElementById(id);
      if (!code) throw new Error('Code target is missing');
      await navigator.clipboard.writeText(code.textContent ?? '');
      setStatus(burmese ? 'ကူးပြီးပါပြီ' : 'Copied!');
    } catch {
      setStatus(burmese ? 'Code ကို ရွေးပြီး ကူးပါ။' : 'Select the code and copy it manually.');
    }
  }
  return <><button type="button" className="copy-control" aria-label={label} onClick={copy}>
    {burmese ? 'ကူးယူပါ' : 'Copy'}
  </button><span role="status" className="copy-status">{status}</span></>;
}

export function LessonLanguages({ english, myanmar, burmese }: { english: string; myanmar: string; burmese: boolean }) {
  return <nav className="lesson-languages" aria-label={burmese ? 'ဘာသာစကား' : 'Lesson language'}>
    <a href={english} lang="en" hrefLang="en" data-course-language="en"
      aria-current={!burmese ? 'page' : undefined}>EN</a>
    <a href={myanmar} lang="my" hrefLang="my" data-course-language="my"
      aria-current={burmese ? 'page' : undefined}>မြန်မာ</a>
  </nav>;
}

export function LessonSequence({ previous, next, burmese }: {
  previous: LessonLink | null;
  next: LessonLink | null;
  burmese: boolean;
}) {
  const link = (item: LessonLink | null, direction: 'prev' | 'next', label: string) => item && <a href={item.href} rel={direction}
    className={'lesson-sequence-' + direction}>
    <strong>{label}</strong><span>{item.title}</span>
  </a>;
  return <nav className="lesson-sequence" aria-label={burmese ? 'သင်ခန်းစာ အစီအစဉ်' : 'Lesson sequence'}>
    {link(previous, 'prev', burmese ? '← အရင်သင်ခန်းစာ' : '← Previous lesson')}
    {link(next, 'next', burmese ? 'နောက်သင်ခန်းစာ →' : 'Next lesson →')}
  </nav>;
}
