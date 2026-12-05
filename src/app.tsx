import React, { type ComponentProps, useEffect, useRef } from 'react';
import { CopyCode, CourseSidebar, LessonLanguages, LessonSequence, Notebook, StudyFlags, type StudyFlag } from './components.tsx';
import { CourseContent, type LessonNode } from './content.tsx';
import { GlossaryPopup } from './glossary.tsx';

export interface CoursePage {
  title: string;
  courseTitle: string;
  documentTitle: string;
  outline: boolean;
  burmese: boolean;
  current: string;
  english?: string;
  myanmar?: string;
  glossary?: boolean;
  groups: ComponentProps<typeof CourseSidebar>['groups'];
  flags: StudyFlag[];
  previous: ComponentProps<typeof LessonSequence>['previous'];
  next: ComponentProps<typeof LessonSequence>['next'];
  nodes: LessonNode[];
}

function BookmarkRail({ flags, burmese }: Pick<CoursePage, 'flags' | 'burmese'>) {
  const rail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = rail.current;
    function collapse(event: PointerEvent) {
      if (event.target instanceof Node && !element?.contains(event.target)) {
        element?.removeAttribute('data-expanded');
      }
    }
    document.addEventListener('pointerdown', collapse);
    return () => document.removeEventListener('pointerdown', collapse);
  }, []);

  return <div data-study-flags ref={rail} onClickCapture={event => {
    const pointer = event.nativeEvent;
    if (pointer instanceof PointerEvent && pointer.pointerType === 'touch' &&
      !event.currentTarget.hasAttribute('data-expanded')) {
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setAttribute('data-expanded', '');
    }
  }}><StudyFlags flags={flags} burmese={burmese} /></div>;
}

export function CourseApp({ page }: { page: CoursePage }) {
  const { title, groups, current, burmese, english, myanmar, flags, outline, previous, next } = page;
  const sidebar = { groups, current, burmese, courseTitle: page.courseTitle };

  function renderControl(attributes: Record<string, string>) {
    if (Object.hasOwn(attributes, 'data-lesson-toolbar')) {
      return <div className="lesson-toolbar">
        <CourseSidebar {...sidebar} breadcrumb />
        {english && myanmar && <LessonLanguages english={english} myanmar={myanmar} burmese={burmese} />}
        {page.glossary && <button type="button" className="glossary-toggle" aria-pressed="false" data-glossary-toggle>
          {burmese ? 'ဝေါဟာရများ ပြပါ' : 'Show glossary terms'}
        </button>}
      </div>;
    }
    if (Object.hasOwn(attributes, 'data-lesson-sequence')) {
      return <LessonSequence previous={previous} next={next} burmese={burmese} />;
    }
    const id = attributes['data-copy-notebook'];
    if (id) {
      return <span data-copy-notebook={id}>
        <CopyCode id={id} label={attributes['data-copy-label']} burmese={burmese} />
      </span>;
    }
  }

  return <>
    {flags.length > 0 && <BookmarkRail flags={flags} burmese={burmese} />}
    {!outline && <div className="lesson-scroll-title" aria-hidden="true" hidden title={title}>{title}</div>}
    <div className="course-layout">
      <CourseSidebar {...sidebar} />
      <Notebook title={title}><CourseContent nodes={page.nodes} renderControl={renderControl} /></Notebook>
    </div>
    {page.glossary && <GlossaryPopup burmese={burmese} />}
  </>;
}
