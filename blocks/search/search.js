import {
  createOptimizedPicture,
  decorateIcons,
} from '../../scripts/aem.js';
import { fetchPlaceholders } from '../../scripts/placeholders.js';

const searchParams = new URLSearchParams(window.location.search);

function findNextHeading(el) {
  let preceedingEl = el.parentElement.previousElement || el.parentElement.parentElement;
  let h = 'H2';
  while (preceedingEl) {
    const lastHeading = [...preceedingEl.querySelectorAll('h1, h2, h3, h4, h5, h6')].pop();
    if (lastHeading) {
      const level = parseInt(lastHeading.nodeName[1], 10);
      h = level < 6 ? `H${level + 1}` : 'H6';
      preceedingEl = false;
    } else {
      preceedingEl = preceedingEl.previousElement || preceedingEl.parentElement;
    }
  }
  return h;
}

function highlightTextElements(terms, elements) {
  elements.forEach((element) => {
    if (!element || !element.textContent) return;

    const matches = [];
    const { textContent } = element;
    terms.forEach((term) => {
      let start = 0;
      let offset = textContent.toLowerCase().indexOf(term.toLowerCase(), start);
      while (offset >= 0) {
        matches.push({ offset, term: textContent.substring(offset, offset + term.length) });
        start = offset + term.length;
        offset = textContent.toLowerCase().indexOf(term.toLowerCase(), start);
      }
    });

    if (!matches.length) {
      return;
    }

    matches.sort((a, b) => a.offset - b.offset);
    let currentIndex = 0;
    const fragment = matches.reduce((acc, { offset, term }) => {
      if (offset < currentIndex) return acc;
      const textBefore = textContent.substring(currentIndex, offset);
      if (textBefore) {
        acc.appendChild(document.createTextNode(textBefore));
      }
      const markedTerm = document.createElement('mark');
      markedTerm.textContent = term;
      acc.appendChild(markedTerm);
      currentIndex = offset + term.length;
      return acc;
    }, document.createDocumentFragment());
    const textAfter = textContent.substring(currentIndex);
    if (textAfter) {
      fragment.appendChild(document.createTextNode(textAfter));
    }
    element.innerHTML = '';
    element.appendChild(fragment);
  });
}

export async function fetchData(source) {
  const response = await fetch(source);
  if (!response.ok) {
    // eslint-disable-next-line no-console
    console.error('error loading API response', response);
    return null;
  }

  const json = await response.json();
  if (!json) {
    // eslint-disable-next-line no-console
    console.error('empty API response', source);
    return null;
  }

  return json.data;
}

function renderResult(result, searchTerms, titleTag) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = result.path;
  if (result.image) {
    const wrapper = document.createElement('div');
    wrapper.className = 'search-result-image';
    const pic = createOptimizedPicture(result.image, '', false, [{ width: '375' }]);
    wrapper.append(pic);
    a.append(wrapper);
  }
  if (result.title) {
    const title = document.createElement(titleTag);
    title.className = 'search-result-title';
    const link = document.createElement('a');
    link.href = result.path;
    link.textContent = result.title;
    highlightTextElements(searchTerms, [link]);
    title.append(link);
    a.append(title);
  }
  if (result.description) {
    const description = document.createElement('p');
    description.textContent = result.description;
    highlightTextElements(searchTerms, [description]);
    a.append(description);
  }
  li.append(a);
  return li;
}

function clearSearchResults(block) {
  const searchResults = block.querySelector('.search-results');
  searchResults.innerHTML = '';
}

function clearSearch(block) {
  clearSearchResults(block);
  if (window.history.replaceState) {
    const url = new URL(window.location.href);
    url.search = '';
    searchParams.delete('q');
    window.history.replaceState({}, '', url.toString());
  }
}

