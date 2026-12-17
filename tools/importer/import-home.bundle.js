/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-home.js
  var import_home_exports = {};
  __export(import_home_exports, {
    default: () => import_home_default
  });

  // tools/importer/parsers/hero.js
  function parse(element, { document }) {
    const hint = (name) => document.createComment(` field:${name} `);
    const image = element.querySelector("img.desktop-banner-image") || element.querySelector("img:not(.mobile-banner-image)");
    const sourceTitle = element.querySelector("h1, .banner-title");
    let heading = null;
    if (sourceTitle) {
      const spans = [...sourceTitle.querySelectorAll("span")];
      const parts = spans.length ? spans.map((s) => s.textContent.replace(/\s+/g, " ").trim()).filter(Boolean) : [sourceTitle.textContent.replace(/\s+/g, " ").trim()];
      heading = document.createElement("h1");
      heading.textContent = parts.join(" ");
    }
    const text = element.querySelector(".banner-text");
    const cta = element.querySelector(".banner-content a[href]");
    const imageCell = [];
    if (image) {
      imageCell.push(hint("image"), image);
    }
    const textCell = [hint("text")];
    if (heading) textCell.push(heading);
    if (text) textCell.push(text);
    if (cta) {
      const p = document.createElement("p");
      p.append(cta);
      textCell.push(p);
    }
    const cells = [[imageCell], [textCell]];
    const block = WebImporter.Blocks.createBlock(document, { name: "hero", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/search.js
  var SEARCH_URL = "https://www.nottingham.ac.uk/study/search-results.html";
  function parse2(element, { document }) {
    const a = document.createElement("a");
    a.href = SEARCH_URL;
    a.textContent = SEARCH_URL;
    const cells = [[[document.createComment(" field:index "), a]]];
    const block = WebImporter.Blocks.createBlock(document, { name: "search", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards.js
  function parse3(element, { document }) {
    const hint = (name) => document.createComment(` field:${name} `);
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const linkParagraph = (a) => {
      const p = document.createElement("p");
      p.append(a);
      return p;
    };
    const cells = [];
    const addCard = (img, textEls) => {
      const imageCell = img ? [hint("image"), img] : "";
      const content = textEls.filter(Boolean);
      const textCell = content.length ? [hint("text"), ...content] : "";
      cells.push([imageCell, textCell]);
    };
    const notCloned = (el) => !el.closest(".slick-cloned");
    const hasLargeLogos = !!element.querySelector(".large-display-icons");
    const logoSelector = hasLargeLogos ? ".large-display-icons img.partner-icon" : "img.partner-icon";
    const items = [...element.querySelectorAll(
      `.campaign-tile, .ranking-tile, .imageWhiteCTA-card, .vertical-card, ${logoSelector}`
    )].filter(notCloned);
    items.forEach((item) => {
      if (item.matches(".campaign-tile")) {
        const title = item.querySelector("h1, h2, h3, h4, h5, h6");
        const text = [...item.querySelectorAll(":scope > p")];
        const links = [...item.querySelectorAll(".campaign-tile-links a[href], :scope > a[href]")];
        addCard(null, [title, ...text, ...links.map(linkParagraph)]);
        return;
      }
      if (item.matches(".ranking-tile")) {
        const els = [];
        const rTitle = item.querySelector(".ranking-title");
        if (rTitle && clean(rTitle.textContent)) {
          const p = document.createElement("p");
          p.textContent = clean(rTitle.textContent);
          els.push(p);
        }
        const rText = item.querySelector(".ranking-text");
        if (rText) {
          const ps = [...rText.querySelectorAll(":scope > p")];
          if (ps.length) els.push(...ps);
          else if (clean(rText.textContent)) {
            const p = document.createElement("p");
            p.innerHTML = rText.innerHTML;
            els.push(p);
          }
        }
        addCard(null, els);
        return;
      }
      if (item.matches(".imageWhiteCTA-card")) {
        const img = item.querySelector("img");
        const links = [...item.querySelectorAll("a[href]")];
        addCard(img, links.map(linkParagraph));
        return;
      }
      if (item.matches(".vertical-card")) {
        const img = item.querySelector("img.vertical-card-img:not(.d-md-none)") || item.querySelector("img:not(.d-md-none)");
        const content = item.querySelector(".card-content") || item;
        const els = [];
        const date = content.querySelector(".date, .news-date, .news-category, .category");
        if (date) {
          const parts = [...date.children].length ? [...date.children].map((c) => clean(c.textContent)).filter(Boolean) : [clean(date.textContent)];
          if (parts.length) {
            const p = document.createElement("p");
            p.textContent = parts.join(" ");
            els.push(p);
          }
        }
        const title = content.querySelector("h1, h2, h3, h4, h5, h6");
        if (title) els.push(title);
        els.push(...content.querySelectorAll(":scope > p"));
        [...content.querySelectorAll(":scope > a[href]")].forEach((a) => els.push(linkParagraph(a)));
        addCard(img, els);
        return;
      }
      if (item.matches("img.partner-icon")) {
        const link = item.closest("a[href]");
        let textEls = [];
        if (link) {
          const a = document.createElement("a");
          a.href = link.getAttribute("href");
          a.textContent = clean(link.getAttribute("title")) || clean(item.getAttribute("alt")) || a.href;
          textEls = [linkParagraph(a)];
        }
        addCard(item, textEls);
      }
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns.js
  function parse4(element, { document }) {
    const cols = [...element.children].filter((c) => /\bcol-/.test(c.className));
    const columns = cols.length ? cols : [...element.children];
    const row = columns.map((col) => {
      const cell = [];
      col.querySelectorAll("h1, h2, h3, h4, h5, h6, p, img, a[href]").forEach((el) => {
        if (el.parentElement && el.parentElement.closest("h1, h2, h3, h4, h5, h6, p")) return;
        if (el.tagName === "A") {
          const p = document.createElement("p");
          p.append(el);
          cell.push(p);
        } else {
          cell.push(el);
        }
      });
      return cell;
    });
    while (row.length < 2) row.push("");
    const cells = [row];
    const block = WebImporter.Blocks.createBlock(document, { name: "columns", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/nottingham-cleanup.js
  var ORIGIN = "https://www.nottingham.ac.uk";
  function removeAll(root, selectors) {
    selectors.forEach((sel) => {
      root.querySelectorAll(sel).forEach((el) => el.remove());
    });
  }
  function absolutize(value) {
    if (!value) return value;
    const v = value.trim();
    if (v.startsWith("//")) return `https:${v}`;
    if (v.startsWith("/")) return `${ORIGIN}${v}`;
    return v;
  }
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      removeAll(element, [
        "div.headerv2-component",
        "#footer",
        ".aspNetHidden",
        "#__VIEWSTATE",
        "#__VIEWSTATEGENERATOR",
        "#__VIEWSTATEENCRYPTED",
        "#__EVENTVALIDATION",
        "#onetrust-consent-sdk",
        "iframe",
        'img[width="1"][height="1"]'
      ]);
      removeAll(element, [
        ".homepage-hero-banner .gradient-overlay",
        ".homepage-hero-banner .mobile-banner-image"
      ]);
      removeAll(element, [".search-section .submit-validation"]);
      removeAll(element, [
        ".slick-cloned",
        ".slick-prev",
        ".slick-next",
        ".slick-dots"
      ]);
      removeAll(element, [
        ".news-section div.d-md-none",
        ".events-section div.d-md-none"
      ]);
      removeAll(element, [".homepage-partnerships div.d-md-none"]);
      const doc = element.ownerDocument || payload.document;
      const walker = doc.createTreeWalker(
        element,
        128
        /* NodeFilter.SHOW_COMMENT */
      );
      const comments = [];
      while (walker.nextNode()) comments.push(walker.currentNode);
      comments.forEach((c) => c.remove());
    }
    if (hookName === "afterTransform") {
      removeAll(element, [
        "script",
        "style",
        "noscript",
        "link",
        "iframe",
        'input[type="hidden"]'
      ]);
      element.querySelectorAll("a[href]").forEach((a) => {
        a.setAttribute("href", absolutize(a.getAttribute("href")));
      });
      element.querySelectorAll("img[src]").forEach((img) => {
        img.setAttribute("src", absolutize(img.getAttribute("src")));
      });
      element.querySelectorAll("*").forEach((el) => {
        ["onclick", "data-track", "data-tracking", "data-gtm", "data-analytics", "data-slick-index", "aria-hidden", "tabindex"].forEach((attr) => el.removeAttribute(attr));
      });
    }
  }

  // tools/importer/transformers/nottingham-sections.js
  var MARKER = "data-excat-section-id";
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
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && Array.isArray(template.sections) ? template.sections : [];
    if (sections.length < 2) return;
    const doc = element.ownerDocument || payload.document;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionElement(element, section);
        if (el && el.parentNode) {
          if (i > 0 || section.style) {
            const hr = doc.createElement("hr");
            if (section.style) hr.setAttribute(MARKER, section.id);
            el.parentNode.insertBefore(hr, el);
          }
        }
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (section.style) {
          const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
          const meta = WebImporter.Blocks.createBlock(doc, {
            name: "Section Metadata",
            cells: { style: section.style }
          });
          if (marker) {
            const breaks = [...element.querySelectorAll("hr")];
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

  // tools/importer/transformers/nottingham-dam-images.js
  var DAM_ROOT = "/content/dam/uon-poc";
  var SOURCE_HOSTS = ["www.nottingham.ac.uk", "nottingham.ac.uk"];
  function damFileName(url) {
    const base = url.split("#")[0].split("?")[0].split("/").pop() || "";
    return base.replace(/\.x[0-9a-f]{8}(?=\.[a-z0-9]+$)/i, "").toLowerCase();
  }
  function transform3(hookName, element, payload) {
    if (hookName !== "afterTransform") return;
    const params = payload.params || {};
    params.damImages = params.damImages || [];
    element.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src");
      if (!src) return;
      const original = params.originalURL || payload.url;
      let url;
      try {
        url = new URL(src, original);
      } catch (e) {
        return;
      }
      const fetchHost = (() => {
        try {
          return new URL(payload.url).hostname;
        } catch (e) {
          return "";
        }
      })();
      if (!SOURCE_HOSTS.includes(url.hostname) && url.hostname !== fetchHost) return;
      const name = damFileName(url.href);
      if (!name) return;
      const download = new URL(`${url.pathname}${url.search}`, new URL(original).origin).href;
      const path = `${DAM_ROOT}/${name}`;
      img.setAttribute("src", path);
      if (!params.damImages.some((d) => d.path === path)) params.damImages.push({ src: download, path });
    });
  }

  // tools/importer/import-home.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    hero: parse,
    search: parse2,
    cards: parse3,
    columns: parse4
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var damTransformers = [transform3];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_home_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      WebImporter.rules.createMetadata(main, document);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      executeTransformers("afterTransform", main, payload, damTransformers);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
        executeTransformers("afterTransform", element, payload, damTransformers);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: {
          title: document.title,
          template: PAGE_TEMPLATE.name,
          blocks: pageBlocks.map((b) => b.name),
          damImages: JSON.stringify(params.damImages || [])
        }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_home_exports);
})();
