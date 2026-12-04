import { currentLanguage, genreDictionary } from './index';

const cache = new Map<string, Intl.DisplayNames | null>();
function displayNames(lang: string, type: 'region' | 'language') {
  const key = lang + type;
  if (!cache.has(key)) {
    try {cache.set(key, typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames([lang], {type, fallback: 'none'}) : null);}
    catch {cache.set(key, null);}
  }
  return cache.get(key) ?? null;
}
const capitalize = (value: string) => value.charAt(0).toLocaleUpperCase() + value.slice(1);

/** Country name in the chosen language from its ISO code; the catalog's (Spanish) name when the runtime cannot. */
export function countryName(code: string | undefined, fallback = '', lang = currentLanguage()) {
  if (code && /^[A-Za-z]{2}$/.test(code)) {
    try {
      const name = displayNames(lang, 'region')?.of(code.toUpperCase());
      if (name) return name;
    } catch {/* Unknown region code. */}
  }
  return fallback || code || '';
}

/** Language name in the chosen language from its ISO 639 code (e.g. "es" → "Spanish" in English). */
export function languageName(code: string | undefined, fallback = '', lang = currentLanguage()) {
  if (code && /^[A-Za-z]{2,3}$/.test(code)) {
    try {
      const name = displayNames(lang, 'language')?.of(code.toLowerCase());
      if (name) return capitalize(name);
    } catch {/* Unknown language code. */}
  }
  return fallback || code || '';
}

/**
 * Genre label: the language's own dictionary first; the catalog API label is Spanish, so it is
 * only used for Spanish; otherwise the raw catalog tag, capitalised (Radio Browser tags are mostly English).
 */
export function genreName(tag: string, apiLabel?: string, lang = currentLanguage()) {
  return genreDictionary(lang)[tag] ?? (lang === 'es' && apiLabel ? apiLabel : capitalize(tag));
}
