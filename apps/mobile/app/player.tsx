import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, Share, TextInput, View, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { sendReport, useStationFeed, type ReportKind } from '../src/catalog';
import { CONTACT_EMAIL, takedownMailto } from '../src/legal';
import { isActive, player, usePlayer } from '../src/player';
import { gradientStyle, useTheme } from '../src/theme';
import { Ionicons } from '../src/icons';
import { ActionRow, Artwork, Button, Card, CollectionPicker, EmptyState, Favorite, IconButton, Label, LiveBadge, Muted, PlayButton, SectionTitle, Sheet, StationRow, flag, stateLabel, tagLabel } from '../src/ui';
import type { Station } from '../src/types';
import { Equalizer, SoundWaves } from '../src/waves';
import {useDesktop} from '../src/web/layout';
import { useLanguage, useT, type TKey } from '../src/i18n';
import { countryName, languageName } from '../src/i18n/names';

export default function FullPlayer() {
  const c = useTheme(); const t = useT(); const lang = useLanguage(); const s = usePlayer(); const desktop = useDesktop();
  const station = s.station;
  const similar = useStationFeed({tag: station?.tags[0], order: 'discover', exclude: station ? [station.id] : []}, {limit: 8, enabled: !!station?.tags[0]});
  const [sheet, setSheet] = useState<'timer' | 'report' | 'collection' | null>(null);
  const close = () => router.canGoBack() ? router.back() : router.replace('/');
  if (!station) return <View style={{flex: 1, backgroundColor: 'transparent', padding: 20}}>
    <IconButton icon="chevron-down" plain label={t('player.close')} onPress={close}/>
    <EmptyState icon="radio-outline" title={t('player.emptyTitle')} body={t('player.emptyBody')}><Button title={t('player.browse')} onPress={() => router.replace('/')}/></EmptyState>
  </View>;
  const active = isActive(s.state);
  const status = s.state === 'playing' && !s.error ? null : s.error ?? stateLabel(s.state);
  return <View style={{flex: 1, backgroundColor: 'transparent'}}>
    <ScrollView contentContainerStyle={{paddingBottom: 32, ...(desktop ? {flexDirection: 'row', alignItems: 'flex-start', gap: 28, padding: 28, maxWidth: 1400, width: '100%', alignSelf: 'center'} : {})}}>
      <View style={{paddingHorizontal: 20, paddingTop: 8, paddingBottom: 30, gap: 14, alignItems: 'center', borderBottomLeftRadius: 32, borderBottomRightRadius: 32, ...gradientStyle(c.featured, c.featuredFallback), ...(desktop ? {flex: 1, minWidth: 350, borderRadius: 28} : {})} as ViewStyle}>
        <View style={{flexDirection: 'row', alignSelf: 'stretch', alignItems: 'center'}}>
          <IconButton icon="chevron-down" plain tint="#FFFFFF" label={t('player.close')} onPress={close}/>
          <Label style={{flex: 1, textAlign: 'center', color: '#D7DEF2', fontSize: 12, letterSpacing: 2, fontWeight: '700'}}>{t('player.nowPlaying')}</Label>
          <Favorite station={station} size={24}/>
        </View>
        <View style={{width: 300, height: 290, alignItems: 'center', justifyContent: 'center'}}>
          <SoundWaves size={232} color="#7FE7E3" state={s.state === 'playing' && !s.error ? 'playing' : s.state === 'connecting' || s.state === 'buffering' ? 'connecting' : 'idle'}/>
          <View style={{padding: 8, borderRadius: 140, borderWidth: 2, borderColor: '#FFFFFF33', backgroundColor: '#FFFFFF0D'}}>
            <Artwork key={station.id} station={station} size={210} round/>
          </View>
        </View>
        <View style={{minHeight: 26, justifyContent: 'center'}} accessibilityLiveRegion="polite">
          {s.state === 'playing' && !s.error ? <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}><Equalizer color="#FFFFFF" active/><LiveBadge/><Equalizer color="#FFFFFF" active/></View> :
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF1F', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4}}>
              {(s.state === 'connecting' || s.state === 'buffering') && <ActivityIndicator size="small" color="#FFFFFF"/>}
              <Label style={{color: s.state === 'error' ? '#FFB3BF' : '#FFFFFF', fontSize: 13, fontWeight: '600'}}>{status}</Label>
            </View>}
        </View>
        <View style={{alignItems: 'center', gap: 4}}>
          <Label numberOfLines={2} style={{fontSize: 26, lineHeight: 32, fontWeight: '800', color: '#FFFFFF', textAlign: 'center'}}>{station.name}</Label>
          <Label style={{color: '#D7DEF2', fontSize: 14}}>{flag(station.countryCode)} {[countryName(station.countryCode, station.country), station.region].filter(Boolean).join(' · ')}</Label>
          {station.tags.length > 0 && <Label style={{color: '#B9C3DE', fontSize: 13}}>{station.tags.slice(0, 3).map(x => tagLabel(x)).join(' · ')}</Label>}
        </View>
        <View style={{alignItems: 'center', paddingHorizontal: 12, minHeight: 52, gap: 3}}>
          <Label style={{color: '#CEDAF5', fontSize: 10, letterSpacing: 1.5, fontWeight: '700'}}>{t('player.nowPlaying')}</Label>
          <Label numberOfLines={2} accessibilityLiveRegion="polite" style={{color: '#FFFFFF', fontSize: s.nowPlaying ? 18 : 12, lineHeight: 24, textAlign: 'center', fontWeight: s.nowPlaying ? '700' : '400'}}>{s.nowPlaying ?? t(s.state !== 'playing' ? 'player.titleWhileListening' : s.metadataState === 'idle' ? 'player.titleChecking' : s.metadataState === 'unsupported' ? 'player.titleUnsupported' : 'player.titleUnavailable')}</Label>
        </View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 34}}>
          <IconButton icon="share-social-outline" plain tint="#FFFFFF" label={t('actions.share')} onPress={() => {void Share.share({message: `${station.name} — ${station.homepage ?? station.streamUrl}`}).catch(() => {});}}/>
          <View style={{borderRadius: 50, boxShadow: '0px 8px 24px rgba(0,0,0,0.35)'} as ViewStyle}><PlayButton size={80} active={active} label={t(active ? 'player.pauseStream' : 'player.playStream')} onPress={player.toggle}/></View>
          <IconButton icon="albums-outline" plain tint="#FFFFFF" label={t('actions.saveToCollection')} onPress={() => setSheet('collection')}/>
        </View>
        {s.state === 'error' && <Pressable accessibilityRole="button" onPress={player.retryNow} style={{flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 99, paddingHorizontal: 16, paddingVertical: 10}}><Ionicons name="refresh" size={18} color="#1B2257"/><Label style={{color: '#1B2257', fontWeight: '700'}}>{t('common.retry')}</Label></Pressable>}
        {s.sources > 1 && <Label style={{color: '#B9C3DE', fontSize: 12}}>{t('player.source', {source: s.source, sources: s.sources})}{s.state === 'connecting' && s.attempt > 1 ? t('player.attempt', {attempt: s.attempt}) : ''}</Label>}
      </View>

      <View style={{paddingHorizontal: 20, paddingTop: 18, gap: 18, ...(desktop ? {flex: 1, paddingHorizontal: 0, paddingTop: 0} : {})}}>
        <Card style={{flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14}}>
          <Option icon="timer-outline" label={t('player.timer')} value={s.sleepAt ? new Date(s.sleepAt).toLocaleTimeString(lang, {hour: '2-digit', minute: '2-digit'}) : t('player.timerOff')} onPress={() => setSheet('timer')}/>
          <Option icon="pulse-outline" label={t('player.quality')} value={[station.codec, station.bitrate > 0 ? station.bitrate + ' kbps' : ''].filter(Boolean).join(' · ') || t('player.noData')}/>
          <Option icon="flag-outline" label={t('player.report')} value={t('player.problem')} onPress={() => setSheet('report')}/>
        </Card>
        <Card>
          <Label style={{fontWeight: '800', fontSize: 17}}>{t('player.about')}</Label>
          <Muted style={{fontSize: 14, lineHeight: 20}}>{t('player.aboutFrom', {place: [station.region, countryName(station.countryCode, station.country)].filter(Boolean).join(', ') || t('player.theWorld')})}{station.language ? t('player.aboutLanguage', {language: languageName(station.languageCodes?.[0], station.language).toLocaleLowerCase(lang)}) : ''}{t('player.aboutTitles')}</Muted>
          {station.availability === 'unstable' && <Muted style={{color: c.live}}>{t('player.unstable')}</Muted>}
          {station.homepage ? <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(station.homepage!)}><Label style={{color: c.primaryText, fontWeight: '600'}}>{t('player.website')}</Label></Pressable> : null}
          <Muted style={{fontSize: 11}}>{t('player.credits')}</Muted>
        </Card>
        {station.tags[0] && <>
          <SectionTitle title={t('player.similar')}/>
          {similar.isPending ? <ActivityIndicator color={c.primary}/> : <View>{similar.items.slice(0, 5).map(x => <StationRow key={x.id} station={x}/>)}</View>}
        </>}
      </View>
    </ScrollView>
    {sheet === 'timer' && <Sheet title={t('player.sleepTitle')} onClose={() => setSheet(null)}>
      <Muted style={{paddingBottom: 6}}>{t('player.sleepBody')}</Muted>
      {[15, 30, 45, 60, 90].map(m => <ActionRow key={m} icon="timer-outline" label={t('player.minutes', {count: m})} onPress={() => {player.setSleep(m); setSheet(null);}}/>)}
      {s.sleepAt && <ActionRow icon="close-circle-outline" label={t('player.timerCancel')} onPress={() => {player.setSleep(0); setSheet(null);}}/>}
    </Sheet>}
    {sheet === 'collection' && <CollectionPicker station={station} onClose={() => setSheet(null)}/>}
    {sheet === 'report' && <ReportSheet station={station} streamUrl={s.streamUrl} onClose={() => setSheet(null)}/>}
  </View>;
}

