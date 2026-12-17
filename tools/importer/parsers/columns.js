/* eslint-disable */
/* global WebImporter */

/**
 * Parser for the existing "columns" block (xwalk columns; cells hold
 * text/image/button/title, no field hints).
 * Source: .homepage-image-cta-block .row
 * One row, two cells in source order: navy text panel (heading, text, CTA),
 * microscope image.
 */
export default function parse(element, { document }) {
  const cols = [...element.children].filter((c) => /\bcol-/.test(c.className));
  const columns = cols.length ? cols : [...element.children];

  const row = columns.map((col) => {
    const cell = [];
    col.querySelectorAll('h1, h2, h3, h4, h5, h6, p, img, a[href]').forEach((el) => {
      // Skip links/images nested inside an already collected heading/paragraph.
      if (el.parentElement && el.parentElement.closest('h1, h2, h3, h4, h5, h6, p')) return;
      if (el.tagName === 'A') {
        const p = document.createElement('p');
        p.append(el);
        cell.push(p);
      } else {
        cell.push(el);
      }
    });
    return cell;
  });

  while (row.length < 2) row.push('');

  const cells = [row];
  const block = WebImporter.Blocks.createBlock(document, { name: 'columns', cells });
  element.replaceWith(block);
}
