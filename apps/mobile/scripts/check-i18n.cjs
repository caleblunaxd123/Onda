/* global __dirname */
/**
 * i18n guard (npm run check:i18n):
 *  1. Every locale in src/i18n/locales has exactly the same keys as es.json and the same {placeholders}.
 *  2. No user-visible Spanish text is left hard-coded in the interface code (app/ and src/).
 * A line can opt out with a `i18n-ignore` comment (brand names, technical strings).
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const localesDir = path.join(root, 'src/i18n/locales');
const problems = [];

// 1. Keys and placeholders.
const flatten = (node, prefix = '', out = {}) => {
  for (const [key, value] of Object.entries(node)) {
    // Genre tags may contain dots or spaces: the genres map is a single level.
    const name = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object') flatten(value, name, out); else out[name] = String(value);
  }
  return out;
};
const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
const locales = Object.fromEntries(fs.readdirSync(localesDir).filter(f => f.endsWith('.json'))
  .map(f => [f.replace(/\.json$/, ''), flatten(JSON.parse(fs.readFileSync(path.join(localesDir, f), 'utf8')))]));
const reference = locales.es;
if (!reference) problems.push('Missing reference locale es.json');
for (const [lang, messages] of Object.entries(locales)) {
  if (lang === 'es') continue;
  for (const key of Object.keys(reference)) {
    if (!(key in messages)) problems.push(`${lang}.json: missing key "${key}"`);
    else if (placeholders(reference[key]) !== placeholders(messages[key])) problems.push(`${lang}.json: placeholders differ for "${key}"`);
    else if (!messages[key].trim()) problems.push(`${lang}.json: empty translation for "${key}"`);
  }
  for (const key of Object.keys(messages)) if (!(key in reference)) problems.push(`${lang}.json: extra key "${key}" (not in es.json)`);
}

// 2. Hard-coded Spanish in the interface.
const SPANISH = /[áéíóúñ¿¡ÁÉÍÓÚÑ]|\b(de|del|la|las|el|los|una|uno|para|con|sin|por|tu|tus|mi|emisoras?|radios|buscar|cerrar|escuchar|reproducir|pausar|ajustes|biblioteca|favorit[ao]s?|colecci[oó]n|cancelar|guardar|borrar|eliminar|elige|prueba|explora|inicio|mundo|cargando|reintentar|todos?|todas?|país|ciudad|género|idioma)\b/i;
const ALLOWED = new Set(['ONDA', 'ONDA EXPERIENCE', 'Ctrl K', 'Radio Radar', 'RADAR', 'kbps', 'Radio']);
const files = [];
const walk = dir => {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {if (!['locales', 'generated', 'data', 'node_modules'].includes(entry.name)) walk(full);}
    else if (/\.(tsx?|jsx?)$/.test(entry.name) && !/\.test\./.test(entry.name)) files.push(full);
  }
};
walk(path.join(root, 'app')); walk(path.join(root, 'src'));
// Analytics event names and the static HTML template (not used by the SPA export) are not interface text.
const SKIP = new Set(['src/analytics.web.ts', 'src/analytics-config.ts', 'app/+html.tsx']);

for (const file of files) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  if (SKIP.has(rel)) continue;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  let inComment = false;
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (inComment) {if (trimmed.includes('*/')) inComment = false; return;}
    if (trimmed.startsWith('/*') || trimmed.startsWith('/**')) {if (!trimmed.includes('*/')) inComment = true; return;}
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('import ') || line.includes('i18n-ignore')) return;
    const code = line.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '');
    const report = (text, kind) => {
      const value = text.trim();
      if (!value || ALLOWED.has(value) || !/[A-Za-zÀ-ÿ]{2,}/.test(value)) return;
      problems.push(`${rel}:${index + 1}: ${kind} "${value.slice(0, 70)}"`);
    };
    // JSX text between tags, e.g. <Label>Cerrar</Label>.
    for (const m of code.matchAll(/>([^<>{}]*[A-Za-zÀ-ÿ][^<>{}]*)</g)) {
      if (/=>|&&|\|\||[;()]/.test(m[1])) continue; // arrow functions or expressions, not text
      if (SPANISH.test(m[1]) || /^[A-ZÁÉÍÓÚ][a-záéíóúñ]+(\s+[a-záéíóúñ]+)+\.?$/.test(m[1].trim())) report(m[1], 'JSX text');
    }
    // Visible attributes with a literal value.
    for (const m of code.matchAll(/\b(title|label|placeholder|accessibilityLabel|aria-label|alt|body|endLabel|subtitle|action|detail)="([^"]+)"/g)) report(m[2], `${m[1]}=`);
    // String literals that read as Spanish sentences (not keys such as 'search.title', paths or CSS).
    for (const m of code.matchAll(/(['"`])((?:(?!\1)[^\\]|\\.)*)\1/g)) {
      const value = m[2].replace(/\$\{[^}]*\}/g, ' '); // template literal holes are code, the rest is text
      if (/^[\w.-]+$/.test(value) || /^[/#.@]|https?:|^[\w-]+:[\w-]/.test(value) || !/\s/.test(value.trim()) && !/[áéíóúñ]/i.test(value)) continue;
      if (SPANISH.test(value) && /[a-záéíóúñ]{3,}/i.test(value)) report(value, 'string');
    }
  });
}

if (problems.length) {
  console.error(`i18n check failed (${problems.length}):\n` + problems.map(p => '  - ' + p).join('\n'));
  process.exitCode = 1;
} else {
  console.log(`i18n check passed: ${Object.keys(locales).join(', ')} share ${Object.keys(reference).length} keys; no hard-coded Spanish found in ${files.length} interface files.`);
}
