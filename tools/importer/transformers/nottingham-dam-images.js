/* eslint-disable */
/* global WebImporter */

/**
 * DAM image transformer for www.nottingham.ac.uk.
 *
 * Rewrites source-site image URLs to their AEM Assets location under /content/dam/uon-poc,
 * so Universal Editor image references point at the site's DAM folder. Each rewrite is
 * recorded in payload.params.damImages ({ src, path }); the import script copies that list
 * into the page report, and tools/importer/download-dam-images.mjs downloads the files into
 * content/content/dam/uon-poc (served locally as /content/dam/uon-poc/...).
 *
 * File name = source file name, lower-cased, without the source CMS version hash
 * ("Microscope.xc38aa90b.jpg" -> "microscope.jpg"). The full source URL (including crop
 * parameters) is kept as the download URL, so the DAM file matches what the source shows.
 *
 * The import script runs this transformer's afterTransform from its own list (damTransformers),
 * right after WebImporter.rules.adjustImageUrls, which would otherwise turn the site-relative
 * DAM path back into an absolute source URL.
 */
export const DAM_ROOT = '/content/dam/uon-poc';
const SOURCE_HOSTS = ['www.nottingham.ac.uk', 'nottingham.ac.uk'];

export function damFileName(url) {
  const base = url.split('#')[0].split('?')[0].split('/').pop() || '';
  return base.replace(/\.x[0-9a-f]{8}(?=\.[a-z0-9]+$)/i, '').toLowerCase();
}

export default function transform(hookName, element, payload) {
  if (hookName !== 'afterTransform') return;
  const params = payload.params || {};
  params.damImages = params.damImages || [];
  element.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (!src) return;
    const original = params.originalURL || payload.url;
    let url;
    try { url = new URL(src, original); } catch { return; }
    // adjustImageUrls may have swapped the source host for the import's fetch host
    const fetchHost = (() => { try { return new URL(payload.url).hostname; } catch { return ''; } })();
    if (!SOURCE_HOSTS.includes(url.hostname) && url.hostname !== fetchHost) return;
    const name = damFileName(url.href);
    if (!name) return;
    const download = new URL(`${url.pathname}${url.search}`, new URL(original).origin).href;
    const path = `${DAM_ROOT}/${name}`;
    img.setAttribute('src', path);
    if (!params.damImages.some((d) => d.path === path)) params.damImages.push({ src: download, path });
  });
}
