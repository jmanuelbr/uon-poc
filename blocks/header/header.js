/*
 * Header block: logo, site search and a full-screen flyout navigation.
 * All copy, links and images come from the nav fragment (nav.plain.html); this file only builds
 * the controls (search form, buttons) and the behaviour around that content.
 */

// mobile-first: desktop layout from 900px
const isDesktop = window.matchMedia('(width >= 900px)');

let idCounter = 0;
const uid = (prefix) => {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
};

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value === false || value === null || value === undefined) return;
    if (key === 'className') node.className = value;
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, value);
  });
  children.flat().forEach((child) => {
    if (child === null || child === undefined) return;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  });
  return node;
}

/**
 * Fetches the nav fragment. Metadata-independent: /content first (local preview), then the site
 * root (Document Authoring / Edge Delivery).
 * @returns {Promise<{doc: Element, base: string}|null>}
 */
async function fetchNav() {
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const html = await resp.text();
  const doc = document.createElement('div');
  doc.innerHTML = html;
  return { doc, base: resp.url };
}

/** Rewrites relative image paths so they resolve against the fragment's own URL. */
function resolveImages(root, base) {
  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/)/.test(src)) img.src = new URL(src, base).href;
  });
}

/** Splits the fragment's top-level sections by what they contain. */
function classifySections(doc) {
  const sections = [...doc.children].filter((child) => child.tagName === 'DIV');
  const brand = sections.find((s) => s.querySelector('img'));
  const menu = sections.find((s) => s !== brand && s.querySelector('h2'));
  const search = sections.find((s) => s !== brand && s !== menu
    && s.querySelectorAll('a').length === 1 && /search/i.test(s.querySelector('a').href));
  const utility = sections.filter((s) => ![brand, menu, search].includes(s));
  return {
    brand, search, menu, utility,
  };
}

function buildBrand(section) {
  const link = section?.querySelector('a');
  const img = section?.querySelector('img');
  if (!img) return null;
  const brand = el('a', {
    className: 'nav-brand',
    href: link?.getAttribute('href') || '/',
    'aria-label': img.alt ? `Go to ${img.alt.replace(/\s*logo$/i, '')} homepage` : 'Go to homepage',
  });
  img.removeAttribute('width');
  img.removeAttribute('height');
  img.loading = 'eager';
  img.className = 'nav-brand-logo';
  brand.append(img);
  return brand;
}

function buildSearch(section) {
  const link = section?.querySelector('a');
  if (!link) return { form: null, opener: null };
  const inputId = uid('nav-search-input');
  const input = el('input', {
    id: inputId,
    type: 'search',
    name: 'q',
    placeholder: link.textContent.trim(),
    'aria-label': link.textContent.trim(),
    autocomplete: 'off',
  });
  const clear = el('button', { type: 'button', className: 'nav-search-clear', hidden: true }, 'Clear');
  const close = el('button', { type: 'button', className: 'nav-search-close', 'aria-label': 'Close search' });
  const form = el(
    'form',
    {
      className: 'nav-search', role: 'search', 'aria-label': 'Site search', action: link.href, method: 'get',
    },
    el('label', { for: inputId, className: 'nav-visually-hidden' }, 'Search'),
    el('div', { className: 'nav-search-bar' }, el('span', { className: 'nav-search-icon', 'aria-hidden': 'true' }), input, clear),
    close,
  );
  const opener = el('button', { type: 'button', className: 'nav-search-open', 'aria-label': 'Open search bar' });

  input.addEventListener('input', () => { clear.hidden = !input.value; });
  clear.addEventListener('click', () => {
    input.value = '';
    clear.hidden = true;
    input.focus();
  });
  form.addEventListener('submit', (e) => {
    if (!input.value.trim()) e.preventDefault();
  });
  return {
    form, opener, close, input,
  };
}

/**
 * Builds the level-1 list and level-2 panels from the menu section:
 * h2 = level-1 item, h3 = column title, following ul = column links.
 */
function buildMenu(section) {
  const list = el('ul', { className: 'nav-level-1', 'aria-label': 'Main menu' });
  let current = null;
  let column = null;
  [...(section?.children || [])].forEach((node) => {
    if (node.tagName === 'H2') {
      const panelId = uid('nav-panel');
      const label = node.textContent.trim();
      const button = el('button', {
        type: 'button', className: 'nav-level-1-btn', 'aria-controls': panelId, 'aria-expanded': 'false',
      }, label);
      const content = el('div', { className: 'nav-level-2-content' });
      const panel = el('div', {
        id: panelId, className: 'nav-level-2', role: 'group', 'aria-label': `${label} submenu`, 'aria-hidden': 'true',
      }, content);
      current = { content };
      column = null;
      list.append(el('li', { className: 'nav-level-1-item' }, button, panel));
    } else if (node.tagName === 'H3' && current) {
      const title = node.textContent.trim();
      // the title is static on desktop; below desktop it becomes a single-open accordion toggle
      column = el(
        'div',
        { className: 'nav-column' },
        el('span', { className: 'nav-column-title' }, title),
        el('button', { type: 'button', className: 'nav-column-toggle', 'aria-expanded': 'false' }, title),
      );
      current.content.append(column);
    } else if (node.tagName === 'UL' && current) {
      if (!column) {
        column = el('div', { className: 'nav-column' });
        current.content.append(column);
      }
      node.className = 'nav-column-links';
      node.id = uid('nav-column-links');
      column.querySelector('.nav-column-toggle')?.setAttribute('aria-controls', node.id);
      column.append(node);
      column = null;
    }
  });
  return list;
}

