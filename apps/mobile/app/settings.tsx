import {BackupCard} from '../src/backup-card';
import {QuickAccessCard} from '../src/quick-access-card';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, View } from 'react-native';
import Constants from 'expo-constants';
import { useCatalogStatus, useCountries, useTags } from '../src/catalog';
import { useLibrary } from '../src/library';
import { themeOptions, useTheme } from '../src/theme';
import { languages, useI18n, useT } from '../src/i18n';
import { countryName as localizedCountry } from '../src/i18n/names';
import { ThemeSwatch } from '../src/theme-swatch';
import { deviceCountry } from '../src/region';
import { Ionicons } from '../src/icons';
import { CONTACT_EMAIL, PRIVACY_URL, TERMS_URL } from '../src/legal';
import { Button, Card, Chip, Label, Muted, OptionPicker, Page, ScreenHeader, Sheet, cardStyle, flag, formatCount, tagLabel } from '../src/ui';


export default function Settings() {
  const c = useTheme(); const t = useT(); const library = useLibrary(); const lang = useI18n(s => s.lang); const setLang = useI18n(s => s.setLang);
  const countries = useCountries(); const tags = useTags(); const status = useCatalogStatus();
  const [sheet, setSheet] = useState<'country' | 'theme' | 'genres' | 'language' | null>(null);
  const countryName = localizedCountry(library.country, countries.data?.find(x => x.code === library.country)?.name);
  const detected = deviceCountry();
  const detectedName = detected ? localizedCountry(detected.code, countries.data?.find(x => x.code === detected.code)?.name) : null;
  const tagLabels = library.likedTags.map(tag => tagLabel(tag, tags.data?.find(x => x.value === tag)?.label));
  const clear = () => {
    const run = () => library.clear();
    if (Platform.OS === 'web') {if (globalThis.confirm?.(t('settings.confirmClearWeb'))) run(); return;}
    Alert.alert(t('settings.clearTitle'), t('settings.clearBody'), [{text: t('settings.cancel'), style: 'cancel'}, {text: t('settings.delete'), style: 'destructive', onPress: run}]);
  };
  const synced = status.data?.lastCompletedSync ? new Date(status.data.lastCompletedSync).toLocaleString(lang, {dateStyle: 'medium', timeStyle: 'short'}) : null;
  return <View style={{flex: 1, backgroundColor: 'transparent'}}>
    <ScreenHeader title={t('settings.title')} back/>
    <Page>
      <Card style={{flexDirection: 'row', alignItems: 'center', gap: 14}}>
        <View style={{width: 54, height: 54, borderRadius: 27, backgroundColor: c.primary + '1C', alignItems: 'center', justifyContent: 'center'}}><Ionicons name="person" size={26} color={c.primaryText}/></View>
        <View style={{flex: 1}}><Label style={{fontWeight: '800', fontSize: 17}}>{t('settings.profileTitle')}</Label><Muted>{t('settings.profileBody')}</Muted></View>
      </Card>
      <View style={[cardStyle(c), {paddingHorizontal: 16, paddingVertical: 4}]}>
        <Row icon="flag-outline" label={t('settings.country')} value={`${flag(library.country)} ${countryName}${library.countryMode === 'auto' ? ' · ' + t('settings.auto') : ''}`} onPress={() => setSheet('country')}/>
        <Row icon="musical-notes-outline" label={t('settings.genres')} value={tagLabels.length ? tagLabels.slice(0, 2).join(', ') + (tagLabels.length > 2 ? '…' : '') : t('settings.noneChosen')} onPress={() => setSheet('genres')}/>
        <Row icon="contrast-outline" label={t('settings.theme')} value={t(themeOptions.find(o => o.id === library.theme)?.label ?? 'themes.immersive')} onPress={() => setSheet('theme')}/>
        <Row icon="language-outline" label={t('settings.language')} value={languages.find(l => l.code === lang)?.name ?? lang} onPress={() => setSheet('language')} last/>
      </View>
      <BackupCard/><QuickAccessCard/>
      <View style={[cardStyle(c), {padding: 16, gap: 8}]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><Ionicons name="server-outline" size={20} color={c.primaryText}/><Label style={{fontWeight: '800', flex: 1}}>{t('settings.catalog')}</Label></View>
        {status.isPending ? <Muted>{t('settings.checking')}</Muted> : status.isError ? <Muted>{t('settings.catalogError')}</Muted> : <>
          <Muted>{t('settings.catalogCounts', {playable: status.data.playable, stations: status.data.stations})}</Muted>
          <Muted>{synced ? t('settings.lastSync', {date: synced}) : status.data.runningStatus ? t('settings.firstSync', {count: status.data.runningOffset ?? 0}) : t('settings.noSync')}</Muted>
          <Muted style={{fontSize: 12}}>{status.data.attribution}</Muted>
        </>}
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://www.radio-browser.info')}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>{t('settings.aboutRadioBrowser')}</Label></Pressable>
      </View>
      <View style={[cardStyle(c), {padding: 16, gap: 8}]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><Ionicons name="shield-checkmark-outline" size={20} color={c.primaryText}/><Label style={{fontWeight: '800'}}>{t('settings.privacy')}</Label></View>
        <Muted style={{fontSize: 14, lineHeight: 20}}>{t('settings.privacyBody')}</Muted>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(PRIVACY_URL)}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>{t('settings.readPrivacy')}</Label></Pressable>
        <Button title={t('settings.clearLibrary')} icon="trash-outline" secondary onPress={clear}/>
      </View>
      <View style={[cardStyle(c), {padding: 16, gap: 8}]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><Ionicons name="document-text-outline" size={20} color={c.primaryText}/><Label accessibilityRole="header" style={{fontWeight: '800'}}>{t('settings.legal')}</Label></View>
        <Muted style={{fontSize: 14, lineHeight: 20}}>{t('legal.notAffiliated')}</Muted>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('mailto:' + CONTACT_EMAIL)}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>{CONTACT_EMAIL}</Label></Pressable>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(PRIVACY_URL)}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>{t('settings.privacyPolicy')}</Label></Pressable>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(TERMS_URL)}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>{t('settings.terms')}</Label></Pressable>
      </View>
      <Muted style={{textAlign: 'center', fontSize: 12}}>{t('settings.version', {version: Constants.expoConfig?.version ?? 'dev'})}</Muted>
    </Page>
    {sheet === 'country' && <OptionPicker title={t('settings.countrySheet')} selected={library.countryMode === 'auto' ? 'auto' : library.country} onClose={() => setSheet(null)}
      onSelect={value => value === 'auto' && detected ? library.followDeviceCountry(detected.code) : library.setCountry(value)}
      loading={countries.isPending} error={countries.error?.message} retry={() => countries.refetch()}
      options={[...(detected ? [{value: 'auto', label: t('settings.autoCountry', {country: detectedName ?? ''}), leading: '📍', detail: t(detected.source === 'timezone' ? 'settings.timezone' : 'settings.deviceLanguage')}] : []),
        ...(countries.data ?? []).map(x => ({value: x.code, label: localizedCountry(x.code, x.name), leading: flag(x.code), detail: formatCount(x.count)}))]}/>}
    {sheet === 'theme' && <Sheet title={t('settings.theme')} onClose={() => setSheet(null)}>
      {themeOptions.map(o => <Pressable key={o.id} accessibilityRole="radio" accessibilityLabel={`${t(o.label)}. ${t(o.detail)}`} accessibilityState={{checked: library.theme === o.id}} onPress={() => {library.setTheme(o.id); setSheet(null);}} style={({pressed}) => ({minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? .6 : 1})}>
        <ThemeSwatch id={o.id}/><View style={{flex: 1, minWidth: 0}}><Label style={{fontWeight: '700'}}>{t(o.label)}</Label><Muted numberOfLines={2} style={{fontSize: 13, lineHeight: 18}}>{t(o.detail)}</Muted></View>
        <Ionicons name={library.theme === o.id ? 'radio-button-on' : 'radio-button-off'} size={22} color={library.theme === o.id ? c.primary : c.muted}/>
      </Pressable>)}
    </Sheet>}
    {sheet === 'language' && <Sheet title={t('settings.language')} onClose={() => setSheet(null)}>
      {languages.map(l => <Pressable key={l.code} accessibilityRole="radio" accessibilityLanguage={l.code} accessibilityState={{checked: lang === l.code}} onPress={() => {setLang(l.code); setSheet(null);}} style={({pressed}) => ({minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? .6 : 1})}>
        <Label lang={l.code} style={{flex: 1, fontWeight: lang === l.code ? '700' : '500'}}>{l.name}</Label>
        <Ionicons name={lang === l.code ? 'radio-button-on' : 'radio-button-off'} size={22} color={lang === l.code ? c.primary : c.muted}/>
      </Pressable>)}
    </Sheet>}
    {sheet === 'genres' && <Sheet title={t('settings.genres')} onClose={() => setSheet(null)}>
      <Muted style={{paddingBottom: 8}}>{t('settings.genresHint')}</Muted>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{(tags.data ?? []).slice(0, 40).map(g => {
        const on = library.likedTags.includes(g.value);
        return <Chip key={g.value} label={tagLabel(g.value, g.label)} selected={on} onPress={() => library.setLikedTags(on ? library.likedTags.filter(x => x !== g.value) : library.likedTags.length < 5 ? [...library.likedTags, g.value] : library.likedTags)}/>;
      })}</View>
    </Sheet>}
  </View>;
}

function Row({icon, label, value, onPress, last}: {icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string; onPress: () => void; last?: boolean}) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} onPress={onPress} style={({pressed}) => ({minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: last ? 0 : 1, borderColor: c.border, opacity: pressed ? .6 : 1})}>
    <Ionicons name={icon} size={20} color={c.primaryText}/><Label style={{flex: 1, fontWeight: '600'}}>{label}</Label><Muted numberOfLines={1} style={{maxWidth: 160}}>{value}</Muted><Ionicons name="chevron-forward" size={18} color={c.muted}/>
  </Pressable>;
}
