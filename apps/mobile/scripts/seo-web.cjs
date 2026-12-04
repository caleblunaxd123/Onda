/* global __dirname */
/**
 * Search engine optimisation for the SPA export (runs after `expo export --platform web`):
 *  - index.html: Spanish lang, title, description, canonical, Open Graph/Twitter preview, manifest, JSON-LD.
 *  - Static, crawlable pages per country (/radios/<pais>.html) and a hub (/radios/), built from the live catalog,
 *    so searches such as "radios de Perú en vivo" can land on ONDA without executing JavaScript.
 *  - sitemap.xml with every public page.
 * If the catalog API is unreachable the index metadata is still written and country pages are skipped (warning).
 */
const fs = require('node:fs');
const path = require('node:path');

const SITE = 'https://onda.lunalav.pe';
const API = process.env.EXPO_PUBLIC_API_URL || 'https://onda-api.lunalav.pe';
const dist = path.resolve(__dirname, '../dist');
const config = fs.readFileSync(path.resolve(__dirname, '../src/analytics-config.ts'), 'utf8');
const GOAT = `https://${config.match(/GOATCOUNTER_CODE = '([^']+)'/)[1]}.goatcounter.com/count`;
const MIN_STATIONS = 5;
const STATIONS_PER_PAGE = 40;
const today = new Date().toISOString().slice(0, 10);

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
const slug = value => String(value).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const format = n => n.toLocaleString('es-PE');
const list = items => items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const json = data => JSON.stringify(data).replace(/</g, '\\u003c');

/** The API allows 240 requests per minute and IP: pace requests well below it. */
async function get(pathname) {
  for (let attempt = 1; ; attempt++) {
    await sleep(300);
    const response = await fetch(API + pathname, {headers: {'User-Agent': 'ONDA-SEO-build/1.0'}});
    if (response.ok) return response.json();
    if (attempt >= 3 || response.status < 429) throw new Error(`${response.status} ${pathname}`);
    await sleep(5000 * attempt);
  }
}

const DESCRIPTION = 'Escucha gratis miles de radios en vivo de más de 200 países: música, noticias y deportes. Busca por país o género, explora el globo y guarda tus favoritas, sin registro.';
const TITLE = 'ONDA: radios en vivo de todo el mundo, gratis';

function headTags({title, description, url, type = 'website'}) {
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0B1326">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="ONDA">
<meta property="og:locale" content="es_PE">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/brand/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ONDA, radios en vivo de todo el mundo">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/brand/og-image.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="192x192" href="/brand/icon-192.png">`;
}

