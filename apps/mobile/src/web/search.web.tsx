import {useEffect, useState} from 'react';
import {useLocalSearchParams} from 'expo-router';
import {useStationFeed} from '../catalog';
import {useT} from '../i18n';
import {useLocalizedCountries, useLocalizedLanguages, useLocalizedTags} from '../i18n/catalog';
import {useLibrary} from '../library';
import {formatCount} from '../ui';
import {FeedGrid} from './stations.web';

export default function DesktopSearch() {
  const params = useLocalSearchParams<{q?: string; country?: string; tag?: string}>();
  const [text, setText] = useState(params.q ?? ''); const [query, setQuery] = useState(params.q ?? '');
  const [country, setCountry] = useState(params.country ?? ''); const [tag, setTag] = useState(params.tag ?? ''); const [language, setLanguage] = useState('');
  const t = useT(); const countries = useLocalizedCountries(); const tags = useLocalizedTags(); const languages = useLocalizedLanguages();
  const remember = useLibrary(s => s.rememberSearch);
  useEffect(() => {const timer = setTimeout(() => setQuery(text.trim()),350); return () => clearTimeout(timer);}, [text]);
  const feed = useStationFeed({q: query || undefined, country: country || undefined, tag: tag || undefined, language: language || undefined, order: 'popular'}, {limit: 30});
  const filtered = !!(query || country || tag || language);
  return <div className="onda-page"><div className="onda-page-inner"><span className="onda-eyebrow">{t('webSearch.eyebrow')}</span><h1 className="onda-page-title">{t('webSearch.title')}</h1><p className="onda-page-description">{t('webSearch.description')}</p>
    <form className="onda-filterbar" role="search" onSubmit={event => {event.preventDefault(); if (text.trim()) remember(text.trim()); setQuery(text.trim());}}>
      <label>{t('webSearch.term')}<input aria-label={t('webSearch.termA11y')} value={text} placeholder={t('webSearch.termPlaceholder')} onChange={event => setText(event.target.value)}/></label>
      <label>{t('world.country')}<select aria-label={t('webSearch.byCountry')} value={country} onChange={event => setCountry(event.target.value)}><option value="">{t('world.everywhere')}</option>{countries.data?.map(item => <option key={item.code} value={item.code}>{item.name} · {formatCount(item.count)}</option>)}</select></label>
      <label>{t('world.genre')}<select aria-label={t('webSearch.byGenre')} value={tag} onChange={event => setTag(event.target.value)}><option value="">{t('webSearch.allGenres')}</option>{tag && !tags.data?.some(item => item.value === tag) && <option value={tag}>{tag}</option>}{tags.data?.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      <label>{t('world.language')}<select aria-label={t('webSearch.byLanguage')} value={language} onChange={event => setLanguage(event.target.value)}><option value="">{t('webSearch.allLanguages')}</option>{languages.data?.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      {filtered && <button type="button" onClick={() => {setText(''); setCountry(''); setTag(''); setLanguage('');}}>{t('search.clearFilters')}</button>}
    </form>
    {(countries.isError || tags.isError || languages.isError) && <p className="onda-page-description" role="status">{t('webSearch.filterError')}</p>}
    <div className="onda-section-heading"><h2>{t(filtered ? 'webSearch.results' : 'webSearch.popular')}</h2><span className="onda-text-link" aria-live="polite">{feed.total !== null ? t('common.stations', {count: feed.total}) : t('webSearch.searching')}</span></div>
    <FeedGrid items={feed.items} pending={feed.isPending} error={feed.error?.message} retry={feed.refetch}/>
    {feed.hasNextPage && !feed.capped && <div className="onda-pagination"><button className="onda-button secondary" onClick={feed.loadMore} disabled={feed.isFetchingNextPage}>{t(feed.isFetchingNextPage ? 'webSearch.loadingMore' : 'webSearch.loadMore')}</button></div>}
    {feed.capped && <p className="onda-local-note">{t('webSearch.capped')}</p>}
  </div></div>;
}
