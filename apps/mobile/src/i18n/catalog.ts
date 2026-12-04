import { useMemo } from 'react';
import { useCountries, useLanguages, useTags } from '../catalog';
import { useLanguage } from './index';
import { countryName, genreName, languageName } from './names';

/** Catalog facets with names in the chosen language; codes, counts and API behaviour are unchanged. */
export function useLocalizedCountries() {
  const query = useCountries(); const lang = useLanguage();
  const data = useMemo(() => query.data?.map(x => ({...x, name: countryName(x.code, x.name, lang)})).sort((a, b) => a.name.localeCompare(b.name, lang)), [query.data, lang]);
  return {...query, data};
}
export function useLocalizedTags() {
  const query = useTags(); const lang = useLanguage();
  const data = useMemo(() => query.data?.map(x => ({...x, label: genreName(x.value, x.label, lang)})), [query.data, lang]);
  return {...query, data};
}
export function useLocalizedLanguages() {
  const query = useLanguages(); const lang = useLanguage();
  const data = useMemo(() => query.data?.map(x => ({...x, label: languageName(x.value, x.label, lang)})), [query.data, lang]);
  return {...query, data};
}
