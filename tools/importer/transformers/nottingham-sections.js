/* eslint-disable */
/* global WebImporter */

/**
 * Section transformer for www.nottingham.ac.uk.
 * Inserts <hr> section breaks (beforeTransform, while parser targets still
 * exist) and Section Metadata blocks with the section style (afterTransform)
 * as defined in payload.template.sections. Style values map to options of the
 * multiselect "style" field in models/_section.json.
 */
const MARKER = 'data-excat-section-id';

function findSectionElement(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (let i = 0; i < selectors.length; i += 1) {
    const sel = selectors[i];
    if (sel) {
      const el = root.querySelector(sel);
      if (el) return el;
    }
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = template && Array.isArray(template.sections) ? template.sections : [];
  if (sections.length < 2) return;
  const doc = element.ownerDocument || payload.document;

  if (hookName === 'beforeTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = findSectionElement(element, section);
      if (el && el.parentNode) {
        // Non-first sections always get a break; a styled first section gets a
        // temporary marked break that is removed in afterTransform.
        if (i > 0 || section.style) {
          const hr = doc.createElement('hr');
          if (section.style) hr.setAttribute(MARKER, section.id);
          el.parentNode.insertBefore(hr, el);
        }
      }
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (section.style) {
        const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
        const meta = WebImporter.Blocks.createBlock(doc, {
          name: 'Section Metadata',
          cells: { style: section.style },
        });

        if (marker) {
          // Section Metadata goes at the end of the section: right before the
          // next section break in document order (breaks can sit at different
          // nesting depths, e.g. inside .news-events), or at the end of the
          // container for the last.
          const breaks = [...element.querySelectorAll('hr')];
          const next = breaks[breaks.indexOf(marker) + 1] || null;
          if (next) {
            next.parentNode.insertBefore(meta, next);
          } else {
            marker.parentNode.appendChild(meta);
          }
          if (i === 0) {
            marker.remove();
          } else {
            marker.removeAttribute(MARKER);
          }
        } else {
          const el = findSectionElement(element, section);
          if (el && el.parentNode) el.after(meta);
        }
      }
    }
  }
}
