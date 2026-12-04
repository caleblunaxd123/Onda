import { useMemo, useState } from 'react';
import { View, Pressable, ScrollView, useWindowDimensions, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '../icons';
import { useCountries, useStationFeed, useTags } from '../catalog';
import { daySeed, listeningProfile, pickForDay } from '../discovery';
import { recentIdsSnapshot, uniqueBroadcasts, useLibrary, useLibraryHydrated } from '../library';
import { gradientStyle, greeting, moods, useTheme } from '../theme';
import { isActive, player, usePlayer } from '../player';
import { BrandHeader, Page, Label, Muted, StationRow, Artwork, Loading, Message, SectionTitle, StationTile, IconButton, LiveBadge, flag, tagLabel, cardStyle } from '../ui';
import type { Station } from '../types';
import { LegalLinks } from '../web/legal-links';
import { useT } from '../i18n';
import { countryName as localizedCountry } from '../i18n/names';

export default function Home() {
  const c = useTheme(); const hydrated = useLibraryHydrated();
  if (!hydrated) return <View style={{flex: 1, backgroundColor: c.bg}}/>;
  return <HomeContent/>;
}

function HomeContent() {
  const c = useTheme(); const t = useT(); const {width} = useWindowDimensions();
  const library = useLibrary();
  // Captured once: playing a station must not remove it from the cards the person is looking at.
  const [recentAtOpen] = useState(() => recentIdsSnapshot());
  const [tag, setTag] = useState('');
  const seed = daySeed();
  const profile = useMemo(() => listeningProfile(library.favorites, library.history, library.collections), [library.favorites, library.history, library.collections]);
  const likedTags = [...new Set([...profile.tags, ...library.likedTags])].slice(0, 5);
  const countries = useCountries();
  // The listening country comes from device time zone or an explicit choice, never GPS.
  const countryName = localizedCountry(library.country, countries.data?.find(x => x.code === library.country)?.name);
  const local = useStationFeed({country: library.country, order: 'popular'}, {limit: 8});
  const featured = useStationFeed({country: library.country, order: 'discover', seed, boostTags: likedTags, exclude: recentAtOpen.slice(0, 10)}, {limit: 12});
  const popular = useStationFeed({tag: tag || undefined, order: 'popular'}, {limit: 10});
  const tags = useTags();
  // Only genres that exist in the catalog facets (≥10 stations) and have a readable label.
  const known = new Map((tags.data ?? []).map(t => [t.value, t.label]));
  const chosen = library.likedTags.find(t => known.has(t));
  const inferred = profile.tags.find(t => known.has(t));
  const genre = chosen ?? inferred ?? pickForDay((tags.data ?? []).slice(0, 30).map(t => t.value), seed);
  const genreLabel = genre ? tagLabel(genre, known.get(genre)) : '';
  const genreFeed = useStationFeed({tag: genre, order: 'discover', seed, exclude: recentAtOpen}, {limit: 12, enabled: !!genre});
  const genreTitle = t('home.inTheWorld', {title: chosen ? t('home.becauseYouLike', {genre: genreLabel}) : inferred ? t('home.moreForYou', {genre: genreLabel.toLocaleLowerCase()}) : t('home.genreOfDay', {genre: genreLabel})});
  const hello = greeting();
  const cardWidth = Math.min(width, 480) - 40;
  const featuredItems = featured.items.slice(0, 5);
  return <View style={{flex: 1, backgroundColor: 'transparent'}}>
    <BrandHeader><IconButton icon="settings-outline" label={t('home.settings')} onPress={() => router.push('/settings')}/></BrandHeader>
    <Page>
    <Pressable accessibilityRole="search" accessibilityLabel={t('home.searchA11y')} onPress={() => router.push('/search')} style={[cardStyle(c), {borderRadius: 16, paddingHorizontal: 14, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: -4}]}>
      <Ionicons name="search" size={18} color={c.muted}/><Muted style={{fontSize: 14}}>{t('home.searchPlaceholder')}</Muted>
    </Pressable>
    <View style={{gap: 2}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}><Label style={{fontSize: 22, lineHeight: 28, fontWeight: '800'}}>{hello.text}</Label><Ionicons name={hello.icon} size={20} color={hello.icon === 'moon' ? c.accent : '#E5A110'}/></View>
      <Muted style={{fontSize: 14}}>{t('home.startWith', {country: countryName})}</Muted>
      <Pressable accessibilityRole="button" accessibilityLabel={t('home.changeCountryA11y')} onPress={() => router.push('/settings')}><Label style={{fontSize: 12, color: c.primaryText, paddingVertical: 8}}>{flag(library.country)} {countryName} · {t('home.changeCountry')}</Label></Pressable>
    </View>

    {featured.isPending ? <View style={{height: 186, borderRadius: 24, backgroundColor: c.surfaceAlt}}/> :
      featured.isError ? <Message title={t('home.catalogDown')} body={featured.error.message} retry={() => featured.refetch()}/> :
      featuredItems.length ? <FeaturedCarousel stations={featuredItems} width={cardWidth}/> :
      <Message title={t('home.tryAnother')} body={t('home.noCompatible')} icon="radio-outline"/>}
    {featured.stale && <Muted style={{marginTop: -10}}>{t('home.stale')}</Muted>}

    <SectionTitle title={t('home.favorites')} action={t('common.seeAllF')} onPress={() => router.push('/library')}/>
    {library.favorites.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 12, paddingHorizontal: 20}} style={{marginHorizontal: -20}}>{library.favorites.slice(0, 10).map(s => <StationTile key={s.id} station={s}/>)}</ScrollView> : <View style={[cardStyle(c), {padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center'}]}><Ionicons name="heart-outline" size={25} color={c.accent}/><Muted style={{flex: 1}}>{t('home.favoritesEmpty')}</Muted></View>}

    <SectionTitle title={t('home.radiosOf', {country: countryName})} action={t('common.seeAllF')} onPress={() => router.push({pathname: '/search', params: {country: library.country}})}/>
    {local.isPending ? <Loading rows={3}/> : local.isError ? <Message title={t('home.localFailed')} body={local.error.message} retry={() => local.refetch()}/> : local.items.length ? <View>{local.items.slice(0, 5).map(s => <StationRow key={s.id} station={s}/>)}</View> : <Message title={t('home.noneInCountry')} body={t('home.noneInCountryBody')} icon="earth-outline"/>}

    {library.history.length > 0 && <>
      <SectionTitle title={t('home.continue')} action={t('common.seeAll')} onPress={() => router.push('/library')}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 12}} style={{marginHorizontal: -20}} contentInset={{left: 20}}>
        <View style={{width: 8}}/>{uniqueBroadcasts(library.history).slice(0, 10).map(s => <StationTile key={s.id} station={s}/>)}<View style={{width: 8}}/>
      </ScrollView>
    </>}

    <SectionTitle title={t('home.byMood')}/>
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
      {moods.map(m => {
        const selected = tag === m.tag;
        return <Pressable key={m.tag} accessibilityRole="button" accessibilityLabel={t('home.moodA11y', {mood: t(m.name)})} accessibilityState={{selected}} onPress={() => setTag(selected ? '' : m.tag)}
          style={({pressed}) => ({width: '22%', flexGrow: 1, minHeight: 82, borderRadius: 18, backgroundColor: m.color + (c.isDark ? '26' : '17'), alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderColor: selected ? m.color : 'transparent', opacity: pressed ? .7 : 1})}>
          <Ionicons name={selected ? m.icon : `${m.icon}-outline`} size={26} color={m.color}/>
          <Label numberOfLines={1} style={{fontSize: 11, lineHeight: 14, fontWeight: '700', color: c.isDark ? c.text : m.color}}>{t(m.name)}</Label>
        </Pressable>;
      })}
    </View>

    <SectionTitle title={tag ? t('home.inTheWorld', {title: t(moods.find(m => m.tag === tag)?.name ?? 'moods.worldMusic')}) : t('home.popularWorld')} action={t('common.seeAll')} onPress={() => router.push({pathname: '/search', params: {tag}})}/>
    {popular.isPending ? <Loading rows={4}/> : popular.isError ? <Message title={t('home.sectionFailed')} body={popular.error.message} retry={() => popular.refetch()}/> :
      popular.items.length ? <View>{popular.items.slice(0, 5).map(s => <StationRow key={s.id} station={s}/>)}</View> :
      <Muted>{t('home.noMood')}</Muted>}

    {genre && genreFeed.items.length > 0 && <>
      <SectionTitle title={genreTitle} action={t('common.explore')} onPress={() => router.push({pathname: '/search', params: {tag: genre}})}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 12}} style={{marginHorizontal: -20}}>
        <View style={{width: 8}}/>{genreFeed.items.slice(0, 10).map(s => <StationTile key={s.id} station={s}/>)}<View style={{width: 8}}/>
      </ScrollView>
    </>}

    <Pressable accessibilityRole="button" accessibilityLabel={t('home.openMap')} onPress={() => router.push('/world')} style={({pressed}) => [cardStyle(c), {padding: 20, gap: 6, flexDirection: 'row', alignItems: 'center', opacity: pressed ? .8 : 1}]}>
      <View style={{flex: 1, gap: 4}}><Label style={{fontSize: 18, fontWeight: '800'}}>{t('home.worldToHear')}</Label><Muted>{countries.data ? t('home.countriesWithRadio', {count: countries.data.length}) : t('home.exploreByCountry')}</Muted></View>
      <View style={{width: 56, height: 56, borderRadius: 28, backgroundColor: c.primary + '1A', alignItems: 'center', justifyContent: 'center'}}><Ionicons name="earth" size={30} color={c.primaryText}/></View>
    </Pressable>
    <LegalLinks/>
  </Page>
  </View>;
}

