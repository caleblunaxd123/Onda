/* global __dirname */
/**
 * Post-export SEO build (offline). Reads pages.config.json + stations-snapshot.json and writes into dist/:
 * - index.html: Spanish meta/OG/JSON-LD and a prerendered landing inside #root (replaced when the SPA mounts).
 * - radios.html hub, radios/<slug>.html country/genre pages, sitemap.xml and robots.txt.
 * Station names come from a public community directory: every station-derived string is HTML-escaped.
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const dist = path.join(root, 'dist');
const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'pages.config.json'), 'utf8'));
const snapshot = JSON.parse(fs.readFileSync(path.join(__dirname, 'stations-snapshot.json'), 'utf8'));
const analytics = fs.readFileSync(path.join(root, 'src/analytics-config.ts'), 'utf8');
const SITE = config.site;
const PLAY = config.playStore;
const OG_IMAGE = `${SITE}/og/onda-og.png`;
const GOAT_HOST = analytics.match(/export const ANALYTICS_HOST = '([^']+)'/)[1];
const GOAT_CODE = analytics.match(/export const GOATCOUNTER_CODE = '([^']+)'/)[1];
const GOAT_SCRIPT = analytics.match(/export const GOATCOUNTER_SCRIPT = '([^']+)'/)[1];
const GOAT_ENDPOINT = `https://${GOAT_CODE}.goatcounter.com/count`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9-]+$/;
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** Same Spanish labels the app shows (src/ui.tsx); unknown tags are omitted to keep lists clean. */
const TAGS = {
  pop: 'Pop', rock: 'Rock', news: 'Noticias', talk: 'Hablada', music: 'Variada', classical: 'Clásica', jazz: 'Jazz', dance: 'Dance',
  electronic: 'Electrónica', oldies: 'Clásicos', '80s': 'Años 80', '90s': 'Años 90', '70s': 'Años 70', hits: 'Éxitos', 'top 40': 'Top 40',
  christian: 'Cristiana', religious: 'Religiosa', sports: 'Deportes', chillout: 'Chill out', ambient: 'Ambiental', romantic: 'Romántica',
  latin: 'Latina', salsa: 'Salsa', cumbia: 'Cumbia', reggaeton: 'Reguetón', folk: 'Folk', 'world music': 'Músicas del mundo', 'hip hop': 'Hip hop',
  country: 'Country', 'public radio': 'Radio pública', 'community radio': 'Comunitaria', culture: 'Cultura',
  alternative: 'Alternativa', indie: 'Indie', metal: 'Metal', house: 'House', techno: 'Techno', soul: 'Soul', blues: 'Blues',
};

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
const clip = (text, max) => { const value = String(text ?? '').replace(/\s+/g, ' ').trim(); return value.length > max ? value.slice(0, max - 1).trimEnd() + '…' : value; };
const jsonLd = data => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const longDate = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} de ${MONTHS[m - 1]} de ${y}`; };
if (!/^\d{4}-\d{2}-\d{2}$/.test(snapshot.date)) throw new Error('stations-snapshot.json has no valid date.');

/** Pages present in both the config and the snapshot (the snapshot already dropped thin pages). */
const pages = [
  ...config.countries.map(c => ({kind: 'country', key: c.code, slug: c.slug, name: c.name})),
  ...config.genres.map(g => ({kind: 'genre', key: g.tag, slug: g.slug, name: g.name, about: g.about})),
].map(page => {
  if (!SLUG.test(page.slug)) throw new Error(`Slug must be ASCII: ${page.slug}`);
  const data = snapshot.pages.find(p => p.kind === page.kind && p.slug === page.slug);
  const items = (data?.items ?? []).filter(s => UUID.test(s.id) && s.name && s.availability !== 'down');
  return {...page, items, url: `${SITE}/radios/${page.slug}.html`, href: `/radios/${page.slug}.html`};
}).filter(page => page.items.length >= config.minStations);

/** Short station name for descriptions: drops frequency/city suffixes ("Caracol Radio (Bogotá) - 100.9 FM" -> "Caracol Radio"). */
const shortName = name => clip(String(name).split(/\s+[-|–(]|:\s|\.\s/)[0], 26);
/** Fills `template(names)` with as many leading station names as fit in ~155 characters. */
function describe(items, template) {
  let best = template('');
  for (let n = 1; n <= 3; n++) {
    const text = template(`${[...new Set(items.slice(0, n).map(s => shortName(s.name)))].join(', ')} y más`);
    if (text.length <= 158) best = text;
  }
  return best.replace(': .', '.').replace(':  ', ': ');
}

for (const page of pages) {
  const about = page.about ?? page.name.toLowerCase();
  if (page.kind === 'country') {
    page.title = `Radios de ${page.name} en vivo — escucha gratis | ONDA`;
    page.h1 = `Radios de ${page.name} en vivo`;
    page.description = describe(page.items, names => `Escucha gratis radios de ${page.name} en vivo: ${names}. Elige una emisora y escúchala en ONDA, sin registro.`);
    page.intro = `Estas son ${page.items.length} de las radios de ${page.name} más populares en el catálogo de ONDA. Toca «Escuchar» para abrir la emisora en la web; el audio llega directamente desde cada radio.`;
  } else {
    page.title = `Radio ${page.name.toLowerCase()} online en vivo | ONDA`;
    page.h1 = `Radio ${page.name.toLowerCase()} en vivo`;
    page.description = describe(page.items, names => `Radios de ${about} en vivo de todo el mundo, gratis: ${names}. Escúchalas online en ONDA, sin registro.`);
    page.intro = `Una selección de ${page.items.length} emisoras de ${about} de distintos países, entre las más populares del catálogo de ONDA. Toca «Escuchar» para abrir la emisora en la web; el audio llega directamente desde cada radio.`;
  }
  page.about = about;
}

const FEATURES = [
  ['Busca', 'emisoras por nombre, país o género.'],
  ['Explora el mapa del mundo', 'y escucha radios de cada país y ciudad.'],
  ['Guarda tus favoritas', 'y ordénalas en colecciones dentro de tu biblioteca.'],
  ['Radio Radar', 'te propone emisoras nuevas según lo que escuchas.'],
];

const CSS = `
#seo-landing{--bg:#0B1326;--surface:#131C33;--border:#26324F;--text:#F4F8FF;--muted:#A6B8D0;--primary:#22D4EC;--on-primary:#04202B;
box-sizing:border-box;height:100%;width:100%;overflow:auto;background:var(--bg);color:var(--text);
font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
#seo-landing *{box-sizing:border-box}
#seo-landing .sl-wrap{max-width:960px;margin:0 auto;padding:24px 18px 48px}
#seo-landing a{color:var(--primary)}
#seo-landing .sl-top{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--text);font-weight:800;letter-spacing:.12em;font-size:20px}
#seo-landing .sl-top img{width:44px;height:auto}
#seo-landing h1{font-size:clamp(30px,6vw,48px);line-height:1.1;margin:36px 0 12px}
#seo-landing h2{font-size:22px;line-height:1.25;margin:36px 0 10px}
#seo-landing p{color:var(--muted);margin:8px 0;max-width:680px}
#seo-landing .sl-cta{display:flex;flex-wrap:wrap;gap:12px;margin:22px 0 8px}
#seo-landing .sl-btn{display:inline-block;padding:12px 20px;border-radius:99px;font-weight:700;text-decoration:none;background:var(--primary);color:var(--on-primary)}
#seo-landing .sl-btn.sl-alt{background:transparent;color:var(--text);border:1px solid var(--border)}
#seo-landing ul,#seo-landing ol{padding-left:22px;margin:8px 0}
#seo-landing li{margin:6px 0;color:var(--muted)}
#seo-landing strong{color:var(--text)}
#seo-landing .sl-links{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0}
#seo-landing .sl-links li{margin:0}
#seo-landing .sl-links a{display:inline-block;padding:6px 14px;border:1px solid var(--border);border-radius:99px;background:var(--surface);text-decoration:none;color:var(--text);font-size:15px}
#seo-landing .sl-links a[aria-current]{border-color:var(--primary);color:var(--primary)}
#seo-landing .sl-stations li{padding:10px 0;border-bottom:1px solid var(--border)}
#seo-landing .sl-name{color:var(--text);font-weight:700}
#seo-landing .sl-meta{display:block;font-size:14px}
#seo-landing .sl-play{margin-left:8px;font-weight:700;white-space:nowrap}
#seo-landing footer{margin-top:44px;padding-top:16px;border-top:1px solid var(--border);font-size:14px;color:var(--muted)}
#seo-landing footer p{font-size:14px}
`.replace(/\n/g, '');

const header = '<a class="sl-top" href="/"><img src="/brand/onda-radio.png" alt="" width="44" height="41">ONDA</a>';
const cta = '<div class="sl-cta"><a class="sl-btn" href="/">Escuchar en la web</a>'
  + `<a class="sl-btn sl-alt" href="${esc(PLAY)}" target="_blank" rel="noopener" data-goatcounter-click="click-play-store">Android (prueba cerrada en Google Play)</a></div>`;
const linkList = (items, current) => `<ul class="sl-links">${items.map(p => `<li><a href="${p.href}"${p === current ? ' aria-current="page"' : ''}>${esc(p.name)}</a></li>`).join('')}</ul>`;
const countries = pages.filter(p => p.kind === 'country');
const genres = pages.filter(p => p.kind === 'genre');
const directory = current => (countries.length ? `<h2>Radios por país</h2>${linkList(countries, current)}` : '')
  + (genres.length ? `<h2>Radios por género</h2>${linkList(genres, current)}` : '');
const credit = `<p>Las emisoras proceden de <a href="https://www.radio-browser.info" rel="noopener">Radio Browser</a>, una base de datos comunitaria; esta lista es una instantánea del ${longDate(snapshot.date)}. ONDA no está afiliada a las emisoras: nombres, logotipos y emisiones pertenecen a sus titulares.</p>`;
const footer = `<footer>${credit}<p><a href="/radios.html">Radios por país y género</a> · <a href="/privacidad.html">Privacidad</a> · <a href="/terminos.html">Términos de uso</a></p></footer>`;

function meta({title, description, url}) {
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    '<meta name="theme-color" content="#0B1326">',
    '<link rel="manifest" href="/manifest.json">',
    '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="ONDA">',
    '<meta property="og:locale" content="es_PE">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${OG_IMAGE}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="ONDA, radio del mundo en vivo: capturas de la app en el móvil y en la web">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${OG_IMAGE}">`,
  ].join('\n');
}

