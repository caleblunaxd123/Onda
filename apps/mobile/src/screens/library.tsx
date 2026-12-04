import { useState } from 'react';
import { Keyboard, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { uniqueBroadcasts, useLibrary } from '../library';
import { useTheme } from '../theme';
import { Ionicons } from '../icons';
import { Page, Heading, Label, Button, StationRow, Artwork, Card, IconButton, SectionTitle, BrandHeader, cardStyle } from '../ui';
import { useT } from '../i18n';

type Section = 'favorites' | 'history' | 'collections';
const sections = [{id: 'favorites', label: 'library.favorites'}, {id: 'history', label: 'library.history'}, {id: 'collections', label: 'library.collections'}] as const;

export default function Library() {
  const c = useTheme(); const t = useT();
  const library = useLibrary();
  const [section, setSection] = useState<Section>('favorites');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const selected = section === 'collections' ? library.collections.find(item => item.id === selectedId) : undefined;
  const source = selected?.stations ?? (section === 'collections' ? [] : section === 'history' ? uniqueBroadcasts(library.history) : library[section]);
  const needle = query.trim().toLocaleLowerCase();
  const rows = source.filter(s => [s.name, s.country, ...s.tags].join(' ').toLocaleLowerCase().includes(needle));
  const collections = library.collections.filter(item => item.name.toLocaleLowerCase().includes(needle));
  const inputStyle = {minHeight: 50, padding: 14, borderRadius: 14, backgroundColor: c.surface, color: c.text, borderWidth: 1, borderColor: c.border};
  const edit = () => {setName(selected?.name ?? ''); setError(''); setEditing(true); setDeleting(false);};
  const save = () => {
    if (selected) {
      if (!library.renameCollection(selected.id, name)) {setError(t('collection.nameRequired')); return;}
    } else {
      const id = library.createCollection(name);
      if (!id) {setError(t('collection.nameRequired')); return;}
      setSelectedId(id);
    }
    Keyboard.dismiss(); setEditing(false); setQuery('');
  };
  return <View style={{flex: 1, backgroundColor: 'transparent'}}>
    <BrandHeader title={t('library.title')} emoji="💜" subtitle={t('library.subtitle')}><IconButton icon="add" label={t('library.createCollection')} onPress={() => {setSection('collections'); setSelectedId(null); setName(''); setError(''); setEditing(true); setDeleting(false);}}/><IconButton icon="download-outline" label={t('library.backup')} onPress={() => router.push('/backup')}/><IconButton icon="settings-outline" label={t('home.settings')} onPress={() => router.push('/settings')}/></BrandHeader>
    <Page>
    <View accessibilityRole="tablist" style={{flexDirection: 'row', padding: 4, borderRadius: 99, backgroundColor: c.surface, gap: 4, borderWidth: 1, borderColor: c.border, marginTop: -6}}>
      {sections.map(item => <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{selected: section === item.id}} onPress={() => {setSection(item.id); setSelectedId(null); setQuery(''); setEditing(false); setDeleting(false);}} style={{flex: 1, minHeight: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: section === item.id ? c.primary : 'transparent'}}><Label style={{fontSize: 12, fontWeight: '700', color: section === item.id ? c.onPrimary : c.muted}}>{t(item.label)}</Label></Pressable>)}
    </View>
    {selected && <View style={{gap: 12}}>
      <Pressable accessibilityRole="button" onPress={() => {setSelectedId(null); setQuery(''); setEditing(false); setDeleting(false);}} style={{flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44}}><Ionicons name="chevron-back" size={20} color={c.primary}/><Label style={{color: c.primary, fontSize: 14}}>{t('library.allCollections')}</Label></Pressable>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}><View style={{flex: 1}}><Heading>{selected.name}</Heading><Label style={{fontSize: 13, color: c.muted}}>{t('library.yourPick', {stations: t('common.stations', {count: selected.stations.length})})}</Label></View><IconButton icon="pencil-outline" label={t('library.renameCollection')} onPress={edit}/><IconButton icon="trash-outline" label={t('library.deleteCollection')} onPress={() => {setDeleting(true); setEditing(false);}}/></View>
    </View>}
    {editing && <Card><Label style={{fontWeight: '800'}}>{t(selected ? 'library.renameCollection' : 'library.newCollectionTitle')}</Label><TextInput autoFocus accessibilityLabel={t('collection.nameLabel')} placeholder={t('library.namePlaceholder')} placeholderTextColor={c.muted} maxLength={50} value={name} onChangeText={value => {setName(value); setError('');}} onSubmitEditing={save} returnKeyType="done" style={inputStyle}/>{error ? <Label accessibilityLiveRegion="polite" style={{color: c.live, fontSize: 13}}>{error}</Label> : null}<View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}><Button title={t(selected ? 'library.saveName' : 'library.createCollection')} onPress={save}/><Button title={t('settings.cancel')} secondary onPress={() => setEditing(false)}/></View></Card>}
    {deleting && selected && <Card><Label style={{fontWeight: '800'}}>{t('library.confirmDelete', {name: selected.name})}</Label><Label style={{fontSize: 14, color: c.muted}}>{t('library.deleteBody')}</Label><View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}><Button title={t('library.deleteCollection')} onPress={() => {library.deleteCollection(selected.id); setSelectedId(null); setDeleting(false); setQuery('');}}/><Button title={t('settings.cancel')} secondary onPress={() => setDeleting(false)}/></View></Card>}
    {(source.length > 0 || (section === 'collections' && !selected && library.collections.length > 0)) && <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, backgroundColor: c.surface, paddingHorizontal: 14}}><Ionicons name="search" size={18} color={c.muted}/><TextInput accessibilityLabel={t('library.searchPlaceholder')} placeholder={t('library.searchPlaceholder')} placeholderTextColor={c.muted} value={query} onChangeText={setQuery} style={{flex: 1, minHeight: 48, color: c.text}}/>{query ? <IconButton icon="close" label={t('library.clearSearch')} onPress={() => setQuery('')}/> : null}</View>}
    {section === 'collections' && !selected ? <>
      <SectionTitle title={t('library.collectionCount', {count: library.collections.length})} action={t('library.new')} onPress={edit}/>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>{collections.map((item, index) => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={t('library.openCollection', {name: item.name})} onPress={() => {setSelectedId(item.id); setQuery(''); setEditing(false); setDeleting(false);}} style={[cardStyle(c), {width: '47%', flexGrow: 1, padding: 14, gap: 10}]}>
        <View style={{height: 100, borderRadius: 16, backgroundColor: (index % 2 ? c.accent : c.primary)+'18', alignItems: 'center', justifyContent: 'center'}}>{item.stations.length ? <Artwork station={item.stations[0]} size={76}/> : <Ionicons name="albums-outline" size={42} color={index % 2 ? c.accent : c.primary}/>}</View><View><Label numberOfLines={2} style={{fontWeight: '800'}}>{item.name}</Label><Label style={{fontSize: 12, color: c.muted}}>{t('common.stations', {count: item.stations.length})}</Label></View>
      </Pressable>)}</View>
      {collections.length === 0 && <Empty icon="albums-outline" title={t(needle ? 'library.noMatches' : 'library.collectionsEmptyTitle')} body={t(needle ? 'library.tryOtherName' : 'library.collectionsEmptyBody')}>{!needle && <Button title={t('library.firstCollection')} onPress={edit}/>}</Empty>}
    </> : <>
      {rows.length > 0 && <SectionTitle title={t('common.stations', {count: rows.length})}/>}
      <View style={{gap: 4}}>{rows.map(station => <StationRow key={station.id} station={station} onRemove={selected ? () => library.removeFromCollection(selected.id, station.id) : undefined}/>)}</View>
      {rows.length === 0 && <Empty icon={section === 'history' ? 'time-outline' : section === 'favorites' ? 'heart-outline' : 'albums-outline'} title={t(needle ? 'library.noMatches' : selected ? 'library.emptyCollectionTitle' : section === 'favorites' ? 'library.favoritesEmptyTitle' : 'library.historyEmptyTitle')} body={t(needle ? 'library.tryOther' : selected ? 'library.emptyCollectionBody' : section === 'favorites' ? 'library.favoritesEmptyBody' : 'library.historyEmptyBody')}>{!needle && <Button title={t('library.discover')} onPress={() => router.push('/search')}/>}</Empty>}
    </>}
    <View style={{flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', paddingTop: 12}}><Ionicons name="phone-portrait-outline" size={14} color={c.muted}/><Label style={{color: c.muted, fontSize: 11}}>{t('library.guest')}</Label></View>
    </Page>
  </View>;
}

function Empty({icon, title, body, children}: {icon: React.ComponentProps<typeof Ionicons>['name']; title: string; body: string; children?: React.ReactNode}) {
  const c = useTheme();
  return <View style={{alignItems: 'center', paddingVertical: 28, gap: 16}}><View style={{backgroundColor: c.primary+'15', padding: 24, borderRadius: 99}}><Ionicons name={icon} size={36} color={c.primary}/></View><Label style={{fontSize: 20, fontWeight: '800', textAlign: 'center'}}>{title}</Label><Label style={{fontSize: 14, color: c.muted, textAlign: 'center', maxWidth: 290}}>{body}</Label>{children}</View>;
}
