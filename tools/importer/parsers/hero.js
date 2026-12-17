/* eslint-disable */
/* global WebImporter */

/**
 * Parser for the existing "hero" block (xwalk model: image, imageAlt, text).
 * Source: .homepage-hero-banner .banner-background
 * Row 1: image (desktop crop; imageAlt collapses into the img alt).
 * Row 2: text (H1 joined from its span lines, banner text, "Apply now" CTA link).
 */
export default function parse(element, { document }) {
  const hint = (name) => document.createComment(` field:${name} `);

  // Image: desktop banner only (the hero model holds a single image;
  // the mobile crop is intentionally dropped per strict-reuse decision).
  const image = element.querySelector('img.desktop-banner-image')
    || element.querySelector('img:not(.mobile-banner-image)');

  // Heading: join non-empty span lines with single spaces.
  const sourceTitle = element.querySelector('h1, .banner-title');
  let heading = null;
  if (sourceTitle) {
    const spans = [...sourceTitle.querySelectorAll('span')];
    const parts = spans.length
      ? spans.map((s) => s.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean)
      : [sourceTitle.textContent.replace(/\s+/g, ' ').trim()];
    heading = document.createElement('h1');
    heading.textContent = parts.join(' ');
  }

  const text = element.querySelector('.banner-text');
  const cta = element.querySelector('.banner-content a[href]');

  const imageCell = [];
  if (image) {
    imageCell.push(hint('image'), image);
  }

  const textCell = [hint('text')];
  if (heading) textCell.push(heading);
  if (text) textCell.push(text);
  if (cta) {
    const p = document.createElement('p');
    p.append(cta);
    textCell.push(p);
  }

  const cells = [[imageCell], [textCell]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'hero', cells });
  element.replaceWith(block);
}