async function renderResults(block, config, filteredData, searchTerms) {
  clearSearchResults(block);
  const searchResults = block.querySelector('.search-results');
  const headingTag = searchResults.dataset.h;

  if (filteredData.length) {
    searchResults.classList.remove('no-results');
    filteredData.forEach((result) => {
      const li = renderResult(result, searchTerms, headingTag);
      searchResults.append(li);
    });
  } else {
    const noResultsMessage = document.createElement('li');
    searchResults.classList.add('no-results');
    noResultsMessage.textContent = config.placeholders.searchNoResults || 'No results found.';
    searchResults.append(noResultsMessage);
  }
}

function compareFound(hit1, hit2) {
  return hit1.minIdx - hit2.minIdx;
}

function filterData(searchTerms, data) {
  const foundInHeader = [];
  const foundInMeta = [];

  data.forEach((result) => {
    let minIdx = -1;

    searchTerms.forEach((term) => {
      const idx = (result.header || result.title).toLowerCase().indexOf(term);
      if (idx < 0) return;
      if (minIdx < idx) minIdx = idx;
    });

    if (minIdx >= 0) {
      foundInHeader.push({ minIdx, result });
      return;
    }

    const metaContents = `${result.title} ${result.description} ${result.path.split('/').pop()}`.toLowerCase();
    searchTerms.forEach((term) => {
      const idx = metaContents.indexOf(term);
      if (idx < 0) return;
      if (minIdx < idx) minIdx = idx;
    });

    if (minIdx >= 0) {
      foundInMeta.push({ minIdx, result });
    }
  });

  return [
    ...foundInHeader.sort(compareFound),
    ...foundInMeta.sort(compareFound),
  ].map((item) => item.result);
}

async function handleSearch(e, block, config) {
  const searchValue = e.target.value;
  searchParams.set('q', searchValue);
  if (window.history.replaceState) {
    const url = new URL(window.location.href);
    url.search = searchParams.toString();
    window.history.replaceState({}, '', url.toString());
  }

  if (searchValue.length < 3) {
    clearSearch(block);
    return;
  }
  const searchTerms = searchValue.toLowerCase().split(/\s+/).filter((term) => !!term);

  const data = await fetchData(config.source);
  const filteredData = filterData(searchTerms, data);
  await renderResults(block, config, filteredData, searchTerms);
}

function searchResultsContainer(block) {
  const results = document.createElement('ul');
  results.className = 'search-results';
  results.dataset.h = findNextHeading(block);
  return results;
}

function searchInput(block, config) {
  const input = document.createElement('input');
  input.setAttribute('type', 'search');
  input.className = 'search-input';

  const searchPlaceholder = config.placeholders.searchPlaceholder || 'Search...';
  input.placeholder = searchPlaceholder;
  input.setAttribute('aria-label', searchPlaceholder);

  input.addEventListener('input', (e) => {
    handleSearch(e, block, config);
  });

  input.addEventListener('keyup', (e) => { if (e.code === 'Escape') { clearSearch(block); } });

  return input;
}

function searchIcon() {
  const icon = document.createElement('span');
  icon.classList.add('icon', 'icon-search');
  return icon;
}

function searchBox(block, config) {
  const box = document.createElement('div');
  box.classList.add('search-box');
  box.append(
    searchIcon(),
    searchInput(block, config),
  );

  return box;
}

/*
 * Course finder mode: used only when the block sits in a section with style "course-finder".
 * Levels and destinations come from the source course finder (migration-work/course-finder.json).
 */
const COURSE_FINDER = {
  placeholder: 'Search our courses...',
  levelPlaceholder: 'Select study level',
  button: "Let's go",
  validationMessage: 'Please add a keyword and select a level of study.',
  levels: [
    { value: 'undergraduate', label: 'Undergraduate', url: 'https://www.nottingham.ac.uk/study/search-results.html?search={q}&courseType=UG' },
    { value: 'postgraduate', label: 'Postgraduate taught', url: 'https://www.nottingham.ac.uk/study/search-results.html?search={q}&courseType=PGT' },
    { value: 'research', label: 'Research opportunities', url: 'https://www.nottingham.ac.uk/pgstudy/postgraduate-research/courses/index.aspx?search_keywords={q}' },
    { value: 'apprenticeships', label: 'Apprenticeships', url: 'https://www.nottingham.ac.uk/workingwithbusiness/services/degree-apprenticeships.aspx?search_keywords={q}' },
    { value: 'online', label: 'Online', url: 'https://www.nottingham.ac.uk/studywithus/courses/online-study/online-study.aspx?search_keywords={q}' },
    { value: 'prep', label: 'Preparatory English', url: 'https://www.nottingham.ac.uk/cele/presessional/which-course/index.aspx?search_keywords={q}' },
  ],
};

