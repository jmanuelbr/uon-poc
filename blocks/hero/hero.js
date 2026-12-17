/**
 * Hero block: the banner image is the page's Largest Contentful Paint candidate, so it is
 * fetched eagerly and with high priority.
 * @param {Element} block The hero block element
 */
export default function decorate(block) {
  const img = block.querySelector('picture img');
  if (!img) return;
  img.loading = 'eager';
  img.fetchPriority = 'high';
}