function FeaturedCarousel({stations, width}: {stations: Station[]; width: number}) {
  const c = useTheme(); const t = useT(); const [index, setIndex] = useState(0); const playback = usePlayer();
  return <View style={{gap: 10}}>
    <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} snapToInterval={width + 12} decelerationRate="fast" style={{marginHorizontal: -20}} contentContainerStyle={{paddingHorizontal: 20, gap: 12}}
      onMomentumScrollEnd={e => setIndex(Math.round(e.nativeEvent.contentOffset.x / (width + 12)))}>
      {stations.map(station => {
        const current = playback.station?.id === station.id;
        const active = current && isActive(playback.state);
        return <Pressable key={station.id} accessibilityRole="button" accessibilityLabel={t(active ? 'station.pause' : 'station.listenTo', {name: station.name})} onPress={() => current ? player.toggle() : player.select(station)}
          style={{width, minHeight: 180, borderRadius: 24, padding: 18, overflow: 'hidden', ...gradientStyle(c.featured, c.featuredFallback)} as ViewStyle}>
          <View pointerEvents="none" style={{position: 'absolute', width: 200, height: 200, borderRadius: 100, right: -60, top: -70, backgroundColor: '#FFFFFF10'}}/>
          <View style={{flexDirection: 'row', gap: 16, alignItems: 'center'}}>
            <Artwork key={station.id} station={station} size={92}/>
            <View style={{flex: 1, gap: 4}}>
              <View style={{alignSelf: 'flex-start', backgroundColor: '#FFFFFF24', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2}}><Label style={{fontSize: 10, lineHeight: 15, color: '#E6E1FF', fontWeight: '800', letterSpacing: 1}}>{t('home.featured')}</Label></View>
              <Label numberOfLines={2} style={{fontSize: 21, lineHeight: 26, fontWeight: '800', color: '#FFFFFF'}}>{station.name}</Label>
              <Label numberOfLines={1} style={{fontSize: 13, lineHeight: 18, color: '#D7DEF2'}}>{flag(station.countryCode)} {[localizedCountry(station.countryCode, station.country), station.region].filter(Boolean).join(' · ')}</Label>
              <Label numberOfLines={1} style={{fontSize: 12, lineHeight: 17, color: '#C3CBE4'}}>{station.tags.slice(0, 2).map(x => tagLabel(x)).join(' · ') || station.codec}</Label>
            </View>
          </View>
          <View style={{marginTop: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
            {current && playback.state === 'playing' ? <LiveBadge/> : <Label style={{fontSize: 12, color: '#D7DEF2'}}>{current && active ? t('state.connecting') : t('home.tapToListen')}</Label>}
            <View style={{backgroundColor: '#FFFFFF', width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center'}}><Ionicons name={active ? 'pause' : 'play'} size={22} color="#1B2257" style={{marginLeft: active ? 0 : 2}}/></View>
          </View>
        </Pressable>;
      })}
    </ScrollView>
    <View style={{flexDirection: 'row', justifyContent: 'center', gap: 6}}>{stations.map((s, i) => <View key={s.id} style={{height: 6, width: i === index ? 18 : 6, borderRadius: 3, backgroundColor: i === index ? c.primary : c.border}}/>)}</View>
  </View>;
}
