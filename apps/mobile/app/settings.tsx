import {BackupCard} from '../src/backup-card';
import {QuickAccessCard} from '../src/quick-access-card';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, View } from 'react-native';
import Constants from 'expo-constants';
import { useCatalogStatus, useCountries, useTags } from '../src/catalog';
import { useLibrary } from '../src/library';
import { themeOptions, useTheme } from '../src/theme';
import { ThemeSwatch } from '../src/theme-swatch';
import { deviceCountry } from '../src/region';
import { Ionicons } from '../src/icons';
import { CONTACT_EMAIL, NOT_AFFILIATED, PRIVACY_URL, TERMS_URL } from '../src/legal';
import { Button, Card, Chip, Label, Muted, OptionPicker, Page, ScreenHeader, Sheet, cardStyle, flag, formatCount } from '../src/ui';


export default function Settings() {
  const c = useTheme(); const library = useLibrary();
  const countries = useCountries(); const tags = useTags(); const status = useCatalogStatus();
  const [sheet, setSheet] = useState<'country' | 'theme' | 'genres' | null>(null);
  const countryName = countries.data?.find(x => x.code === library.country)?.name ?? library.country;
  const detected = deviceCountry();
  const detectedName = detected ? countries.data?.find(x => x.code === detected.code)?.name ?? detected.code : null;
  const tagLabels = library.likedTags.map(t => tags.data?.find(x => x.value === t)?.label ?? t);
  const clear = () => {
    const run = () => library.clear();
    if (Platform.OS === 'web') {if (globalThis.confirm?.('¿Borrar favoritos, historial, colecciones y búsquedas de este dispositivo?')) run(); return;}
    Alert.alert('Borrar datos locales', 'Esta acción elimina tus favoritos, historial, colecciones y búsquedas de este dispositivo.', [{text: 'Cancelar', style: 'cancel'}, {text: 'Borrar', style: 'destructive', onPress: run}]);
  };
  const synced = status.data?.lastCompletedSync ? new Date(status.data.lastCompletedSync).toLocaleString('es', {dateStyle: 'medium', timeStyle: 'short'}) : null;
  return <View style={{flex: 1, backgroundColor: 'transparent'}}>
    <ScreenHeader title="Ajustes" back/>
    <Page>
      <Card style={{flexDirection: 'row', alignItems: 'center', gap: 14}}>
        <View style={{width: 54, height: 54, borderRadius: 27, backgroundColor: c.primary + '1C', alignItems: 'center', justifyContent: 'center'}}><Ionicons name="person" size={26} color={c.primaryText}/></View>
        <View style={{flex: 1}}><Label style={{fontWeight: '800', fontSize: 17}}>Tu radio, a tu ritmo</Label><Muted>Tus favoritos, colecciones e historial se guardan en este dispositivo.</Muted></View>
      </Card>
      <View style={[cardStyle(c), {paddingHorizontal: 16, paddingVertical: 4}]}>
        <Row icon="flag-outline" label="País" value={`${flag(library.country)} ${countryName}${library.countryMode === 'auto' ? ' · auto' : ''}`} onPress={() => setSheet('country')}/>
        <Row icon="musical-notes-outline" label="Géneros favoritos" value={tagLabels.length ? tagLabels.slice(0, 2).join(', ') + (tagLabels.length > 2 ? '…' : '') : 'Sin elegir'} onPress={() => setSheet('genres')}/>
        <Row icon="contrast-outline" label="Tema" value={themeOptions.find(t => t.id === library.theme)?.label ?? 'Inmersivo ONDA'} onPress={() => setSheet('theme')} last/>
      </View>
      <BackupCard/><QuickAccessCard/>
      <View style={[cardStyle(c), {padding: 16, gap: 8}]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><Ionicons name="server-outline" size={20} color={c.primaryText}/><Label style={{fontWeight: '800', flex: 1}}>Catálogo de radios</Label></View>
        {status.isPending ? <Muted>Consultando…</Muted> : status.isError ? <Muted>No se pudo consultar el estado del catálogo.</Muted> : <>
          <Muted>{formatCount(status.data.playable)} emisoras HTTPS disponibles de {formatCount(status.data.stations)} registradas.</Muted>
          <Muted>{synced ? `Última sincronización completa: ${synced}.` : status.data.runningStatus ? `Primera sincronización en curso (${formatCount(status.data.runningOffset ?? 0)} registros revisados).` : 'Aún no hay una sincronización completa.'}</Muted>
          <Muted style={{fontSize: 12}}>{status.data.attribution}</Muted>
        </>}
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://www.radio-browser.info')}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>Conoce Radio Browser</Label></Pressable>
      </View>
      <View style={[cardStyle(c), {padding: 16, gap: 8}]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><Ionicons name="shield-checkmark-outline" size={20} color={c.primaryText}/><Label style={{fontWeight: '800'}}>Privacidad</Label></View>
        <Muted style={{fontSize: 14, lineHeight: 20}}>ONDA no solicita tu ubicación GPS ni graba transmisiones. Al escuchar, la emisora recibe tu conexión. Los reportes de problemas se guardan en el servidor de ONDA sin datos de cuenta.</Muted>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(PRIVACY_URL)}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>Leer la política de privacidad</Label></Pressable>
        <Button title="Borrar biblioteca local" icon="trash-outline" secondary onPress={clear}/>
      </View>
      <View style={[cardStyle(c), {padding: 16, gap: 8}]}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><Ionicons name="document-text-outline" size={20} color={c.primaryText}/><Label accessibilityRole="header" style={{fontWeight: '800'}}>Legal y contacto</Label></View>
        <Muted style={{fontSize: 14, lineHeight: 20}}>{NOT_AFFILIATED}</Muted>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL('mailto:' + CONTACT_EMAIL)}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>{CONTACT_EMAIL}</Label></Pressable>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(PRIVACY_URL)}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>Política de privacidad</Label></Pressable>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(TERMS_URL)}><Label style={{color: c.primaryText, fontWeight: '600', fontSize: 14}}>Términos de uso</Label></Pressable>
      </View>
      <Muted style={{textAlign: 'center', fontSize: 12}}>ONDA · El mundo suena aquí · Versión {Constants.expoConfig?.version ?? 'dev'} · Beta</Muted>
    </Page>
    {sheet === 'country' && <OptionPicker title="País de tus radios" selected={library.countryMode === 'auto' ? 'auto' : library.country} onClose={() => setSheet(null)}
      onSelect={value => value === 'auto' && detected ? library.followDeviceCountry(detected.code) : library.setCountry(value)}
      loading={countries.isPending} error={countries.error?.message} retry={() => countries.refetch()}
      options={[...(detected ? [{value: 'auto', label: `Automático: ${detectedName}`, leading: '📍', detail: detected.source === 'timezone' ? 'zona horaria' : 'idioma'}] : []),
        ...(countries.data ?? []).map(x => ({value: x.code, label: x.name, leading: flag(x.code), detail: formatCount(x.count)}))]}/>}
    {sheet === 'theme' && <Sheet title="Tema" onClose={() => setSheet(null)}>
      {themeOptions.map(t => <Pressable key={t.id} accessibilityRole="radio" accessibilityLabel={`${t.label}. ${t.detail}`} accessibilityState={{checked: library.theme === t.id}} onPress={() => {library.setTheme(t.id); setSheet(null);}} style={({pressed}) => ({minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? .6 : 1})}>
        <ThemeSwatch id={t.id}/><View style={{flex: 1, minWidth: 0}}><Label style={{fontWeight: '700'}}>{t.label}</Label><Muted numberOfLines={2} style={{fontSize: 13, lineHeight: 18}}>{t.detail}</Muted></View>
        <Ionicons name={library.theme === t.id ? 'radio-button-on' : 'radio-button-off'} size={22} color={library.theme === t.id ? c.primary : c.muted}/>
      </Pressable>)}
    </Sheet>}
    {sheet === 'genres' && <Sheet title="Géneros favoritos" onClose={() => setSheet(null)}>
      <Muted style={{paddingBottom: 8}}>Hasta 5. Solo se usan en este dispositivo para variar Inicio y Radar.</Muted>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>{(tags.data ?? []).slice(0, 40).map(t => {
        const on = library.likedTags.includes(t.value);
        return <Chip key={t.value} label={t.label} selected={on} onPress={() => library.setLikedTags(on ? library.likedTags.filter(x => x !== t.value) : library.likedTags.length < 5 ? [...library.likedTags, t.value] : library.likedTags)}/>;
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
