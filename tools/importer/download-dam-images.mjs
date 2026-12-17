#!/usr/bin/env node
/*
 * Downloads the images that the import mapped to /content/dam/uon-poc (see
 * transformers/nottingham-dam-images.js) into content/content/dam/uon-poc, the workspace
 * folder served locally as /content/dam/uon-poc and uploaded to AEM Assets.
 *
 * Usage (from the project root): node tools/importer/download-dam-images.mjs [--force]
 * Reads every tools/importer/reports/**\/*.report.json; skips files that already exist
 * unless --force. Follows redirects and rejects responses that are not images.
 */
import {
  existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const REPORTS = 'tools/importer/reports';
const DAM_PREFIX = '/content/dam/';
const force = process.argv.includes('--force');

function reports(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return reports(p);
    return name.endsWith('.report.json') ? [p] : [];
  });
}

const wanted = new Map();
reports(REPORTS).forEach((file) => {
  const report = JSON.parse(readFileSync(file, 'utf8'));
  let list = report.damImages ?? report.report?.damImages ?? [];
  if (typeof list === 'string') list = JSON.parse(list);
  list.forEach(({ src, path }) => {
    if (path?.startsWith(DAM_PREFIX) && src) wanted.set(path, src);
  });
});

let downloaded = 0; let skipped = 0; let failed = 0;
for (const [path, src] of wanted) {
  const target = join('content', path);
  if (existsSync(target) && !force) { skipped += 1; continue; }
  try {
    const resp = await fetch(src, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0' } });
    const type = resp.headers.get('content-type') || '';
    if (!resp.ok || !type.startsWith('image/')) throw new Error(`${resp.status} ${type}`);
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, Buffer.from(await resp.arrayBuffer()));
    downloaded += 1;
    console.log(`saved ${path} <- ${src}`);
  } catch (e) {
    failed += 1;
    console.error(`FAILED ${path} <- ${src}: ${e.message}`);
  }
}
console.log(`DAM images: ${wanted.size} mapped, ${downloaded} downloaded, ${skipped} already present, ${failed} failed`);
process.exit(failed ? 1 : 0);
