/* eslint-disable */
/* global WebImporter */

/**
 * Cleanup transformer for www.nottingham.ac.uk.
 * Removes non-authorable chrome (global header, footer, ASP.NET hidden
 * fields, OneTrust consent UI, tracking iframes), responsive/carousel
 * duplicates that would otherwise be parsed twice, and makes root-relative
 * links and images absolute.
 */
const ORIGIN = 'https://www.nottingham.ac.uk';

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  });
}

function absolutize(value) {
  if (!value) return value;
  const v = value.trim();
  if (v.startsWith('//')) return `https:${v}`;
  if (v.startsWith('/')) return `${ORIGIN}${v}`;
  return v;
}

export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    // Global chrome and non-authorable widgets (affect block matching).
    removeAll(element, [
      'div.headerv2-component',
      '#footer',
      '.aspNetHidden',
      '#__VIEWSTATE',
      '#__VIEWSTATEGENERATOR',
      '#__VIEWSTATEENCRYPTED',
      '#__EVENTVALIDATION',
      '#onetrust-consent-sdk',
      'iframe',
      'img[width="1"][height="1"]',
    ]);

    // Hero: the hero model holds a single image; keep .desktop-banner-image.
    removeAll(element, [
      '.homepage-hero-banner .gradient-overlay',
      '.homepage-hero-banner .mobile-banner-image',
    ]);

    // Course finder: empty client-side validation container.
    removeAll(element, ['.search-section .submit-validation']);

    // Slick carousel chrome and cloned duplicate slides.
    removeAll(element, [
      '.slick-cloned',
      '.slick-prev',
      '.slick-next',
      '.slick-dots',
    ]);

    // Duplicated mobile "See all news/events" link wrappers
    // (desktop versions live in .row.mb-5 and are kept as default content).
    removeAll(element, [
      '.news-section div.d-md-none',
      '.events-section div.d-md-none',
    ]);

    // Duplicated mobile partnership logo set (desktop set is kept).
    removeAll(element, ['.homepage-partnerships div.d-md-none']);

    // Source HTML comments (GTM / Adobe Target notes, layout notes).
    // Safe here: parsers have not yet written XWalk field hints.
    const doc = element.ownerDocument || payload.document;
    const walker = doc.createTreeWalker(element, 128 /* NodeFilter.SHOW_COMMENT */);
    const comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach((c) => c.remove());
  }

  if (hookName === 'afterTransform') {
    removeAll(element, [
      'script',
      'style',
      'noscript',
      'link',
      'iframe',
      'input[type="hidden"]',
    ]);

    // Make root-relative and protocol-relative links/images absolute.
    element.querySelectorAll('a[href]').forEach((a) => {
      a.setAttribute('href', absolutize(a.getAttribute('href')));
    });
    element.querySelectorAll('img[src]').forEach((img) => {
      img.setAttribute('src', absolutize(img.getAttribute('src')));
    });

    // Strip tracking / framework attributes.
    element.querySelectorAll('*').forEach((el) => {
      ['onclick', 'data-track', 'data-tracking', 'data-gtm', 'data-analytics', 'data-slick-index', 'aria-hidden', 'tabindex']
        .forEach((attr) => el.removeAttribute(attr));
    });
  }
}
