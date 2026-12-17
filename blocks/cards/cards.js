import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const GENERIC_LINK_TEXT = /^(read more|learn more|find out more|more|discover more)$/i;

export default function decorate(block) {
  /* change to ul, li */
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    moveInstrumentation(row, li);
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) div.className = 'cards-card-image';
      else div.className = 'cards-card-body';
    });
    ul.append(li);
  });
  ul.querySelectorAll('picture > img').forEach((img) => {
    // Only images served by this site go through the media optimizer. Cross-origin images
    // (e.g. still on the source server) keep their own URL: appending optimizer parameters
    // there loses PNG transparency and the source's crop parameters.
    const { origin } = new URL(img.src, window.location.href);
    if (origin !== window.location.origin) return;
    const optimizedPic = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimizedPic.querySelector('img'));
    img.closest('picture').replaceWith(optimizedPic);
  });
  // generic link text ("Read more") gets the card's heading as hidden context, so every link has
  // a distinct accessible name that still starts with its visible text
  ul.querySelectorAll('li').forEach((li) => {
    const heading = li.querySelector('h1, h2, h3, h4, h5, h6');
    if (!heading) return;
    li.querySelectorAll('a').forEach((a) => {
      if (!GENERIC_LINK_TEXT.test(a.textContent.trim())) return;
      const context = document.createElement('span');
      context.className = 'cards-visually-hidden';
      context.textContent = `: ${heading.textContent.trim()}`;
      // the link becomes the hidden span's containing block, so it stays inside scrolling rows
      a.classList.add('cards-link-with-context');
      a.append(context);
    });
  });
  block.textContent = '';
  block.append(ul);
}
