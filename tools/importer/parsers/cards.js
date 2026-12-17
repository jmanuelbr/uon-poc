/* eslint-disable */
/* global WebImporter */

/**
 * Parser for the existing "cards" block (xwalk card item model:
 * image, imageAlt, text). One row per card: [image cell, text cell];
 * the image cell stays empty for cards without an image.
 *
 * Handles six source shapes on the homepage:
 *  - .homepage-campaign-tiles .row          -> .campaign-tile (no image)
 *  - .homepage-rankings .row                -> .ranking-tile (no image)
 *  - .homepage-image-cta-row .row           -> .imageWhiteCTA-card (image + CTA)
 *  - .news-section .news-carousel           -> .slick-slide:not(.slick-cloned) .vertical-card
 *  - .events-section .row.g-4               -> .vertical-card (image + date + title + link)
 *  - .homepage-partnerships .partnerships-container -> .large-display-icons img.partner-icon
 */
export default function parse(element, { document }) {
  const hint = (name) => document.createComment(` field:${name} `);
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

  const linkParagraph = (a) => {
    const p = document.createElement('p');
    p.append(a);
    return p;
  };

  const cells = [];
  const addCard = (img, textEls) => {
    const imageCell = img ? [hint('image'), img] : '';
    const content = textEls.filter(Boolean);
    const textCell = content.length ? [hint('text'), ...content] : '';
    cells.push([imageCell, textCell]);
  };

  const notCloned = (el) => !el.closest('.slick-cloned');

  // Collect items in document order across all supported shapes.
  const hasLargeLogos = !!element.querySelector('.large-display-icons');
  const logoSelector = hasLargeLogos ? '.large-display-icons img.partner-icon' : 'img.partner-icon';
  const items = [...element.querySelectorAll(
    `.campaign-tile, .ranking-tile, .imageWhiteCTA-card, .vertical-card, ${logoSelector}`,
  )].filter(notCloned);

  items.forEach((item) => {
    // Campaign tile: H2 title, paragraph, link(s).
    if (item.matches('.campaign-tile')) {
      const title = item.querySelector('h1, h2, h3, h4, h5, h6');
      const text = [...item.querySelectorAll(':scope > p')];
      const links = [...item.querySelectorAll('.campaign-tile-links a[href], :scope > a[href]')];
      addCard(null, [title, ...text, ...links.map(linkParagraph)]);
      return;
    }

    // Rankings tile: ranking title as a paragraph + ranking text paragraphs.
    if (item.matches('.ranking-tile')) {
      const els = [];
      const rTitle = item.querySelector('.ranking-title');
      if (rTitle && clean(rTitle.textContent)) {
        const p = document.createElement('p');
        p.textContent = clean(rTitle.textContent);
        els.push(p);
      }
      const rText = item.querySelector('.ranking-text');
      if (rText) {
        const ps = [...rText.querySelectorAll(':scope > p')];
        if (ps.length) els.push(...ps);
        else if (clean(rText.textContent)) {
          const p = document.createElement('p');
          p.innerHTML = rText.innerHTML;
          els.push(p);
        }
      }
      addCard(null, els);
      return;
    }

    // Image + white CTA button.
    if (item.matches('.imageWhiteCTA-card')) {
      const img = item.querySelector('img');
      const links = [...item.querySelectorAll('a[href]')];
      addCard(img, links.map(linkParagraph));
      return;
    }

    // Vertical cards: news slides and events.
    if (item.matches('.vertical-card')) {
      // Desktop crop only; skip the mobile (d-md-none) crop.
      const img = item.querySelector('img.vertical-card-img:not(.d-md-none)')
        || item.querySelector('img:not(.d-md-none)');
      const content = item.querySelector('.card-content') || item;
      const els = [];

      // Date (events) / date-category (news, if present).
      const date = content.querySelector('.date, .news-date, .news-category, .category');
      if (date) {
        const parts = [...date.children].length
          ? [...date.children].map((c) => clean(c.textContent)).filter(Boolean)
          : [clean(date.textContent)];
        if (parts.length) {
          const p = document.createElement('p');
          p.textContent = parts.join(' ');
          els.push(p);
        }
      }

      const title = content.querySelector('h1, h2, h3, h4, h5, h6');
      if (title) els.push(title);
      els.push(...content.querySelectorAll(':scope > p'));
      [...content.querySelectorAll(':scope > a[href]')].forEach((a) => els.push(linkParagraph(a)));

      addCard(img, els);
      return;
    }

    // Partnership logo: image (alt kept) + link when the logo is linked.
    if (item.matches('img.partner-icon')) {
      const link = item.closest('a[href]');
      let textEls = [];
      if (link) {
        const a = document.createElement('a');
        a.href = link.getAttribute('href');
        a.textContent = clean(link.getAttribute('title')) || clean(item.getAttribute('alt')) || a.href;
        textEls = [linkParagraph(a)];
      }
      addCard(item, textEls);
    }
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards', cells });
  element.replaceWith(block);
}
