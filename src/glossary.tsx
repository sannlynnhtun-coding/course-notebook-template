import React, { useEffect, useRef, useState } from 'react';
import dictionary from '../content/glossary.json';

type Term = keyof typeof dictionary;

export function GlossaryPopup({ burmese }: { burmese: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [term, setTerm] = useState<Term | null>(null);
  const entry = term === null ? null : dictionary[term];

  useEffect(() => {
    function openTerm(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-glossary-term]');
      const key = button?.dataset.glossaryTerm;
      if (!button || !key || !Object.hasOwn(dictionary, key)) return;
      trigger.current = button;
      button.setAttribute('data-glossary-selected', '');
      setTerm(key as Term);
    }
    document.addEventListener('click', openTerm);
    return () => document.removeEventListener('click', openTerm);
  }, []);

  useEffect(() => {
    const panel = dialog.current;
    const button = trigger.current;
    if (!term || !panel || !button) return;
    panel.showModal();
    function position() {
      if (!panel || !button) return;
      const anchor = button.getBoundingClientRect();
      const width = panel.offsetWidth;
      const gap = 10;
      const above = anchor.top - gap - 12;
      const below = innerHeight - anchor.bottom - gap - 12;
      panel.style.removeProperty('--glossary-max-height');
      const placeBelow = panel.offsetHeight <= below || below >= above;
      panel.style.setProperty('--glossary-max-height', Math.max(0, placeBelow ? below : above) + 'px');
      panel.style.setProperty('--glossary-left', Math.max(12, Math.min(anchor.left, innerWidth - width - 12)) + 'px');
      panel.style.setProperty('--glossary-top', Math.max(12, placeBelow
        ? anchor.bottom + gap : anchor.top - panel.offsetHeight - gap) + 'px');
    }
    position();
    window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  }, [term]);

  function close() {
    dialog.current?.close();
    setTerm(null);
    trigger.current?.removeAttribute('data-glossary-selected');
    trigger.current?.focus({ preventScroll: true });
    trigger.current = null;
  }

  return <dialog ref={dialog} className="glossary-dialog" aria-labelledby="glossary-title"
    onCancel={event => {
      event.preventDefault();
      close();
    }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const box = event.currentTarget.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) close();
    }}>
    <div className="glossary-heading">
      <h2 id="glossary-title">{trigger.current?.textContent ?? term}</h2>
      <button type="button" autoFocus onClick={close}>{burmese ? 'ပိတ်ပါ' : 'Close'}</button>
    </div>
    {entry && <>
      <p>{entry.definition}</p>
      <p><strong>{burmese ? 'ဥပမာ' : 'Example'}</strong> — {entry.example}</p>
    </>}
  </dialog>;
}