function buildUtility(sections) {
  const wrap = el('div', { className: 'nav-utility' });
  sections.forEach((section) => {
    section.querySelectorAll(':scope > ul').forEach((ul) => {
      ul.className = 'nav-utility-links';
      wrap.append(ul);
    });
  });
  return wrap.children.length ? wrap : null;
}

function setActive(nav, button) {
  nav.querySelectorAll('.nav-level-1-btn').forEach((btn) => {
    const active = btn === button;
    btn.setAttribute('aria-expanded', active ? 'true' : 'false');
    btn.closest('li').classList.toggle('is-active', active);
    const panel = nav.querySelector(`#${btn.getAttribute('aria-controls')}`);
    if (panel) panel.setAttribute('aria-hidden', active ? 'false' : 'true');
  });
}

function setColumnOpen(column, open) {
  column.classList.toggle('is-open', open);
  column.querySelector('.nav-column-toggle')?.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function resetLevels(nav) {
  nav.querySelectorAll('.nav-column').forEach((column) => setColumnOpen(column, false));
  nav.classList.remove('is-drilled');
  const back = nav.querySelector('.nav-back');
  if (back) back.hidden = true;
  if (isDesktop.matches) {
    const first = nav.querySelector('.nav-level-1-btn');
    if (first) setActive(nav, first);
  } else {
    setActive(nav, null);
  }
}

function toggleMenu(nav, force = null) {
  const toggle = nav.querySelector('.nav-menu-toggle');
  const flyout = nav.querySelector('.nav-flyout');
  const open = force !== null ? force : toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Menu - Open navigation');
  nav.classList.toggle('is-open', open);
  flyout.setAttribute('aria-hidden', open ? 'false' : 'true');
  flyout.inert = !open;
  document.body.classList.toggle('nav-open', open);
  if (open) resetLevels(nav);
  const status = nav.querySelector('.nav-status');
  if (status) status.textContent = open ? 'Navigation menu opened' : 'Navigation menu closed';
}

function toggleSearch(nav, force = null) {
  const open = force !== null ? force : !nav.classList.contains('is-search-open');
  nav.classList.toggle('is-search-open', open);
  if (open) nav.querySelector('.nav-search input')?.focus();
}

/** Hides the bar while scrolling down and brings it back on scroll up. */
function watchScroll(wrapper, nav) {
  let lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const hide = y > lastY && y > wrapper.offsetHeight && !nav.classList.contains('is-open');
    wrapper.classList.toggle('is-hidden', hide);
    lastY = y;
  }, { passive: true });
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const fragment = await fetchNav();
  block.textContent = '';
  if (!fragment) return;
  const { doc, base } = fragment;
  resolveImages(doc, base);
  const {
    brand, search, menu, utility,
  } = classifySections(doc);

  const flyoutId = uid('nav-flyout');
  const searchParts = buildSearch(search);
  const toggle = el('button', {
    type: 'button',
    className: 'nav-menu-toggle',
    'aria-controls': flyoutId,
    'aria-expanded': 'false',
    'aria-label': 'Menu - Open navigation',
  }, el('span', { className: 'nav-menu-label' }, 'Menu'));

  const back = el('button', {
    type: 'button', className: 'nav-back', hidden: true,
  }, 'Back to menu');
  const primary = el(
    'div',
    { className: 'nav-primary', role: 'navigation', 'aria-label': 'Main navigation' },
    back,
    buildMenu(menu),
    buildUtility(utility),
  );
  const flyout = el(
    'div',
    {
      id: flyoutId, className: 'nav-flyout', 'aria-hidden': 'true', inert: true,
    },
    el('div', { className: 'nav-flyout-inner' }, primary),
  );

  const nav = el(
    'nav',
    { id: 'nav', 'aria-label': 'Site header' },
    el('div', { className: 'nav-status nav-visually-hidden', 'aria-live': 'polite' }),
    el('div', { className: 'nav-bar' }, buildBrand(brand), searchParts.form, searchParts.opener, toggle),
    flyout,
  );

  toggle.addEventListener('click', () => toggleMenu(nav));
  searchParts.opener?.addEventListener('click', () => toggleSearch(nav, true));
  searchParts.close?.addEventListener('click', () => toggleSearch(nav, false));

  nav.querySelectorAll('.nav-level-1-btn').forEach((button) => {
    button.addEventListener('click', () => {
      setActive(nav, button);
      if (!isDesktop.matches) {
        nav.classList.add('is-drilled');
        back.hidden = false;
        back.focus();
      }
    });
  });
  nav.querySelectorAll('.nav-column-toggle').forEach((toggleBtn) => {
    toggleBtn.addEventListener('click', () => {
      const column = toggleBtn.closest('.nav-column');
      const open = !column.classList.contains('is-open');
      column.closest('.nav-level-2-content').querySelectorAll('.nav-column')
        .forEach((c) => setColumnOpen(c, false));
      setColumnOpen(column, open);
    });
  });
  back.addEventListener('click', () => {
    const active = nav.querySelector('.nav-level-1-item.is-active .nav-level-1-btn');
    resetLevels(nav);
    active?.focus();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('is-open')) {
      toggleMenu(nav, false);
      toggle.focus();
    } else if (nav.classList.contains('is-search-open')) {
      toggleSearch(nav, false);
      searchParts.opener?.focus();
    }
  });

  // crossing the desktop breakpoint: reset drill-down and search states
  isDesktop.addEventListener('change', () => {
    toggleSearch(nav, false);
    if (nav.classList.contains('is-open')) resetLevels(nav);
  });

  const wrapper = el('div', { className: 'nav-wrapper' }, nav);
  block.append(wrapper);
  watchScroll(wrapper, nav);
}
