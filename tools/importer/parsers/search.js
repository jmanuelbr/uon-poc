/* eslint-disable */
/* global WebImporter */

/**
 * Parser for the existing "search" block (xwalk model: index).
 * Source: .homepage-hero-banner .search-section .search-content > .row
 * The source course finder is a client-side form; the block holds a single
 * "index" row (link) pointing to the course search results page.
 * The "Find your dream course" heading lives outside this selector and stays
 * as default content.
 */
const SEARCH_URL = 'https://www.nottingham.ac.uk/study/search-results.html';

export default function parse(element, { document }) {
  const a = document.createElement('a');
  a.href = SEARCH_URL;
  a.textContent = SEARCH_URL;

  const cells = [[[document.createComment(' field:index '), a]]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'search', cells });
  element.replaceWith(block);
}
