import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { usePlaces, useStationFeed } from '../catalog';
import { useLocalizedCountries, useLocalizedLanguages, useLocalizedTags } from '../i18n/catalog';
import { useLibrary } from '../library';
import { useTheme } from '../theme';
import { Ionicons } from '../icons';
import { Chip, EmptyState, ListFooter, Loading, Message, Muted, OptionPicker, ScreenHeader, SearchField, SectionTitle, StationRow, Label, flag, fold, formatCount, tagLabel } from '../ui';
import { useT, type TKey } from '../i18n';

type Tab = 'all' | 'stations' | 'countries' | 'genres' | 'places';
const tabs: {id: Tab; label: TKey}[] = [{id: 'all', label: 'search.tabAll'}, {id: 'stations', label: 'search.tabStations'}, {id: 'countries', label: 'search.tabCountries'}, {id: 'genres', label: 'search.tabGenres'}, {id: 'places', label: 'search.tabPlaces'}];

export default function Search() {
  const c = useTheme(); const t = useT();
  const params = useLocalSearchParams<{country?: string; tag?: string; q?: string}>();
  const [text, setText] = useState(params.q ?? '');
  const [q, setQ] = useState(params.q ?? '');
  const [tab, setTab] = useState<Tab>('all');
  const [country, setCountry] = useState(params.country ?? '');
  const [tag, setTag] = useState(params.tag ?? '');
  const [language, setLanguage] = useState('');
  const [region, setRegion] = useState('');
  const [picker, setPicker] = useState<'language' | null>(null);
  const searches = useLibrary(s => s.searches); const remember = useLibrary(s => s.rememberSearch);
  useEffect(() => {const timer = setTimeout(() => setQ(text.trim()), 350); return () => clearTimeout(timer);}, [text]);
  const countries = useLocalizedCountries(); const tags = useLocalizedTags(); const languages = useLocalizedLanguages(); const places = usePlaces(country || undefined);
  const filters = {q: q || undefined, country: country || undefined, tag: tag || undefined, language: language || undefined, region: region || undefined};
  const anyFilter = !!(q || country || tag || language || region);
  const feed = useStationFeed(filters, {limit: 30, enabled: anyFilter || tab === 'stations'});
  const needle = fold(q);
  const countryMatches = useMemo(() => (countries.data ?? []).filter(x => !needle || fold(x.name).includes(needle)), [countries.data, needle]);
  const tagMatches = useMemo(() => (tags.data ?? []).filter(x => !needle || fold(x.label).includes(needle) || x.value.includes(needle)), [tags.data, needle]);
  const placeMatches = useMemo(() => (places.data ?? []).filter(x => !needle || fold(x.name).includes(needle)), [places.data, needle]);
  const countryName = countries.data?.find(x => x.code === country)?.name ?? country;
  const clear = () => {setCountry(''); setTag(''); setLanguage(''); setRegion(''); setText('');};
  const chooseCountry = (code: string) => {setCountry(code); setRegion(''); setText(''); setTab('stations');};
  const chooseTag = (value: string) => {setTag(value); setText(''); setTab('stations');};
  const choosePlace = (name: string) => {setRegion(name); setText(''); setTab('stations');};
  const commit = () => {if (text.trim().length >= 2) remember(text.trim());};

  const active = [
    country && {key: 'country', label: `${flag(country)} ${countryName}`, remove: () => {setCountry(''); setRegion('');}},
    region && {key: 'region', label: region, remove: () => setRegion('')},
    tag && {key: 'tag', label: tags.data?.find(x => x.value === tag)?.label ?? tagLabel(tag), remove: () => setTag('')},
    language && {key: 'language', label: languages.data?.find(l => l.value === language)?.label ?? language, remove: () => setLanguage('')},
  ].filter(Boolean) as {key: string; label: string; remove: () => void}[];

  const header = <View style={{gap: 12, paddingBottom: 8}}>
    <SearchField value={text} onChange={setText} onSubmit={commit} autoFocus={!params.country && !params.tag} placeholder={t('search.placeholder')} label={t('search.label')}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8}}>{tabs.map(x => <Chip key={x.id} label={t(x.label)} selected={tab === x.id} onPress={() => setTab(x.id)}/>)}</ScrollView>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8, alignItems: 'center'}}>
      {active.map(f => <Chip key={f.key} label={f.label} selected onRemove={f.remove}/>)}
      <Chip label={t(language ? 'search.changeLanguage' : 'search.language')} icon="language-outline" onPress={() => setPicker('language')}/>
      {active.length > 0 && <Pressable accessibilityRole="button" onPress={clear} hitSlop={8} style={{paddingHorizontal: 6, minHeight: 38, justifyContent: 'center'}}><Label style={{color: c.primaryText, fontWeight: '700', fontSize: 13}}>{t('search.clearFilters')}</Label></Pressable>}
    </ScrollView>
    {!text && searches.length > 0 && tab === 'all' && !anyFilter && <View style={{gap: 8}}>
      <SectionTitle title={t('search.recent')}/>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{searches.slice(0, 8).map(s => <Chip key={s} label={s} icon="time-outline" onPress={() => setText(s)}/>)}</View>
    </View>}
  </View>;

  const stationList = (title: string) => <FlatList data={feed.items} keyExtractor={s => s.id} ListHeaderComponent={<>{header}<View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 4, paddingBottom: 4}}><Label accessibilityRole="header" style={{fontSize: 18, lineHeight: 24, fontWeight: '800'}}>{title}</Label>{feed.total !== null && <Muted accessibilityLiveRegion="polite">{t('common.stations', {count: feed.total})}</Muted>}</View></>}
    contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 24}} keyboardShouldPersistTaps="handled" onEndReachedThreshold={0.6} onEndReached={feed.loadMore}
    renderItem={({item}) => <StationRow station={item}/>}
    ListEmptyComponent={feed.isPending ? <Loading rows={6}/> : feed.isError ? <Message title={t('search.failed')} body={feed.error.message} retry={() => feed.refetch()}/> :
      <EmptyState icon="search-outline" title={t('search.noResults')} body={(q ? t('search.noResultsFor', {q}) : t('search.noResultsPlain')) + (active.length ? t('search.withFilters') : '') + t('search.noResultsHint')}>
        {active.length > 0 && <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center'}}>{active.map(f => <Chip key={f.key} label={f.label} onRemove={f.remove}/>)}</View>}
      </EmptyState>}
    ListFooterComponent={<ListFooter feed={feed}/>}/>;

  const languagePicker = picker === 'language' && <OptionPicker title={t('search.language')} selected={language} onClose={() => setPicker(null)} onSelect={setLanguage}
    loading={languages.isPending} error={languages.error?.message} retry={() => languages.refetch()}
    options={(languages.data ?? []).map(l => ({value: l.value, label: l.label, detail: formatCount(l.count)}))}/>;

  let body;
  if (tab === 'stations' || (tab === 'all' && anyFilter && (country || tag || language || region))) body = stationList(t(anyFilter ? 'search.stations' : 'search.mostPlayed'));
  else if (tab === 'countries') body = <FlatList data={countryMatches} keyExtractor={x => x.code} ListHeaderComponent={header} contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 24}} keyboardShouldPersistTaps="handled" initialNumToRender={20}
    ListEmptyComponent={countries.isPending ? <Loading/> : countries.isError ? <Message title={t('search.countriesFailed')} body={countries.error.message} retry={() => countries.refetch()}/> : <Muted>{t('search.noCountry')}</Muted>}
    renderItem={({item}) => <FacetRow leading={flag(item.code)} label={item.name} detail={t('common.stations', {count: item.count})} selected={item.code === country} onPress={() => chooseCountry(item.code)}/>}/>;
  else if (tab === 'genres') body = <FlatList data={tagMatches} keyExtractor={x => x.value} ListHeaderComponent={header} contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 24}} keyboardShouldPersistTaps="handled"
    ListEmptyComponent={tags.isPending ? <Loading/> : tags.isError ? <Message title={t('search.genresFailed')} body={tags.error.message} retry={() => tags.refetch()}/> : <Muted>{t('search.noGenre')}</Muted>}
    renderItem={({item}) => <FacetRow icon="musical-notes-outline" label={item.label} detail={t('common.stations', {count: item.count})} selected={item.value === tag} onPress={() => chooseTag(item.value)}/>}/>;
  else if (tab === 'places') body = <FlatList data={country ? placeMatches : []} keyExtractor={x => x.name} ListHeaderComponent={header} contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 24}} keyboardShouldPersistTaps="handled"
    ListEmptyComponent={!country ? <EmptyState icon="business-outline" title={t('search.pickCountry')} body={t('search.pickCountryBody')}><Chip label={t('search.seeCountries')} selected onPress={() => setTab('countries')}/></EmptyState>
      : places.isPending ? <Loading/> : places.isError ? <Message title={t('search.placesFailed')} body={places.error.message} retry={() => places.refetch()}/> : <Muted>{t('search.noPlaces', {country: countryName})}</Muted>}
    renderItem={({item}) => <FacetRow icon="location-outline" label={item.name} detail={t('common.stations', {count: item.count})} selected={item.name === region} onPress={() => choosePlace(item.name)}/>}/>;
  else body = <FlatList data={q ? feed.items.slice(0, 6) : []} keyExtractor={s => s.id} contentContainerStyle={{paddingHorizontal: 20, paddingBottom: 24}} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<>{header}{q ? <SectionTitle title={t('search.stations')} action={feed.items.length > 6 ? t('common.seeAllF') : undefined} onPress={() => setTab('stations')}/> : null}</>}
    renderItem={({item}) => <StationRow station={item}/>}
    ListEmptyComponent={q ? (feed.isPending ? <Loading/> : feed.isError ? <Message title={t('search.failed')} body={feed.error.message} retry={() => feed.refetch()}/> : <Muted style={{paddingVertical: 8}}>{t('search.noStationNamed')}</Muted>) : null}
    ListFooterComponent={<View style={{gap: 14, paddingTop: 14}}>
      {(!q || countryMatches.length > 0) && <SectionTitle title={t('search.countries')} action={t('search.seeAllM')} onPress={() => setTab('countries')}/>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 14}}>
        {(q ? countryMatches : [...(countries.data ?? [])].sort((a, b) => b.count - a.count)).slice(0, 12).map(x => <Pressable key={x.code} accessibilityRole="button" accessibilityLabel={x.name} onPress={() => chooseCountry(x.code)} style={{width: 72, alignItems: 'center', gap: 6}}>
          <View style={{width: 58, height: 58, borderRadius: 29, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border}}><Text style={{fontSize: 30}}>{flag(x.code)}</Text></View>
          <Muted numberOfLines={2} style={{fontSize: 11, lineHeight: 14, textAlign: 'center', color: c.text}}>{x.name}</Muted>
        </Pressable>)}
        {countries.isPending && <Loading rows={1}/>}
      </ScrollView>
      {(!q || tagMatches.length > 0) && <SectionTitle title={t('search.genres')} action={t('search.seeAllM')} onPress={() => setTab('genres')}/>}
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{tagMatches.slice(0, 14).map(x => <Chip key={x.value} label={x.label} onPress={() => chooseTag(x.value)}/>)}</View>
    </View>}/>;

  return <View style={{flex: 1, backgroundColor: 'transparent'}}>
    <ScreenHeader title={t('search.title')} subtitle={t('search.subtitle')} back/>
    {body}
    {languagePicker}
  </View>;
}

function FacetRow({label, detail, leading, icon, selected, onPress}: {label: string; detail: string; leading?: string; icon?: React.ComponentProps<typeof Ionicons>['name']; selected: boolean; onPress: () => void}) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={onPress} style={({pressed}) => ({minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: c.border, opacity: pressed ? .6 : 1})}>
    {leading ? <Text style={{fontSize: 24}}>{leading}</Text> : <Ionicons name={icon!} size={22} color={c.primaryText}/>}
    <Label numberOfLines={1} style={{flex: 1, fontWeight: selected ? '700' : '500'}}>{label}</Label><Muted>{detail}</Muted>
    <Ionicons name={selected ? 'checkmark-circle' : 'chevron-forward'} size={18} color={selected ? c.primaryText : c.muted}/>
  </Pressable>;
}