function finishIndex(countryLinks) {
  const file = path.join(dist, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('og:image')) return console.log('index.html already has SEO metadata.');
  const site = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'ONDA', alternateName: 'ONDA Radio', inLanguage: 'es',
      description: DESCRIPTION, potentialAction: {'@type': 'SearchAction', target: {'@type': 'EntryPoint', urlTemplate: `${SITE}/search?q={search_term_string}`}, 'query-input': 'required name=search_term_string'}},
    {'@type': 'WebApplication', name: 'ONDA', url: `${SITE}/`, applicationCategory: 'MultimediaApplication', operatingSystem: 'Web, Android',
      inLanguage: 'es', isAccessibleForFree: true, offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'}, description: DESCRIPTION},
  ]};
  html = html.replace('<html lang="en">', '<html lang="es">')
    .replace('httpEquiv="X-UA-Compatible"', 'http-equiv="X-UA-Compatible"')
    .replace(/<title>[^<]*<\/title>/, `${headTags({title: TITLE, description: DESCRIPTION, url: `${SITE}/`})}\n<script type="application/ld+json">${json(site)}</script>`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript><h1>ONDA: radios en vivo de todo el mundo</h1><p>${esc(DESCRIPTION)} Activa JavaScript para escuchar.</p><p><a href="/radios.html">Radios en vivo por país</a>${countryLinks.slice(0, 20).map(c => ` · <a href="/radios/${c.slug}.html">Radios de ${esc(c.name)}</a>`).join('')}</p></noscript>`);
  fs.writeFileSync(file, html);
  console.log('SEO metadata added to index.html.');
}

const PAGE_CSS = `:root{--bg:#0B1326;--surface:#131C33;--text:#EEF2FA;--muted:#A9B4C8;--border:#26324F;--link:#5EE3F5}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{max-width:880px;margin:0 auto;padding:24px 16px 64px}a{color:var(--link)}header{display:flex;align-items:center;justify-content:space-between;gap:12px}header img{height:36px;width:auto}nav.crumbs{font-size:13px;color:var(--muted);margin:18px 0 4px}nav.crumbs a{color:var(--muted)}h1{font-size:30px;line-height:1.2;margin:6px 0 10px}h2{font-size:20px;margin:34px 0 10px}p{color:var(--muted)}.cta{display:inline-block;margin:10px 0 4px;padding:12px 20px;border-radius:14px;background:linear-gradient(110deg,#11b8d4,#6b4be8);color:#fff;font-weight:700;text-decoration:none}ol.stations{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}ol.stations li{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:12px 14px}ol.stations a{color:var(--text);font-weight:700;text-decoration:none}ol.stations a:hover{color:var(--link)}ol.stations small{display:block;color:var(--muted);font-size:13px}.countries{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}.countries a{display:inline-block;padding:6px 12px;border:1px solid var(--border);border-radius:999px;text-decoration:none;color:var(--text);font-size:14px}.countries small{color:var(--muted)}footer{margin-top:44px;padding-top:18px;border-top:1px solid var(--border);font-size:13px;color:var(--muted)}footer a{color:var(--muted);margin-right:14px}`;

function page({title, description, url, crumbs, body, ld}) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${headTags({title, description, url})}
<link rel="icon" href="/favicon.ico">
<style>${PAGE_CSS}</style>
<script type="application/ld+json">${json(ld)}</script>
<script data-goatcounter="${GOAT}" async src="https://gc.zgo.at/count.js"></script>
</head>
<body>
<main>
<header><a href="/" aria-label="ONDA, ir a la app"><img src="/brand/onda-logo.png" alt="ONDA" width="152" height="41"></a><a class="cta" href="/">Abrir ONDA</a></header>
<nav class="crumbs" aria-label="Ruta">${crumbs.map(([name, href]) => href ? `<a href="${href}">${esc(name)}</a>` : esc(name)).join(' › ')}</nav>
${body}
<footer><p>ONDA no está afiliada a las emisoras. Nombres y transmisiones pertenecen a sus titulares; el catálogo procede de Radio Browser. ¿Eres titular? Consulta el <a href="/terminos.html">procedimiento de retiro</a>.</p><a href="/">Inicio</a><a href="/radios.html">Radios por país</a><a href="/privacidad.html">Privacidad</a><a href="/terminos.html">Términos</a></footer>
</main>
</body>
</html>
`;
}

function countryPage(country, stations, places, labels, others) {
  const url = `${SITE}/radios/${country.slug}.html`;
  const listen = `/search?country=${country.code}`;
  const cities = places.filter(p => p.name).slice(0, 3).map(p => p.name);
  const genreCount = new Map();
  for (const s of stations) for (const t of (s.tags || []).slice(0, 3)) genreCount.set(t, (genreCount.get(t) || 0) + 1);
  const genres = [...genreCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t]) => (labels.get(t) || t).toLowerCase());
  const top = stations.slice(0, 3).map(s => s.name);
  const title = `Radios de ${country.name} en vivo: ${format(country.count)} emisoras gratis | ONDA`;
  const description = `Escucha gratis ${format(country.count)} radios de ${country.name} en vivo${top.length ? `: ${list(top)}` : ''} y más. Sin registro, desde el navegador o el celular.`;
  const intro = [`ONDA reúne ${format(country.count)} emisoras de ${country.name} que puedes escuchar en vivo y gratis, sin crear una cuenta.`,
    cities.length ? `Las ciudades con más radios son ${list(cities)}.` : '',
    genres.length ? `Entre las más escuchadas predominan ${list(genres)}.` : ''].filter(Boolean).join(' ');
  const items = stations.map(s => {
    const meta = [s.region, ...(s.tags || []).slice(0, 2).map(t => labels.get(t) || t)].filter(Boolean).join(' · ');
    return `<li><a href="/search?country=${country.code}&amp;q=${encodeURIComponent(s.name)}">${esc(s.name)}</a>${meta ? `<small>${esc(meta)}</small>` : ''}</li>`;
  }).join('\n');
  const body = `<h1>Radios de ${esc(country.name)} en vivo</h1>
<p>${esc(intro)}</p>
<a class="cta" href="${listen}">Escuchar radios de ${esc(country.name)}</a>
<h2>Emisoras populares de ${esc(country.name)}</h2>
<ol class="stations">
${items}
</ol>
<h2>Radios de otros países</h2>
<ul class="countries">${others.filter(o => o.code !== country.code).slice(0, 18).map(o => `<li><a href="/radios/${o.slug}.html">${esc(o.name)} <small>${format(o.count)}</small></a></li>`).join('')}</ul>
<p><a href="/radios.html">Ver todos los países</a></p>`;
  const ld = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'BreadcrumbList', itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'ONDA', item: `${SITE}/`},
      {'@type': 'ListItem', position: 2, name: 'Radios por país', item: `${SITE}/radios.html`},
      {'@type': 'ListItem', position: 3, name: `Radios de ${country.name}`, item: url}]},
    {'@type': 'ItemList', name: `Radios de ${country.name} en vivo`, numberOfItems: stations.length, itemListElement: stations.map((s, i) => ({
      '@type': 'ListItem', position: i + 1, item: {'@type': 'RadioStation', name: s.name, areaServed: country.name, ...(s.region ? {address: {'@type': 'PostalAddress', addressLocality: s.region, addressCountry: country.code}} : {})}}))},
  ]};
  return page({title, description, url, crumbs: [['ONDA', '/'], ['Radios por país', '/radios.html'], [`Radios de ${country.name}`]], body, ld});
}

function hubPage(pages, small) {
  const url = `${SITE}/radios.html`;
  const total = pages.reduce((n, c) => n + c.count, 0) + small.reduce((n, c) => n + c.count, 0);
  const all = [...pages, ...small].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const body = `<h1>Radios en vivo por país</h1>
<p>Elige un país y escucha gratis sus emisoras en vivo. ONDA reúne ${format(total)} radios de ${all.length} países y territorios, sin registro.</p>
<h2>Países con más radios</h2>
<ul class="countries">${pages.slice(0, 24).map(c => `<li><a href="/radios/${c.slug}.html">${esc(c.name)} <small>${format(c.count)}</small></a></li>`).join('')}</ul>
<h2>Todos los países</h2>
<ul class="countries">${all.map(c => `<li><a href="${c.page ? `/radios/${c.slug}.html` : `/search?country=${c.code}`}">${esc(c.name)} <small>${format(c.count)}</small></a></li>`).join('')}</ul>`;
  const ld = {'@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Radios en vivo por país', url, inLanguage: 'es', isPartOf: {'@id': `${SITE}/#website`}};
  return page({title: `Radios en vivo por país: ${all.length} países gratis | ONDA`, description: `Escucha gratis radios en vivo de ${all.length} países: ${format(total)} emisoras de música, noticias y deportes, sin registro.`,
    url, crumbs: [['ONDA', '/'], ['Radios por país']], body, ld});
}

function sitemap(pages) {
  const urls = [['/', '1.0', 'daily'], ['/world', '0.8', 'weekly'], ['/radar', '0.7', 'weekly'], ['/search', '0.7', 'weekly'],
    ['/radios.html', '0.9', 'weekly'], ...pages.map(c => [`/radios/${c.slug}.html`, '0.8', 'weekly']),
    ['/privacidad.html', '0.3', 'yearly'], ['/terminos.html', '0.3', 'yearly']];
  const body = urls.map(([loc, priority, changefreq]) => `  <url><loc>${SITE}${loc}</loc><lastmod>${today}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`).join('\n');
  fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
}

async function main() {
  let countries = [];
  try {
    const [facets, tags] = await Promise.all([get('/api/v1/facets/countries'), get('/api/v1/facets/tags')]);
    const labels = new Map(tags.items.map(t => [t.value, t.label]));
    const used = new Set();
    countries = facets.items.filter(c => c.count > 0).map(c => {
      let s = slug(c.name) || c.code.toLowerCase();
      if (used.has(s)) s = `${s}-${c.code.toLowerCase()}`;
      used.add(s);
      return {...c, slug: s, page: c.count >= MIN_STATIONS};
    }).sort((a, b) => b.count - a.count);
    const pages = countries.filter(c => c.page); const small = countries.filter(c => !c.page);
    const dir = path.join(dist, 'radios'); fs.mkdirSync(dir, {recursive: true});
    let written = 0;
    for (const country of pages) {
      const [stations, places] = await Promise.all([
        get(`/api/v1/stations?country=${country.code}&order=popular&limit=${STATIONS_PER_PAGE}`),
        get(`/api/v1/facets/places?country=${country.code}`).catch(() => ({items: []}))]);
      if (!stations.items.length) { country.page = false; continue; }
      fs.writeFileSync(path.join(dir, `${country.slug}.html`), countryPage(country, stations.items, places.items, labels, pages));
      written++;
    }
    const withPages = pages.filter(c => c.page);
    fs.writeFileSync(path.join(dist, 'radios.html'), hubPage(withPages, [...small, ...pages.filter(c => !c.page)]));
    sitemap(withPages);
    console.log(`SEO: ${written} country pages, hub and sitemap (${withPages.length + 8} URLs).`);
    countries = withPages;
  } catch (error) {
    console.warn(`SEO: catalog unavailable (${error.message}); country pages and sitemap skipped.`);
    sitemap([]);
  }
  finishIndex(countries);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
