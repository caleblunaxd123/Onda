import {useEffect, useRef, useState, type CSSProperties, type PropsWithChildren} from 'react';
import {Image} from 'react-native';
import {Link, router, usePathname} from 'expo-router';
import {Ionicons} from '../icons';
import {useLibrary} from '../library';
import {isActive, player, usePlayer} from '../player';
import {themeOptions, useTheme} from '../theme';
import {languages, useI18n, useT} from '../i18n';
import {countryName} from '../i18n/names';
import {ThemeSwatch} from '../theme-swatch';
import {Artwork, Favorite, stateLabel, tagLabel} from '../ui';
import {useDesktop} from './layout';
import {LegalLinks} from './legal-links';
import './desktop.css';

const navigation = [
  {href: '/', label: 'nav.home', icon: 'home-outline'},
  {href: '/world', label: 'nav.world', icon: 'earth-outline'},
  {href: '/radar', label: 'nav.radar', icon: 'radio-outline'},
  {href: '/library', label: 'nav.library', icon: 'albums-outline'},
] as const;
const logo = require('../../assets/brand/onda-logo-header.png');

export default function WebShell({children}: PropsWithChildren) {
  const desktop = useDesktop(); const c = useTheme(); const t = useT(); const pathname = usePathname();
  const [query, setQuery] = useState(''); const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!desktop) return;
    const focus = (event: KeyboardEvent) => {if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {event.preventDefault(); search.current?.focus();}};
    window.addEventListener('keydown', focus); return () => window.removeEventListener('keydown', focus);
  }, [desktop]);
  if (!desktop) return <>{children}</>;
  const colors = {'--bg': c.bg, '--surface': c.surface, '--raised': c.surfaceAlt, '--text': c.text, '--muted': c.muted,
    '--line': c.border, '--cyan': c.primaryText, '--accent': c.accent, '--accent-soft': c.accentSoft} as CSSProperties;
  const title = t(pathname === '/world' ? 'shell.world' : pathname === '/library' ? 'library.title' : pathname === '/radar' ? 'shell.radar' : pathname === '/settings' ? 'settings.title' : pathname === '/search' ? 'search.label' : pathname === '/player' ? 'shell.player' : 'shell.home');
  return <div className={`onda-shell theme-${c.id} ${c.immersive ? 'is-immersive' : ''} ${c.isDark ? 'is-dark' : 'is-light'}`} style={colors}>
    <a className="onda-skip" href="#onda-content">{t('shell.skip')}</a>
    <aside className="onda-sidebar" aria-label={t('shell.mainNav')}>
      <Link href="/" asChild><a className="onda-brand" aria-label={t('shell.brandA11y')}><Image source={logo} style={{width: 152, height: 48}} resizeMode="contain"/></a></Link>
      <span className="onda-sidebar-caption">{t('shell.tagline')}</span>
      <nav>{navigation.map(item => <Link key={item.href} href={item.href} asChild><a className={`onda-nav ${pathname === item.href ? 'is-active' : ''}`} aria-current={pathname === item.href ? 'page' : undefined}><Ionicons name={item.icon} size={21}/>{t(item.label)}{pathname === item.href && <span className="onda-nav-dot"/>}</a></Link>)}</nav>
      <div className="onda-sidebar-note"><span className="onda-orbit-small"><Ionicons name="planet-outline" size={28}/></span><strong>{t('shell.noteLine1')}<br/>{t('shell.noteLine2')}</strong><p>{t('shell.noteBody')}</p><Link href="/world" asChild><a>{t('webHome.exploreMap')} <Ionicons name="arrow-forward" size={16}/></a></Link></div>
      <div className="onda-sidebar-bottom"><Link href="/settings" asChild><a className={`onda-nav ${pathname === '/settings' ? 'is-active' : ''}`}><Ionicons name="settings-outline" size={21}/>{t('settings.title')}</a></Link><LegalLinks compact/><small>{t('shell.footer')}</small></div>
    </aside>
    <div className="onda-workspace">
      <header className="onda-topbar"><span className="onda-breadcrumb">{title}</span>
        <form className="onda-global-search" role="search" onSubmit={event => {event.preventDefault(); router.push({pathname: '/search', params: {q: query.trim()}});}}>
          <Ionicons name="search-outline" size={19}/><input ref={search} aria-label={t('shell.searchA11y')} placeholder={t('shell.searchPlaceholder')} value={query} onChange={event => setQuery(event.target.value)}/><kbd>Ctrl K</kbd>
        </form>
        <LanguageMenu/><ThemeMenu/>
      </header>
      <main id="onda-content" className="onda-router" tabIndex={-1}>{children}</main>
    </div>
    <DesktopPlayer/>
  </div>;
}

