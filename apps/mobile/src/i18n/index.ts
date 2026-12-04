import { useCallback } from 'react';
import { create } from 'zustand';
import es from './locales/es.json';
import { detectLanguage, loadSavedLanguage, saveLanguage } from './storage';

/**
 * Lightweight i18n: one JSON file per language in ./locales (es.json is the reference and the fallback).
 * Adding a language only needs a new file such as locales/pt.json with the same keys; Metro discovers it.
 */
type Dict = {[key: string]: string | Dict};
type Leaves<T, P extends string = ''> = {[K in keyof T & string]: T[K] extends string ? `${P}${K}` : Leaves<T[K], `${P}${K}.`>}[keyof T & string];
type StripPlural<K extends string> = K extends `${infer B}_${'one' | 'other'}` ? B : K;
/** Every translation key, checked by TypeScript against es.json. */
export type TKey = StripPlural<Leaves<typeof es>>;
export type TParams = Record<string, string | number>;

const DEFAULT = 'es';

function discover(): Record<string, Dict> {
  try {
    const context = (require as unknown as {context: (dir: string, deep: boolean, match: RegExp) => {keys(): string[]; (key: string): Dict}})
      .context('./locales', false, /\.json$/);
    const found = Object.fromEntries(context.keys().map(key => [key.replace(/^.*\/|\.json$/g, ''), context(key)]));
    if (found[DEFAULT]) return found;
  } catch {/* Unit tests run without Metro: Spanish only. */}
  return {es};
}

const locales = discover();
/** Selectable languages, Spanish first, each named in its own language ("Español", "English"). */
export const languages = Object.keys(locales).sort((a, b) => a === DEFAULT ? -1 : b === DEFAULT ? 1 : a.localeCompare(b))
  .map(code => ({code, name: String((locales[code].meta as Dict).name)}));
const supported = languages.map(l => l.code);

export const useI18n = create<{lang: string; setLang: (lang: string) => void}>(set => ({
  lang: detectLanguage(supported, DEFAULT),
  setLang: lang => {if (!locales[lang]) return; saveLanguage(lang); set({lang});},
}));
void loadSavedLanguage(supported).then(saved => {if (saved && saved !== useI18n.getState().lang) useI18n.setState({lang: saved});});

const plurals = new Map<string, Intl.PluralRules>();
function lookup(dict: Dict, key: string): string | undefined {
  let node: string | Dict | undefined = dict;
  for (const part of key.split('.')) node = typeof node === 'object' ? node[part] : undefined;
  return typeof node === 'string' ? node : undefined;
}
function resolve(lang: string, key: string, count?: number) {
  for (const dict of [locales[lang], locales[DEFAULT]]) {
    if (!dict) continue;
    if (typeof count === 'number') {
      let rules = plurals.get(lang);
      if (!rules) {rules = new Intl.PluralRules(lang); plurals.set(lang, rules);}
      const plural = lookup(dict, `${key}_${rules.select(count)}`) ?? lookup(dict, `${key}_other`);
      if (plural) return plural;
    }
    const value = lookup(dict, key);
    if (value !== undefined) return value;
  }
  return key;
}

/** Translates a key; {name} placeholders are replaced from params, and a numeric `count` picks _one/_other forms. */
export function translate(lang: string, key: TKey, params?: TParams) {
  const value = resolve(lang, key, typeof params?.count === 'number' ? params.count : undefined);
  if (!params) return value;
  return value.replace(/\{(\w+)\}/g, (all, name: string) => {
    const v = params[name];
    return v === undefined ? all : typeof v === 'number' ? formatNumber(v, lang) : v;
  });
}

/** Current language outside React (error messages, document metadata). Components use useT() so they re-render. */
export const currentLanguage = () => useI18n.getState().lang;
export const t = (key: TKey, params?: TParams) => translate(currentLanguage(), key, params);
export function useT() {
  const lang = useI18n(s => s.lang);
  return useCallback((key: TKey, params?: TParams) => translate(lang, key, params), [lang]);
}
export const useLanguage = () => useI18n(s => s.lang);

export const formatNumber = (n: number, lang = currentLanguage()) => n.toLocaleString(lang);

/** Raw access to a language's genre dictionary (keys are catalog tags such as "news" or "top 40"). */
export function genreDictionary(lang: string) {
  return (locales[lang]?.genres ?? locales[DEFAULT].genres) as Record<string, string>;
}
