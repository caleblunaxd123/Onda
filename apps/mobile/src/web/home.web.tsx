import {useMemo, useState, type CSSProperties} from 'react';
import {Link} from 'expo-router';
import {useCatalogStatus, useStationFeed} from '../catalog';
import {useT} from '../i18n';
import {useLocalizedCountries} from '../i18n/catalog';
import {countryName as localizedCountry} from '../i18n/names';
import {daySeed, listeningProfile} from '../discovery';
import {Ionicons} from '../icons';
import {recentIdsSnapshot, uniqueBroadcasts, useLibrary} from '../library';
import {isActive, player, usePlayer} from '../player';
import {greeting, moods} from '../theme';
import {Artwork, formatCount, tagLabel} from '../ui';
import {FeedGrid, Section} from './stations.web';

export default function DesktopHome() {
  const t = useT(); const library = useLibrary(); const playback = usePlayer(); const countries = useLocalizedCountries(); const status = useCatalogStatus();
  const [recent] = useState(recentIdsSnapshot);
  const profile = useMemo(() => listeningProfile(library.favorites, library.history, library.collections), [library.favorites, library.history, library.collections]);
  const discover = useStationFeed({order: 'discover', seed: daySeed(), boostTags: library.likedTags, exclude: recent.slice(0,10)}, {limit: 8});
  const popular = useStationFeed({order: 'popular'}, {limit: 8});
  const countryName = localizedCountry(library.country, countries.data?.find(country => country.code === library.country)?.name);
  const local = useStationFeed({country: library.country, order: 'popular'}, {limit: 8});
  const personal = useStationFeed({order: 'discover', seed: daySeed(), tag: profile.tags[0], exclude: recent}, {limit: 8, enabled: !!profile.tags[0]});
  const featured = local.items[0]; const current = featured?.id === playback.station?.id; const active = current && isActive(playback.state);
  const recentItems = uniqueBroadcasts(library.history).slice(0, 6);
  const countryPicks = ['PE','US','ES','GB','FR','JP'].map(code => countries.data?.find(country => country.code === code)).filter(country => !!country);
  return <div className="onda-page"><div className="onda-page-inner">
    <section className="onda-hero"><div><span className="onda-eyebrow">{greeting().text} · ONDA EXPERIENCE</span><h1>{t('webHome.heroLine1')}<br/>{t('webHome.heroLine2')} <em>{t('webHome.heroAccent')}</em></h1><p>{t('webHome.heroBody', {country: countryName})}</p><div className="onda-hero-buttons"><Link href="/search" asChild><a className="onda-button"><Ionicons name="search-outline" size={17}/>{t('webHome.exploreWorld')}</a></Link><Link href="/world" asChild><a className="onda-button secondary"><Ionicons name="earth-outline" size={17}/>{t('webHome.exploreMap')}</a></Link></div><div className="onda-hero-metrics"><span><strong>{status.data ? formatCount(status.data.playable) : '—'}</strong>{t('webHome.httpsStations')}</span><span><strong>{countries.data ? formatCount(countries.data.length) : '—'}</strong>{t('webHome.countries')}</span></div></div>
      <div className="onda-featured"><span className="onda-eyebrow">{t('webHome.frequencyOf', {country: countryName})}</span>{featured ? <><div className="onda-featured-content"><Artwork key={featured.id} station={featured} size={80}/><div><h2>{featured.name}</h2><p>{localizedCountry(featured.countryCode, featured.country) || t('radar.world')}{featured.region ? ' · ' + featured.region : ''}</p><p>{featured.tags.slice(0,2).map(x => tagLabel(x)).join(' · ') || featured.language}</p></div></div><div className="onda-featured-bottom"><small>{current && playback.state === 'playing' ? t('webHome.liveNow') : t('webHome.oneClick')}</small><button className="onda-play-round" aria-label={t(active ? 'webHome.pauseFeatured' : 'webHome.playFeatured', {name: featured.name})} onClick={() => current ? player.toggle() : player.select(featured)}><Ionicons name={active ? 'pause' : 'play'} size={23}/></button></div></> : <><h2>{t(local.isError ? 'webHome.nextAwaits' : !local.isPending ? 'webHome.exploreNew' : 'webHome.searchingNew')}</h2>{local.isError && <button className="onda-button secondary" onClick={() => local.refetch()}>{t('common.retry')}</button>}</>}</div>
    </section>
    <Section title={t('home.favorites')} note={t('webHome.favoritesNote')} href="/library">{library.favorites.length ? <FeedGrid items={library.favorites.slice(0,8)} pending={false} retry={() => {}}/> : <div className="onda-favorites-hint"><Ionicons name="heart-outline" size={23}/><span>{t('webHome.favoritesHint')}</span></div>}</Section>
    <Section title={t('home.radiosOf', {country: countryName})} note={t('webHome.countryNote')}><div className="onda-filterbar"><Link href="/settings" asChild><a className="onda-text-link">{countryName} · {t('home.changeCountry')}</a></Link><Link href={{pathname: '/search', params: {country: library.country}}} asChild><a className="onda-text-link">{t('webHome.allOf', {country: countryName})} <Ionicons name="arrow-forward" size={16}/></a></Link></div><FeedGrid items={local.items} pending={local.isPending} error={local.error?.message} retry={local.refetch}/></Section>
    {recentItems.length > 0 && <Section title={t('webHome.backToFrequency')} note={t('webHome.recentNote')} href="/library"><FeedGrid items={recentItems} pending={false} retry={() => {}}/></Section>}
    <Section title={t('webHome.moodQuestion')}><div className="onda-moods">{moods.map(mood => <Link key={mood.tag} href={{pathname: '/search', params: {tag: mood.tag}}} asChild><a className="onda-mood" style={{'--mood': mood.color} as CSSProperties}><Ionicons name={mood.icon} size={21} color={mood.color}/>{t(mood.name)}</a></Link>)}</div></Section>
    <Section title={t('home.popularWorld')} note={t('webHome.popularNote')} href="/search"><FeedGrid items={popular.items.slice(0,8)} pending={popular.isPending} error={popular.error?.message} retry={popular.refetch}/></Section>
    <Section title={t('webHome.passport')} note={t('webHome.passportNote')} href="/world"><div className="onda-country-grid">{countryPicks.map(country => <Link key={country.code} href={{pathname: '/search', params: {country: country.code}}} asChild><a className="onda-country"><span className="onda-country-code">{country.code}</span><span><strong>{country.name}</strong><small>{t('common.stations', {count: country.count})}</small></span></a></Link>)}</div></Section>
    <Section title={profile.tags[0] ? t('webHome.moreForDay', {genre: tagLabel(profile.tags[0]).toLocaleLowerCase()}) : t('webHome.offTune')} note={t('webHome.discoveriesNote')} href="/search"><FeedGrid items={(profile.tags[0] ? personal.items : discover.items).slice(0,8)} pending={profile.tags[0] ? personal.isPending : discover.isPending} error={(profile.tags[0] ? personal.error : discover.error)?.message} retry={profile.tags[0] ? personal.refetch : discover.refetch}/></Section>
    <section className="onda-world-banner"><span><Ionicons name="earth-outline" size={40}/></span><div><strong>{t('webHome.bannerTitle')}</strong><p>{t('webHome.bannerBody')}</p></div><Link href="/world" asChild><a className="onda-button secondary">{t('webHome.openMap')} <Ionicons name="arrow-forward" size={17}/></a></Link></section>
  </div></div>;
}
