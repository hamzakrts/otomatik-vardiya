// After `vite build`: copy the live release's script and style files into dist/assets.
//
// Cloudflare rolls a new release out over a minute or two, and during that time some
// visitors still get the previous index.html. Its /assets/index-<hash>.js no longer
// exists in the new release, the server answers with the page instead, and the site
// stays white. Shipping the previous release's files alongside the new ones lets that
// old page load normally.
//
// Only our own site is read. Any failure (offline build, timeout, first deploy) is
// reported and skipped: it never fails the build.
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const SITE = process.env.KEEP_ASSETS_FROM || 'https://otomatikvardiya.com';
const DIST = path.resolve('dist/assets');
const ASSET_RE = /\/?assets\/[A-Za-z0-9_.-]+\.(?:js|css)/g;
const TIMEOUT_MS = 10000;

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'cache-control': 'no-cache' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

async function main() {
  const html = await (await get(`${SITE}/?keep-assets=${Date.now()}`)).text();
  const queue = [...new Set(html.match(ASSET_RE) ?? [])].map((p) => p.replace(/^\//, ''));
  const seen = new Set();
  let kept = 0;
  while (queue.length) {
    const rel = queue.shift();
    if (seen.has(rel)) continue;
    seen.add(rel);
    const target = path.join(DIST, path.basename(rel));
    if (existsSync(target)) continue; // same file in this release
    const res = await get(`${SITE}/${rel}`);
    const type = res.headers.get('content-type') ?? '';
    // The server answers a missing file with the page; never store that as a script.
    if (type.includes('text/html')) continue;
    const body = Buffer.from(await res.arrayBuffer());
    await mkdir(DIST, { recursive: true });
    await writeFile(target, body);
    kept += 1;
    // Lazy chunks of the previous release are named inside its scripts.
    if (rel.endsWith('.js')) {
      for (const m of body.toString('utf8').match(ASSET_RE) ?? []) queue.push(m.replace(/^\//, ''));
    }
  }
  console.log(`keep-previous-assets: ${kept} file(s) of the live release kept in dist/assets`);
}

main().catch((err) => console.warn(`keep-previous-assets: skipped (${err?.message ?? err})`));