let courseFinderCount = 0;

function courseFinderField(className, labelText, control) {
  const field = document.createElement('div');
  field.className = className;
  const label = document.createElement('label');
  label.className = 'course-finder-label';
  label.htmlFor = control.id;
  label.textContent = labelText;
  field.append(label, control);
  return field;
}

function decorateCourseFinder(block) {
  courseFinderCount += 1;
  const idPrefix = `course-finder-${courseFinderCount}`;

  const form = document.createElement('form');
  form.className = 'course-finder-form';
  form.setAttribute('role', 'search');
  // name the landmark after the section's visible heading ("Find your dream course")
  const heading = block.closest('.section')?.querySelector('h1, h2, h3');
  if (heading) {
    if (!heading.id) heading.id = `${idPrefix}-heading`;
    form.setAttribute('aria-labelledby', heading.id);
  }
  form.noValidate = true;

  const input = document.createElement('input');
  input.type = 'search';
  input.id = `${idPrefix}-keyword`;
  input.name = 'keyword';
  input.className = 'course-finder-input';
  input.placeholder = COURSE_FINDER.placeholder;
  input.autocomplete = 'off';

  const select = document.createElement('select');
  select.id = `${idPrefix}-level`;
  select.name = 'level';
  select.className = 'course-finder-select';
  const placeholderOption = document.createElement('option');
  placeholderOption.value = '';
  placeholderOption.textContent = COURSE_FINDER.levelPlaceholder;
  placeholderOption.disabled = true;
  placeholderOption.selected = true;
  select.append(placeholderOption);
  COURSE_FINDER.levels.forEach(({ value, label }) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.append(option);
  });

  const submit = document.createElement('div');
  submit.className = 'course-finder-submit';
  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'uon-cta';
  button.textContent = COURSE_FINDER.button;
  submit.append(button);

  const message = document.createElement('p');
  message.className = 'course-finder-message';
  message.id = `${idPrefix}-message`;
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');

  form.append(
    courseFinderField('course-finder-keyword', COURSE_FINDER.placeholder, input),
    courseFinderField('course-finder-level', COURSE_FINDER.levelPlaceholder, select),
    submit,
  );

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const keyword = input.value.trim();
    const level = COURSE_FINDER.levels.find(({ value }) => value === select.value);
    if (keyword && level) {
      message.textContent = '';
      input.removeAttribute('aria-describedby');
      select.removeAttribute('aria-describedby');
      window.location.assign(level.url.replace('{q}', encodeURIComponent(keyword)));
      return;
    }
    message.textContent = COURSE_FINDER.validationMessage;
    input.setAttribute('aria-describedby', message.id);
    select.setAttribute('aria-describedby', message.id);
  });

  block.innerHTML = '';
  block.append(form, message);
}

export default async function decorate(block) {
  if (block.closest('.section.course-finder')) {
    decorateCourseFinder(block);
    return;
  }

  const placeholders = await fetchPlaceholders();
  const source = block.querySelector('a[href]')?.href || `${window.hlx.codeBasePath}/query-index.json`;
  block.innerHTML = '';
  block.append(
    searchBox(block, { source, placeholders }),
    searchResultsContainer(block),
  );

  if (searchParams.get('q')) {
    const input = block.querySelector('input');
    input.value = searchParams.get('q');
    input.dispatchEvent(new Event('input'));
  }

  decorateIcons(block);
}
