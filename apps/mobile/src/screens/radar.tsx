import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Share, View, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '../icons';
import { useCountries, useStationFeed } from '../catalog';
import { useT } from '../i18n';
import { countryName as localizedCountry } from '../i18n/names';
import { daySeed, listeningProfile } from '../discovery';
import { recentIdsSnapshot, useLibrary, useLibraryHydrated } from '../library';
import { isActive, player, usePlayer } from '../player';
import { gradientStyle, useTheme } from '../theme';
import { Label, Muted, Artwork, Chip, Favorite, Loading, Message, IconButton, BrandHeader, LiveBadge, PlayButton, flag, tagLabel, cardStyle, stateLabel } from '../ui';

export default function Radar() {
  const c = useTheme(); const hydrated = useLibraryHydrated();
  return hydrated ? <RadarContent/> : <View style={{flex: 1, backgroundColor: c.bg}}/>;
}

function RadarContent() {
  const c = useTheme(); const t = useT(); const playback = usePlayer(); const [height, setHeight] = useState(0);
  const [seed, setSeed] = useState(daySeed());
  const [autoTune, setAutoTune] = useState(false);
  const library = useLibrary();
  const profile = useMemo(() => listeningProfile(library.favorites, library.history, library.collections), [library.favorites, library.history, library.collections]);
  const [scope, setScope] = useState<'country' | 'world'>('country');
  // Captured once: tuning a card adds it to history, which must not reload the feed under the person's finger.
  const [recentAtOpen] = useState(() => recentIdsSnapshot());
  const countries = useCountries();
  const countryName = localizedCountry(library.country, countries.data?.find(x => x.code === library.country)?.name);
  const feed = useStationFeed({order: 'discover', seed, country: scope === 'country' ? library.country : undefined,
    boostTags: [...new Set([...profile.tags, ...library.likedTags])].slice(0, 5), boostCountries: [library.country, ...profile.countries], exclude: recentAtOpen}, {limit: 20});
  return <View style={{flex: 1, backgroundColor: 'transparent'}}>
    <BrandHeader title="Radio Radar" emoji="📡" subtitle={t(autoTune ? 'radar.autoOn' : 'radar.subtitle')}>
      <IconButton icon={autoTune ? 'radio' : 'radio-outline'} tint={autoTune ? c.primaryText : undefined} label={t(autoTune ? 'radar.autoDisable' : 'radar.autoEnable')} onPress={() => setAutoTune(!autoTune)}/>
      <IconButton icon="shuffle" label={t('radar.shuffle')} onPress={() => setSeed(Math.floor(Math.random() * 1e9))}/>
    </BrandHeader>
    <View style={{flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingBottom: 4}}>
      <Chip label={`${flag(library.country)} ${countryName}`} selected={scope === 'country'} onPress={() => setScope('country')}/>
      <Chip label={'🌍 ' + t('world.everywhere')} selected={scope === 'world'} onPress={() => setScope('world')}/>
    </View>
    <View style={{flex: 1}} onLayout={e => setHeight(e.nativeEvent.layout.height)}>
      {feed.isPending || !height ? <View style={{padding: 20}}><Loading rows={4}/></View> :
        feed.isError ? <View style={{padding: 20}}><Message title={t('radar.noSignal')} body={feed.error.message} retry={() => feed.refetch()}/></View> :
        !feed.items.length ? <View style={{padding: 20}}><Message title={t('radar.none')} body={scope === 'country' ? t('radar.noneInCountry', {country: countryName}) : t('radar.tryShuffle')} icon="radio-outline"/></View> :
        <FlatList data={feed.items} pagingEnabled keyExtractor={s => s.id} showsVerticalScrollIndicator={false} getItemLayout={(_, index) => ({length: height, offset: height * index, index})}
          onEndReachedThreshold={3} onEndReached={feed.loadMore} windowSize={3} initialNumToRender={2} maxToRenderPerBatch={2}
          onMomentumScrollEnd={e => {
            const station = feed.items[Math.round(e.nativeEvent.contentOffset.y / height)];
            // Streams are never preloaded; with auto-tune on, only the card that comes to rest starts playing.
            if (station && autoTune && playback.station?.id !== station.id) player.select(station);
          }}
          ListFooterComponent={feed.isFetchingNextPage ? <View style={{height: 80, justifyContent: 'center'}}><ActivityIndicator color={c.primary}/></View> : null}
          renderItem={({item, index}) => {
            const current = playback.station?.id === item.id; const active = current && isActive(playback.state);
            const art = Math.min(220, height * .34);
            return <View style={{height, paddingHorizontal: 24, paddingTop: 18, paddingBottom: 12, alignItems: 'center', gap: 14}}>
              <View style={{alignSelf: 'stretch', height: art + 64, marginTop: 14}}>
                <View style={{position: 'absolute', left: 36, right: 36, top: -16, height: 80, borderRadius: 26, backgroundColor: c.accent + '30'}}/>
                <View style={{position: 'absolute', left: 18, right: 18, top: -8, height: 80, borderRadius: 26, backgroundColor: c.accent + '55'}}/>
                <View style={[cardStyle(c), {flex: 1, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingTop: 22, overflow: 'hidden', ...gradientStyle(c.featured, c.featuredFallback)} as ViewStyle]}>
                  <Artwork station={item} size={art}/>
                  <Label style={{position: 'absolute', top: 12, left: 16, fontSize: 11, letterSpacing: 2, color: '#D7DEF2', fontWeight: '700'}}>RADAR · {String(index + 1).padStart(2, '0')}</Label>
                </View>
              </View>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderColor: c.border}}>
                <Label style={{fontSize: 14}}>{flag(item.countryCode)}</Label><Label style={{fontSize: 12, fontWeight: '700', color: c.primaryText, letterSpacing: 1}}>{(localizedCountry(item.countryCode, item.country) || t('radar.world')).toLocaleUpperCase()}</Label>
              </View>
              <View style={{alignItems: 'center', gap: 4}}>
                <Label numberOfLines={2} style={{fontSize: 26, lineHeight: 32, fontWeight: '800', textAlign: 'center'}}>{item.name}</Label>
                <Muted numberOfLines={1} style={{fontSize: 14}}>{[item.region, ...item.tags.slice(0, 2).map(x => tagLabel(x))].filter(Boolean).join(' · ') || item.language}</Muted>
              </View>
              <View style={{minHeight: 26, justifyContent: 'center'}}>{current && playback.state === 'playing' ? <LiveBadge/> : current ? <Muted style={{color: playback.state === 'error' ? c.live : c.muted}}>{playback.error ?? stateLabel(playback.state)}</Muted> : null}</View>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 28}}>
                <Favorite station={item} size={26}/>
                <PlayButton size={76} active={active} label={t(active ? 'station.pause' : 'radar.tune', {name: item.name})} onPress={() => current ? player.toggle() : player.select(item)}/>
                <IconButton icon="share-social-outline" plain label={t('radar.share', {name: item.name})} onPress={() => {void Share.share({message: `${item.name} — ${item.homepage ?? item.streamUrl}`}).catch(() => {});}}/>
              </View>
              <View style={{flex: 1}}/>
              <View style={{alignItems: 'center', gap: 2}}>
                <Label accessibilityRole="button" onPress={() => {if (!current) player.select(item); router.push('/player');}} style={{fontSize: 13, color: c.primaryText, fontWeight: '600', padding: 8}}>{t('radar.info')}</Label>
                <Ionicons name="chevron-up" size={18} color={c.muted}/><Muted style={{fontSize: 12}}>{t('radar.swipe')}</Muted>
              </View>
            </View>;
          }}/>}
    </View>
  </View>;
}
