import React, { type ReactNode } from 'react';

export type LessonNode =
  | { type: 'text'; data: string }
  | { type: 'tag'; name: string; attribs: Record<string, string>; children: LessonNode[] };

const attributeNames: Record<string, string> = {
  class: 'className',
  hreflang: 'hrefLang',
  tabindex: 'tabIndex',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
};

const voidTags = new Set(['br', 'hr', 'img', 'input', 'wbr']);

export function CourseContent({ nodes, renderControl }: {
  nodes: LessonNode[];
  renderControl: (attributes: Record<string, string>) => ReactNode;
}) {
  function renderNode(node: LessonNode, key: number): ReactNode {
    if (node.type === 'text') return node.data;
    const control = renderControl(node.attribs);
    if (control !== undefined) return <React.Fragment key={key}>{control}</React.Fragment>;
    const props: Record<string, string | number | boolean> = { key };
    for (const [name, value] of Object.entries(node.attribs)) {
      props[attributeNames[name] ?? name] = name === 'hidden' || name === 'open' ? true : value;
    }
    return React.createElement(node.name, props, voidTags.has(node.name) ? undefined : node.children.map(renderNode));
  }
  return <div>{nodes.map(renderNode)}</div>;
}
