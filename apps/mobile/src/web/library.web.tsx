import {useState} from 'react';
import {TextInput} from 'react-native';
import {Link, router} from 'expo-router';
import {Ionicons} from '../icons';
import {uniqueBroadcasts, useLibrary} from '../library';
import {Button, Label, Sheet} from '../ui';
import {useTheme} from '../theme';
import {FeedGrid} from './stations.web';
import {useT} from '../i18n';

export default function DesktopLibrary() {
  const library = useLibrary(); const c = useTheme(); const t = useT();
  const [tab, setTab] = useState<'favorites' | 'history' | 'collections'>('favorites');
  const [selectedId, setSelectedId] = useState<string | null>(null); const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false); const [name, setName] = useState(''); const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const selected = tab === 'collections' ? library.collections.find(item => item.id === selectedId) : undefined;
  const source = selected?.stations ?? (tab === 'collections' ? [] : tab === 'favorites' ? library.favorites : uniqueBroadcasts(library.history));
  const needle = query.trim().toLocaleLowerCase();
  const stations = source.filter(station => [station.name, station.country, ...station.tags].join(' ').toLocaleLowerCase().includes(needle));
  const collections = library.collections.filter(item => item.name.toLocaleLowerCase().includes(needle));
  const create = () => {setSelectedId(null); setTab('collections'); setName(''); setError(''); setEditing(true);};
  const save = () => {
    if (selected) {if (!library.renameCollection(selected.id,name)) {setError(t('collection.nameRequired')); return;}}
    else {const id = library.createCollection(name); if (!id) {setError(t('collection.nameRequired')); return;} setSelectedId(id);}
    setEditing(false); setQuery('');
  };
  return <div className="onda-page"><div className="onda-page-inner"><span className="onda-eyebrow">{t('webLibrary.eyebrow')}</span><div className="onda-page-toolbar"><div><h1 className="onda-page-title">{selected?.name ?? t('webLibrary.title')}</h1><p className="onda-page-description" style={{marginBottom:0}}>{t('webLibrary.description')}</p></div><div style={{display:'flex', gap:8, flexWrap:'wrap'}}><button className="onda-button secondary" onClick={() => router.push('/backup')}><Ionicons name="download-outline" size={19}/>{t('webLibrary.backup')}</button><button className="onda-button secondary" onClick={create}><Ionicons name="add-outline" size={19}/>{t('library.createCollection')}</button></div></div>
    <div className="onda-filter-tabs" aria-label={t('webLibrary.sections')}>{([{id:'favorites',name:'library.favorites'}, {id:'history',name:'library.history'}, {id:'collections',name:'library.collections'}] as const).map(item => <button key={item.id} aria-pressed={tab === item.id} onClick={() => {setTab(item.id); setSelectedId(null); setQuery('');}}>{t(item.name)} <span>· {library[item.id].length}</span></button>)}</div>
    <div className="onda-filterbar"><input aria-label={t('library.searchPlaceholder')} placeholder={t('webLibrary.findSaved')} value={query} onChange={event => setQuery(event.target.value)}/>{selected && <><button onClick={() => setSelectedId(null)}>{t('library.allCollections')}</button><button onClick={() => {setName(selected.name); setError(''); setEditing(true);}}>{t('webLibrary.rename')}</button><button onClick={() => setDeleting(true)}>{t('library.deleteCollection')}</button></>}</div>
    {tab === 'collections' && !selected ? collections.length ? <div className="onda-card-grid">{collections.map(item => <button className="onda-collection-card" key={item.id} aria-label={t('library.openCollection', {name: item.name})} onClick={() => {setSelectedId(item.id); setQuery('');}}><Ionicons name="albums-outline" size={30}/><strong>{item.name}</strong><small>{t('common.stations', {count: item.stations.length})}</small></button>)}</div> : <div className="onda-empty"><Ionicons name="albums-outline" size={35}/><h2>{t(needle ? 'common.noMatchesTitle' : 'library.collectionsEmptyTitle')}</h2><p>{t('library.collectionsEmptyBody')}</p>{!needle && <button className="onda-button" onClick={create}>{t('library.firstCollection')}</button>}</div>
      : stations.length ? <FeedGrid items={stations} pending={false} retry={() => {}} onRemove={selected ? id => library.removeFromCollection(selected.id, id) : undefined}/> : <div className="onda-empty"><Ionicons name={tab === 'history' ? 'time-outline' : 'heart-outline'} size={35}/><h2>{t(needle ? 'library.noMatches' : selected ? 'library.emptyCollectionTitle' : tab === 'favorites' ? 'library.favoritesEmptyTitle' : 'library.historyEmptyTitle')}</h2><p>{t(selected ? 'webLibrary.emptyCollectionBody' : tab === 'history' ? 'webLibrary.historyEmptyBody' : 'webLibrary.favoritesEmptyBody')}</p><Link href="/search" asChild><a className="onda-button secondary">{t('library.discover')}</a></Link></div>}
    <p className="onda-local-note"><Ionicons name="shield-checkmark-outline" size={15}/>{t('webLibrary.localNote')}</p>
    {editing && <Sheet title={t(selected ? 'library.renameCollection' : 'collection.new')} onClose={() => setEditing(false)}><TextInput accessibilityLabel={t('collection.nameLabel')} placeholder={t('collection.namePlaceholder')} autoFocus value={name} onChangeText={setName} maxLength={50} onSubmitEditing={save} style={{padding:14, backgroundColor:c.surfaceAlt, color:c.text, borderRadius:12, minHeight:48}}/>{error && <Label accessibilityRole="alert">{error}</Label>}<Button title={t(selected ? 'library.saveName' : 'library.createCollection')} onPress={save}/><Button title={t('settings.cancel')} secondary onPress={() => setEditing(false)}/></Sheet>}
    {deleting && selected && <Sheet title={t('webLibrary.deleteTitle', {name: selected.name})} onClose={() => setDeleting(false)}><Label>{t('webLibrary.deleteBody')}</Label><Button title={t('library.deleteCollection')} onPress={() => {library.deleteCollection(selected.id); setSelectedId(null); setDeleting(false);}}/><Button title={t('settings.cancel')} secondary onPress={() => setDeleting(false)}/></Sheet>}
  </div></div>;
}