function Option({icon, label, value, onPress}: {icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string; onPress?: () => void}) {
  const c = useTheme();
  return <Pressable accessibilityRole={onPress ? 'button' : 'text'} disabled={!onPress} onPress={onPress} style={({pressed}) => ({alignItems: 'center', gap: 4, minWidth: 90, opacity: pressed ? .6 : 1})}>
    <Ionicons name={icon} size={22} color={c.primaryText}/><Label style={{fontSize: 13, fontWeight: '700'}}>{label}</Label><Muted numberOfLines={1} style={{fontSize: 12}}>{value}</Muted>
  </Pressable>;
}

const kinds: {value: ReportKind; label: TKey}[] = [
  {value: 'no_audio', label: 'report.noAudio'}, {value: 'cuts', label: 'report.cuts'},
  {value: 'wrong_info', label: 'report.wrongInfo'}, {value: 'other', label: 'report.other'},
  {value: 'owner_takedown', label: 'report.ownerTakedown'},
];

/** Report flow. Scope is stated to the person: what is stored, where, and what it does not do. */
function ReportSheet({station, streamUrl, onClose}: {station: Station; streamUrl: string | null; onClose: () => void}) {
  const c = useTheme(); const t = useT();
  const [kind, setKind] = useState<ReportKind>('no_audio');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const submit = async () => {
    setState('sending');
    try {await sendReport(station, kind, message, streamUrl, Constants.expoConfig?.version ?? 'dev', Platform.OS); setState('sent');}
    catch (e) {setError(e instanceof Error ? e.message : t('report.sendFailed')); setState('error');}
  };
  return <Sheet title={t('report.title')} onClose={onClose}>
    {state === 'sent' ? <EmptyState icon="checkmark-circle-outline" title={t('report.receivedTitle')} body={t('report.receivedBody')}><Button title={t('common.close')} onPress={onClose}/></EmptyState> : <>
      <Label style={{fontWeight: '700'}}>{station.name}</Label>
      {kinds.map(k => <Pressable key={k.value} accessibilityRole="radio" accessibilityState={{checked: kind === k.value}} onPress={() => setKind(k.value)} style={{minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10}}>
        <Ionicons name={kind === k.value ? 'radio-button-on' : 'radio-button-off'} size={22} color={kind === k.value ? c.primary : c.muted}/><Label style={{flex: 1}}>{t(k.label)}</Label>
      </Pressable>)}
      <TextInput accessibilityLabel={t('report.detailLabel')} placeholder={t('report.detailPlaceholder')} placeholderTextColor={c.muted} value={message} onChangeText={setMessage} maxLength={300} multiline
        style={{minHeight: 80, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border, color: c.text, backgroundColor: c.surface, textAlignVertical: 'top'}}/>
      <Muted style={{fontSize: 12, lineHeight: 17}}>{t('report.privacy')}</Muted>
      {kind === 'owner_takedown' && <View style={{gap: 6}}>
        <Muted style={{fontSize: 13, lineHeight: 18}}>{t('report.ownerNote')}</Muted>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(takedownMailto(station.name))}><Label style={{color: c.primaryText, fontWeight: '700', fontSize: 14}}>{CONTACT_EMAIL}</Label></Pressable>
      </View>}
      {state === 'error' && <Label style={{color: c.live, fontSize: 13}}>{error}</Label>}
      <Button title={t(state === 'sending' ? 'report.sending' : 'report.send')} disabled={state === 'sending'} onPress={() => void submit()}/>
    </>}
  </Sheet>;
}
