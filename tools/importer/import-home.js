/* eslint-disable */
/* global WebImporter */

import heroParser from './parsers/hero.js';
import searchParser from './parsers/search.js';
import cardsParser from './parsers/cards.js';
import columnsParser from './parsers/columns.js';
import cleanupTransformer from './transformers/nottingham-cleanup.js';
import sectionsTransformer from './transformers/nottingham-sections.js';
import damImagesTransformer from './transformers/nottingham-dam-images.js';

const PAGE_TEMPLATE = {
  "name": "home",
  "urls": [
    "https://www.nottingham.ac.uk/"
  ],
  "representativeUrl": "https://www.nottingham.ac.uk/",
  "description": "University of Nottingham homepage: hero banner, course finder, campaign tiles, rankings, research, news, events and partnerships. Strict reuse of existing hero, search, cards and columns blocks; instances are told apart by section styles.",
  "urlPattern": "/",
  "blocks": [
    {
      "name": "hero",
      "instances": [
        ".homepage-hero-banner .banner-background"
      ]
    },
    {
      "name": "search",
      "instances": [
        ".homepage-hero-banner .search-section .search-content > .row"
      ]
    },
    {
      "name": "cards",
      "instances": [
        ".homepage-campaign-tiles .row",
        ".homepage-rankings .row",
        ".homepage-image-cta-row .row",
        ".news-section .news-carousel",
        ".events-section .row.g-4",
        ".homepage-partnerships .partnerships-container"
      ]
    },
    {
      "name": "columns",
      "instances": [
        ".homepage-image-cta-block .row"
      ]
    }
  ],
  "sections": [
    {
      "id": "rc2",
      "name": "Hero banner",
      "selector": [
        ".homepage-hero-banner .banner-background"
      ],
      "style": null,
      "blocks": [
        "hero"
      ],
      "defaultContent": []
    },
    {
      "id": "rc3",
      "name": "Course finder",
      "selector": [
        ".homepage-hero-banner .search-section"
      ],
      "style": "course-finder",
      "blocks": [
        "search"
      ],
      "defaultContent": [
        ".search-section-title"
      ]
    },
    {
      "id": "rc4",
      "name": "Campaign tiles",
      "selector": [
        ".homepage-campaign-tiles"
      ],
      "style": "campaign",
      "blocks": [
        "cards"
      ],
      "defaultContent": []
    },
    {
      "id": "rc5",
      "name": "Rankings",
      "selector": [
        ".homepage-rankings"
      ],
      "style": "stats",
      "blocks": [
        "cards"
      ],
      "defaultContent": []
    },
    {
      "id": "rc6",
      "name": "Research",
      "selector": [
        ".homepage-bg-container"
      ],
      "style": "cream, research",
      "blocks": [
        "columns",
        "cards"
      ],
      "defaultContent": [
        ".homepage-bg-container > .container > h2"
      ]
    },
    {
      "id": "rc7",
      "name": "University news",
      "selector": [
        ".news-events .news-section"
      ],
      "style": "news",
      "blocks": [
        "cards"
      ],
      "defaultContent": [
        ".news-section .row.mb-5 .news-events-title",
        ".news-section .row.mb-5 .news-events-all-link"
      ]
    },
    {
      "id": "rc8",
      "name": "Featured events",
      "selector": [
        ".news-events .events-section"
      ],
      "style": "cream, events",
      "blocks": [
        "cards"
      ],
      "defaultContent": [
        ".events-section .row.mb-5 .news-events-title",
        ".events-section .row.mb-5 .news-events-all-link"
      ]
    },
    {
      "id": "rc9",
      "name": "Partnerships",
      "selector": [
        ".homepage-partnerships"
      ],
      "style": "logos",
      "blocks": [
        "cards"
      ],
      "defaultContent": []
    }
  ]
};

const parsers = {
  hero: heroParser,
  search: searchParser,
  cards: cardsParser,
  columns: columnsParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (nottingham-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
// Image URLs are mapped to the AEM DAM folder; run separately, after adjustImageUrls.
const damTransformers = [damImagesTransformer];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
    executeTransformers('afterTransform', main, payload, damTransformers);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      executeTransformers('afterTransform', element, payload, damTransformers);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: {
        title: document.title,
        template: PAGE_TEMPLATE.name,
        blocks: pageBlocks.map((b) => b.name),
        damImages: JSON.stringify(params.damImages || []),
      },
    }, ...params.fragments];
  },
};
