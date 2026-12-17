/*
 * Footer block: contact details, social icons, link columns (accordion below desktop) and the
 * legal row. All copy, links and images come from the footer fragment (footer.plain.html);
 * this file only arranges that content and adds the controls.
 */

const isDesktop = window.matchMedia('(width >= 900px)');

let idCounter = 0;
const uid = (prefix) => {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
};

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  children.flat().forEach((child) => {
    if (child) node.append(child);
  });
  return node;
}

/**
 * Fetches the footer fragment. Metadata-independent: /content first (local preview), then the
 * site root (Document Authoring / Edge Delivery).
 */
async function fetchFooter() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const doc = document.createElement('div');
  doc.innerHTML = await resp.text();
  doc.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/)/.test(src)) img.src = new URL(src, resp.url).href;
    img.loading = 'lazy';
  });
  return doc;
}

/**
 * Sorts the fragment's top-level sections by what they contain. Link-column sections are
 * h2 + ul pairs: the first is the desktop column set; an optional second one is the set shown
 * as the accordion on small screens (it can use longer labels, like the source site).
 */
function classifySections(doc) {
  const sections = [...doc.children].filter((child) => child.tagName === 'DIV');
  const social = sections.find((s) => s.querySelector('ul a img'));
  const linkSets = sections.filter((s) => s !== social && s.querySelector(':scope > h2 + ul'));
  const [columns, mobileColumns] = linkSets;
  const contact = sections.find((s) => s !== social && !linkSets.includes(s) && s.querySelector('h2'));
  const legal = sections.find((s) => ![social, contact, ...linkSets].includes(s));
  return {
    contact, social, columns, mobileColumns, legal,
  };
}

function buildContact(section) {
  if (!section) return null;
  const contact = el('div', 'footer-contact');
  [...section.children].forEach((node) => {
    if (node.tagName === 'H2') node.className = 'footer-title';
    contact.append(node);
  });
  return contact;
}

function buildSocial(section) {
  const list = section?.querySelector('ul');
  if (!list) return null;
  list.className = 'footer-social';
  list.querySelectorAll('a').forEach((a) => {
    const img = a.querySelector('img');
    if (img?.alt) a.setAttribute('aria-label', img.alt);
  });
  return list;
}

function setColumnOpen(column, open) {
  const button = column.querySelector('.footer-column-toggle');
  if (!button) return;
  button.setAttribute('aria-expanded', open ? 'true' : 'false');
  column.classList.toggle('is-open', open);
}

/** h2 + ul pairs become columns; each title also gets an accordion toggle for small screens. */
function buildColumns(section, variant = '') {
  if (!section) return null;
  const wrap = el('div', `footer-columns${variant ? ` footer-columns-${variant}` : ''}`);
  section.querySelectorAll(':scope > h2').forEach((heading) => {
    const list = heading.nextElementSibling?.tagName === 'UL' ? heading.nextElementSibling : null;
    const listId = uid('footer-links');
    const label = heading.textContent.trim();
    heading.className = 'footer-title footer-column-title';
    const button = el('button', 'footer-column-toggle', label);
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', listId);
    const title = el('h2', 'footer-column-heading', button);
    const column = el('div', 'footer-column', heading, title);
    if (list) {
      list.id = listId;
      list.className = 'footer-links';
      column.append(list);
    }
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      // like the source accordion, opening one column closes the others
      wrap.querySelectorAll('.footer-column').forEach((c) => setColumnOpen(c, false));
      setColumnOpen(column, open);
    });
    wrap.append(column);
  });
  return wrap;
}

function buildLegal(section) {
  if (!section) return null;
  const list = el('ul', 'footer-legal');
  section.querySelectorAll(':scope > p').forEach((p) => {
    list.append(el('li', 'footer-copyright', ...p.childNodes));
  });
  section.querySelectorAll(':scope > ul > li').forEach((li) => {
    if (!li.querySelector('a')) {
      // a list item without a link is the consent-preferences control
      const prevLink = li.previousElementSibling?.querySelector('a');
      const button = el('button', 'footer-consent-settings', li.textContent.trim());
      button.type = 'button';
      button.addEventListener('click', () => {
        if (window.OneTrust?.ToggleInfoDisplay) window.OneTrust.ToggleInfoDisplay();
        else if (prevLink) window.location.href = prevLink.href;
      });
      li.replaceChildren(button);
    }
    li.classList.add('footer-legal-item');
    list.append(li);
  });
  return list;
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const doc = await fetchFooter();
  block.textContent = '';
  if (!doc) return;
  const {
    contact, social, columns, mobileColumns, legal,
  } = classifySections(doc);

  const aside = el('div', 'footer-aside', buildContact(contact), buildSocial(social));
  // with a separate small-screen set, each set only shows at its own breakpoint
  const primary = mobileColumns
    ? el('div', 'footer-primary', buildColumns(columns, 'desktop'), buildColumns(mobileColumns, 'mobile'), buildLegal(legal))
    : el('div', 'footer-primary', buildColumns(columns), buildLegal(legal));
  block.append(el('div', 'footer-main', aside, primary));

  // closing accordions when moving to desktop keeps columns from staying in a mobile state
  isDesktop.addEventListener('change', () => {
    block.querySelectorAll('.footer-column').forEach((c) => setColumnOpen(c, false));
  });
}