/** Theme picker in the top bar: every theme with a preview; Inmersivo ONDA first. */
function ThemeMenu() {
  const t = useT(); const theme = useLibrary(s => s.theme); const setTheme = useLibrary(s => s.setTheme);
  const [open, setOpen] = useState(false); const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {if (!box.current?.contains(event.target as Node)) setOpen(false);};
    const escape = (event: KeyboardEvent) => {if (event.key === 'Escape') setOpen(false);};
    document.addEventListener('mousedown', outside); document.addEventListener('keydown', escape);
    return () => {document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape);};
  }, [open]);
  const current = themeOptions.find(o => o.id === theme) ?? themeOptions[0];
  return <div className="onda-theme-menu" ref={box}>
    <button className="onda-icon-button" aria-haspopup="true" aria-expanded={open} aria-label={t('shell.themeA11y', {theme: t(current.label)})} title={t('shell.changeTheme')} onClick={() => setOpen(!open)}><Ionicons name="color-palette-outline" size={21}/></button>
    {open && <div className="onda-theme-popover" role="radiogroup" aria-label={t('settings.theme')}>
      <strong>{t('settings.theme')}</strong>
      {themeOptions.map(o => <button key={o.id} role="radio" aria-checked={theme === o.id} className={theme === o.id ? 'is-selected' : ''} onClick={() => {setTheme(o.id); setOpen(false);}}>
        <ThemeSwatch id={o.id} size={30}/><span><b>{t(o.label)}</b><small>{t(o.detail)}</small></span>{theme === o.id && <Ionicons name="checkmark" size={18}/>}
      </button>)}
    </div>}
  </div>;
}

/** Language switcher in the top bar; languages are named in their own language. */
function LanguageMenu() {
  const t = useT(); const lang = useI18n(s => s.lang); const setLang = useI18n(s => s.setLang);
  return <label className="onda-language-menu" title={t('settings.language')}>
    <Ionicons name="language-outline" size={19}/>
    <select aria-label={t('settings.language')} value={lang} onChange={event => setLang(event.target.value)}>
      {languages.map(l => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
    </select>
  </label>;
}

function DesktopPlayer() {
  const t = useT(); const s = usePlayer(); const active = isActive(s.state); const station = s.station;
  const lastVolume = useRef(1);
  return <footer className="onda-desktop-player" aria-label={t('shell.playerA11y')}>
    {station ? <>
      <button className="onda-playing-station" onClick={() => router.push('/player')} aria-label={t('mini.open', {name: station.name})}><Artwork key={station.id} station={station} size={52}/><span><strong>{station.name}</strong><small>{countryName(station.countryCode, station.country)} {station.tags[0] ? '· ' + tagLabel(station.tags[0]) : ''}</small></span></button>
      <div className="onda-transport"><button className="onda-main-play" aria-label={t(active ? 'shell.pauseRadio' : 'shell.playRadio')} onClick={player.toggle}><Ionicons name={active ? 'pause' : 'play'} size={24}/></button><div><span className={`onda-status ${s.state === 'playing' ? 'is-playing' : ''}`}><i/>{stateLabel(s.state)}</span><small role={s.state === 'error' ? 'alert' : undefined}>{s.error ?? s.nowPlaying ?? t(s.metadataState === 'unsupported' ? 'shell.noTitle' : 'shell.liveAudio')}</small></div></div>
      <div className="onda-player-options"><Favorite station={station}/><button className="onda-icon-button" aria-label={t(s.volume ? 'shell.mute' : 'shell.unmute')} onClick={() => {if (s.volume) {lastVolume.current = s.volume; player.setVolume(0);} else player.setVolume(lastVolume.current);}}><Ionicons name={s.volume ? 'volume-high-outline' : 'volume-mute-outline'} size={20}/></button><input aria-label={t('shell.volume')} type="range" min="0" max="1" step="0.01" value={s.volume} onChange={event => player.setVolume(Number(event.target.value))}/><select aria-label={t('shell.sleepTimer')} value={s.sleepAt ? 'active' : '0'} onChange={event => player.setSleep(Number(event.target.value))}><option value="0">{t('player.timer')}</option>{s.sleepAt && <option value="active">{t('shell.timerActive')}</option>}{[15,30,60,90].map(value => <option key={value} value={value}>{t('player.minutes', {count: value})}</option>)}</select>{s.sleepAt && <button className="onda-icon-button" aria-label={t('shell.cancelTimer')} onClick={() => player.setSleep(0)}><Ionicons name="timer-outline" size={19}/></button>}</div>
    </> : <><span className="onda-idle-icon"><Ionicons name="headset-outline" size={26}/></span><div className="onda-idle-copy"><strong>{t('shell.idleTitle')}</strong><small>{t('shell.idleBody')}</small></div><Link href="/search" asChild><a className="onda-button secondary">{t('shell.findRadio')} <Ionicons name="arrow-forward" size={17}/></a></Link></>}
  </footer>;
}
