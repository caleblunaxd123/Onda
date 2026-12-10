/**
 * Refreshes stations-snapshot.json from ONDA's public API (read-only GETs). Run manually, then commit the result:
 *   node scripts/seo/fetch-snapshot.mjs
 * Uses order=popular (the API default, by votes). Stations marked "down" are dropped; pages with fewer than
 * `minStations` are left out so build-seo.cjs never publishes thin pages.
 */
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await readFile(path.join(here, 'pages.config.json'), 'utf8'));
const api = process.env.ONDA_API ?? `${config.site}/api/v1`;
const KEEP = ['id', 'name', 'country', 'countryCode', 'tags', 'region', 'language', 'availability'];

async function stations(params) {
  const search = new URLSearchParams({...params, order: 'popular', limit: String(config.limit)});
  const response = await fetch(`${api}/stations?${search}`, {headers: {Accept: 'application/json'}});
  if (!response.ok) throw new Error(`GET /stations?${search} -> ${response.status}`);
  const {items} = await response.json();
  return items
    .filter(item => item.availability !== 'down' && item.id && item.name)
    .map(item => Object.fromEntries(KEEP.map(key => [key, key === 'tags' ? (item.tags ?? []).slice(0, 6) : item[key] ?? ''])));
}

const pages = [];
for (const country of config.countries) pages.push({kind: 'country', slug: country.slug, key: country.code, items: await stations({country: country.code})});
for (const genre of config.genres) pages.push({kind: 'genre', slug: genre.slug, key: genre.tag, items: await stations({tag: genre.tag})});

const kept = pages.filter(page => page.items.length >= config.minStations);
for (const page of pages) if (!kept.includes(page)) console.warn(`Skipped ${page.slug}: only ${page.items.length} stations.`);
const snapshot = {date: new Date().toISOString().slice(0, 10), source: 'Radio Browser (vía API pública de ONDA)', pages: kept};
await writeFile(path.join(here, 'stations-snapshot.json'), JSON.stringify(snapshot, null, 1) + '\n');
console.log(`Snapshot ${snapshot.date}: ${kept.length} pages, ${kept.reduce((n, p) => n + p.items.length, 0)} stations.`);
