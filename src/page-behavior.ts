export function initializePageBehavior() {
  const sidebar = document.querySelector<HTMLDetailsElement>('.course-sidebar');
  const sidebarToggle = sidebar?.querySelector('summary');
  if (sidebar && sidebarToggle) {
    const desktop = matchMedia('(min-width: 64rem)');
    const active = sidebar.querySelector<HTMLElement>('[aria-current="page"]');
    const list = sidebar.querySelector('nav');
    const lessonMenu = document.querySelector<HTMLElement>('.lesson-toolbar .course-breadcrumb-menu > summary');
    const tablet = matchMedia('(36rem < width < 64rem)');
    const drawer = document.createElement('dialog');
    drawer.className = 'course-sidebar course-sidebar-drawer';
    drawer.setAttribute('aria-label', sidebarToggle.textContent ?? 'Course lessons');
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = document.documentElement.lang === 'my' ? 'ပိတ်ပါ' : 'Close';
    close.addEventListener('click', () => drawer.close());
    drawer.append(close);
    document.body.append(drawer);
    drawer.addEventListener('click', event => {
      if (event.target !== drawer) return;
      const bounds = drawer.getBoundingClientRect();
      if (event.clientX >= bounds.right) drawer.close();
    });
    drawer.addEventListener('close', () => {
      if (list) sidebar.append(list);
      if (tablet.matches) (lessonMenu ?? sidebarToggle).focus({ preventScroll: true });
    });
    tablet.addEventListener('change', () => { if (drawer.open) drawer.close(); });
    const groups = Array.from(sidebar.querySelectorAll<HTMLDetailsElement>('[data-sidebar-group]'), group => ({
      group,
      key: 'course-notebook-sidebar:' + group.dataset.sidebarGroup,
      initiallyOpen: group.open
    }));
    function restoreGroups() {
      for (const { group, key, initiallyOpen } of groups) {
        let saved: string | null = null;
        try {
          saved = localStorage.getItem(key);
        } catch {
          // Native disclosure controls remain usable without storage.
        }
        group.open = group.contains(active) || (saved === null ? initiallyOpen : saved === 'open');
      }
      showActive();
    }
    for (const { group, key } of groups) {
      group.querySelector('summary')?.addEventListener('click', () => {
        try {
          // The summary updates the disclosure after the click handler runs.
          localStorage.setItem(key, group.open ? 'closed' : 'open');
        } catch {
          // Let native disclosure behavior proceed.
        }
      });
    }
    const showActive = () => {
      if ((!sidebar.open && !drawer.open) || !active || !list) return;
      const menu = list.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      if (item.top < menu.top || item.bottom > menu.bottom) {
        list.scrollTop += item.top - menu.top - (menu.height - item.height) / 2;
      }
    };
    const syncSidebar = () => {
      sidebar.open = desktop.matches;
      sidebarToggle.tabIndex = desktop.matches ? -1 : 0;
    };
    function openDrawer(event: Event) {
      if (desktop.matches) event.preventDefault();
      if (!tablet.matches || !list) return;
      event.preventDefault();
      drawer.append(list);
      drawer.showModal();
      close.focus();
      showActive();
    }
    sidebarToggle.addEventListener('click', openDrawer);
    lessonMenu?.addEventListener('click', event => { if (tablet.matches) openDrawer(event); });
    sidebar.addEventListener('toggle', showActive);
    desktop.addEventListener('change', syncSidebar);
    window.addEventListener('pageshow', event => {
      if (event.persisted) restoreGroups();
    });
    syncSidebar();
    restoreGroups();
  }

  const languageKey = 'course-notebook-language';
  function applyOutlineLanguage() {
    try {
      const useMyanmar = localStorage.getItem(languageKey) === 'my';
      for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-myanmar-lesson]')) {
        const href = useMyanmar ? link.dataset.myanmarLesson : link.dataset.englishLesson;
        if (href) link.href = href;
      }
    } catch {
      // Direct links still work when browser storage is unavailable.
    }
  }
  applyOutlineLanguage();
  window.addEventListener('pageshow', applyOutlineLanguage);
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const language = event.target.closest<HTMLAnchorElement>('a[data-course-language]')?.dataset.courseLanguage;
    if (!language) return;
    try {
      localStorage.setItem(languageKey, language);
    } catch {
      // The selected URL still carries the language to adjacent lessons.
    }
  });

  const lessonSequence = document.querySelector('.lesson-sequence');
  const lessonFooter = lessonSequence?.closest('footer');
  if (lessonSequence && lessonFooter) {
    new IntersectionObserver(([entry]) => {
      lessonSequence.classList.toggle('lesson-sequence-popup', entry.isIntersecting);
    }).observe(lessonFooter);
  }

  const breadcrumb = document.querySelector<HTMLDetailsElement>('.course-breadcrumb-menu');
  breadcrumb?.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    breadcrumb.open = false;
    breadcrumb.querySelector('summary')?.focus();
  });

  const readingTitle = document.querySelector<HTMLElement>('.lesson-scroll-title');
  const lessonHeading = document.querySelector('.notebook h1');
  if (readingTitle && lessonHeading) {
    new IntersectionObserver(([entry]) => {
      readingTitle.hidden = entry.boundingClientRect.bottom > 0;
    }).observe(lessonHeading);
  }

  const glossaryToggle = document.querySelector<HTMLButtonElement>('[data-glossary-toggle]');
  glossaryToggle?.addEventListener('click', () => {
    const show = glossaryToggle.getAttribute('aria-pressed') !== 'true';
    glossaryToggle.setAttribute('aria-pressed', String(show));
    document.body.toggleAttribute('data-show-glossary', show);
  });
}