function staticPage({title, description, url, body, ld}) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${meta({title, description, url})}
<link rel="icon" href="/favicon.ico">
${ld ? jsonLd(ld) + '\n' : ''}<style>html,body{margin:0;background:#0B1326}${CSS}#seo-landing{height:auto;overflow:visible;min-height:100vh}</style>
<script>if(location.hostname==='onda.lunalav.pe'){var s=document.createElement('script');s.async=true;s.src='${GOAT_SCRIPT}';s.setAttribute('data-goatcounter','${GOAT_ENDPOINT}');document.head.appendChild(s);}</script>
</head>
<body>
<main id="seo-landing"><div class="sl-wrap">
${header}
${body}
${footer}
</div></main>
</body>
</html>
`;
}

function stationItem(station, page) {
  const place = page.kind === 'country' ? [station.region] : [station.region, station.country];
  const where = place.filter(Boolean).map(v => clip(v, 40)).join(', ') || station.country;
  const tags = (station.tags ?? []).filter(t => TAGS[t] && t !== page.key).slice(0, 3).map(t => TAGS[t]);
  const details = [where, ...tags].filter(Boolean).map(esc).join(' · ');
  return `<li><span class="sl-name">${esc(clip(station.name, 90))}</span><a class="sl-play" href="/radio/${station.id}" aria-label="Escuchar ${esc(clip(station.name, 90))}">Escuchar</a>`
    + (details ? `<span class="sl-meta">${details}</span>` : '') + '</li>';
}

function stationPage(page) {
  const body = `<h1>${esc(page.h1)}</h1>
<p>${esc(page.intro)}</p>
${cta}
<h2>${page.kind === 'country' ? `Emisoras de ${esc(page.name)}` : `Emisoras de ${esc(page.about)}`}</h2>
<ol class="sl-stations">${page.items.map(s => stationItem(s, page)).join('')}</ol>
<p>En ONDA también puedes buscar otras emisoras, explorar el mapa del mundo y guardar tus favoritas.</p>
${directory(page)}`;
  return staticPage({...page, body, ld: {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: page.h1, description: page.description, url: page.url, inLanguage: 'es',
    isPartOf: {'@type': 'WebSite', name: 'ONDA', url: `${SITE}/`},
  }});
}

function hubPage() {
  const url = `${SITE}/radios.html`;
  const body = `<h1>Radios en vivo por país y género</h1>
<p>Elige un país o un género para ver algunas de las emisoras más populares del catálogo de ONDA y escucharlas gratis en la web.</p>
${cta}
${directory(null)}`;
  return staticPage({title: 'Radios en vivo por país y género | ONDA', url, body,
    description: 'Radios en vivo de Perú, México, Argentina, Colombia, España y más países, y de salsa, cumbia, rock, pop o noticias. Escúchalas gratis en ONDA.'});
}

// ---------- index.html (home + SPA shell) ----------
const HOME = {
  title: 'ONDA — Radio del mundo en vivo, gratis',
  description: 'ONDA es una app gratuita para escuchar radios en vivo de todo el mundo: busca por país o género, explora el mapa mundial y guarda tus emisoras favoritas.',
  url: `${SITE}/`,
};
const homeLd = [
  {'@context': 'https://schema.org', '@type': 'WebSite', name: 'ONDA', url: `${SITE}/`, inLanguage: 'es', description: HOME.description},
  {'@context': 'https://schema.org', '@type': 'WebApplication', name: 'ONDA', url: `${SITE}/`, inLanguage: 'es', description: HOME.description,
    applicationCategory: 'MultimediaApplication', operatingSystem: 'Web, Android', image: OG_IMAGE,
    offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'}},
];
/** Hides the landing on app routes before first paint; the SPA replaces #root children anyway once mounted. */
const routeScript = "<script>if(location.pathname!=='/')document.documentElement.className+=' onda-app-route';</script>";
/** count.js event binding is disabled (no_events) because React removes these nodes; this delegated listener counts instead. */
const clickScript = `<script>document.addEventListener('click',function(e){var t=e.target&&e.target.closest&&e.target.closest('#seo-landing [data-goatcounter-click]');var g=window.goatcounter;if(!t||location.hostname!=='${GOAT_HOST}'||!g||!g.count)return;var n=t.getAttribute('data-goatcounter-click');g.count({path:n,title:n,event:true});});</script>`;
const landing = `<main id="seo-landing"><div class="sl-wrap">
${header}
<h1>Radio del mundo en vivo, gratis</h1>
<p>ONDA te permite escuchar miles de radios en vivo de todo el mundo, gratis y sin registro. Busca por país o género, recorre el mapa y guarda tus emisoras favoritas.</p>
${cta}
<h2>Qué puedes hacer en ONDA</h2>
<ul>${FEATURES.map(([lead, rest]) => `<li><strong>${lead}</strong> ${rest}</li>`).join('')}</ul>
${directory(null)}
<p><a href="/radios.html">Ver todas las radios por país y género</a></p>
${footer}
</div></main>`;

function buildIndex() {
  const file = path.join(dist, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('id="seo-landing"')) { console.log('SEO landing already present in dist/index.html.'); return; }
  const replaceOnce = (pattern, value, what) => {
    if (!pattern.test(html)) throw new Error(`dist/index.html: ${what} not found.`);
    html = html.replace(pattern, value);
  };
  replaceOnce(/<html[^>]*>/, '<html lang="es">', '<html>');
  replaceOnce(/<title>[^<]*<\/title>\s*/, '', '<title>');
  html = html.replace(/<meta name="description"[^>]*>\s*/g, '').replace(/<meta name="theme-color"[^>]*>\s*/g, '');
  replaceOnce(/<noscript>[\s\S]*?<\/noscript>/, '<noscript><p style="margin:0;padding:10px 18px;background:#131C33;color:#F4F8FF;font:14px/1.5 system-ui,sans-serif">Para escuchar las radios en ONDA necesitas activar JavaScript en tu navegador.</p></noscript>', '<noscript>');
  const head = [meta(HOME), ...homeLd.map(jsonLd), routeScript,
    `<style>${CSS}body:has(#seo-landing){margin:0;background:#0B1326}.onda-app-route #seo-landing{display:none}</style>`, clickScript].join('\n');
  replaceOnce(/<meta charset="utf-8"\s*\/?>/i, match => `${match}\n${head}`, '<meta charset>');
  replaceOnce(/<div id="root">\s*<\/div>/, `<div id="root">${landing}</div>`, '<div id="root">');
  fs.writeFileSync(file, html);
}

function write(relative, content) {
  const file = path.join(dist, relative);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, content);
}

if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('Run the web export first: dist/index.html is missing.');
// Icons and the OG image travel as base64 text (see make-images.py) so the export needs no Python/Pillow.
const images = JSON.parse(fs.readFileSync(path.join(__dirname, 'images.b64.json'), 'utf8'));
for (const [relative, data] of Object.entries(images)) write(relative, require('node:buffer').Buffer.from(data, 'base64'));
buildIndex();
write('radios.html', hubPage());
for (const page of pages) write(`radios/${page.slug}.html`, stationPage(page));
const urls = [`${SITE}/`, `${SITE}/radios.html`, ...pages.map(p => p.url)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${esc(url)}</loc>${url.includes('/radios/') ? `<lastmod>${snapshot.date}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`SEO build: index.html landing, radios.html and ${pages.length} pages (snapshot ${snapshot.date}), sitemap.xml, robots.txt.`);
