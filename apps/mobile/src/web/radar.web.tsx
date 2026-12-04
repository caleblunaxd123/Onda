import {useState} from 'react';
import {useStationFeed} from '../catalog';
import {useT} from '../i18n';
import {useLocalizedCountries} from '../i18n/catalog';
import {countryName} from '../i18n/names';
import {daySeed} from '../discovery';
import {Ionicons} from '../icons';
import {recentIdsSnapshot, useLibrary} from '../library';
import {isActive, player, usePlayer} from '../player';
import {Artwork, Favorite, stateLabel, tagLabel} from '../ui';

export default function DesktopRadar() {
  const [seed, setSeed] = useState(daySeed); const [index, setIndex] = useState(0); const [country, setCountry] = useState('');
  const [recent] = useState(recentIdsSnapshot); const preferred = useLibrary(s => s.country); const tags = useLibrary(s => s.likedTags);
  const t = useT(); const countries = useLocalizedCountries(); const playback = usePlayer();
  const feed = useStationFeed({order:'discover', seed, country:country || undefined, boostTags:tags, exclude:recent}, {limit:12});
  const station = feed.items[index] ?? feed.items[0]; const current = station?.id === playback.station?.id; const active = current && isActive(playback.state);
  const shuffle = () => {setIndex(0); setSeed(Math.floor(Math.random()*1e9));};
  return <div className="onda-page"><div className="onda-page-inner"><span className="onda-eyebrow">{t('webRadar.eyebrow')}</span><h1 className="onda-page-title">{t('webRadar.title')}</h1><p className="onda-page-description">{t('webRadar.description')}</p>
    <div className="onda-filter-tabs"><button aria-pressed={!country} onClick={() => {setCountry(''); setIndex(0);}}>{t('world.everywhere')}</button><button aria-pressed={country === preferred} onClick={() => {setCountry(preferred); setIndex(0);}}>{countryName(preferred, countries.data?.find(item => item.code === preferred)?.name)}</button><button onClick={shuffle}><Ionicons name="shuffle-outline" size={15}/> {t('webRadar.shuffle')}</button></div>
    {feed.isPending ? <div className="onda-empty" role="status">{t('webRadar.searching')}</div> : feed.isError ? <div className="onda-empty" role="alert"><h2>{t('radar.noSignal')}</h2><p>{feed.error.message}</p><button className="onda-button secondary" onClick={() => feed.refetch()}>{t('common.retry')}</button></div> : !station ? <div className="onda-empty"><h2>{t('webRadar.noMore')}</h2><button className="onda-button secondary" onClick={shuffle}>{t('webRadar.discoverAgain')}</button></div> : <div className="onda-radar-layout">
      <section className="onda-radar-stage" aria-label={t('webRadar.stationA11y')}><span className="onda-eyebrow">RADAR · {String(index+1).padStart(2,'0')}</span><Artwork key={station.id} station={station} size={155}/><h2>{station.name}</h2><p>{countryName(station.countryCode, station.country) || t('radar.world')} · {station.tags.slice(0,2).map(x => tagLabel(x)).join(' · ') || station.language}</p><span className={`onda-status ${current && playback.state === 'playing' ? 'is-playing' : ''}`}><i/>{current ? stateLabel(playback.state) : t('webRadar.newStation')}</span><div className="onda-radar-controls"><Favorite station={station} size={24}/><button className="onda-main-play" aria-label={t(active ? 'station.pause' : 'station.listenTo', {name: station.name})} onClick={() => current ? player.toggle() : player.select(station)}><Ionicons name={active ? 'pause' : 'play'} size={29}/></button><button className="onda-icon-button" aria-label={t('webRadar.another')} onClick={() => index+1 < feed.items.length ? setIndex(index+1) : shuffle()}><Ionicons name="arrow-forward-outline" size={24}/></button></div></section>
      <section><div className="onda-section-heading"><h2>{t('webRadar.onRadar')}</h2><span className="onda-text-link">{t('webRadar.nextStop')}</span></div><div className="onda-radar-list">{feed.items.map((item,position) => <button key={item.id} className="onda-radar-item" aria-pressed={position === index} onClick={() => setIndex(position)}><Artwork station={item} size={42}/><span><strong>{item.name}</strong><small>{countryName(item.countryCode, item.country)} · {item.tags[0] ? tagLabel(item.tags[0]) : item.codec}</small></span></button>)}</div>{feed.hasNextPage && !feed.capped && <div className="onda-pagination"><button className="onda-button secondary" disabled={feed.isFetchingNextPage} onClick={feed.loadMore}>{t(feed.isFetchingNextPage ? 'webRadar.loading' : 'webRadar.more')}</button></div>}</section>
    </div>}
  </div></div>;
}
