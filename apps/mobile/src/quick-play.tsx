import {useEffect, useRef, useState} from 'react';
import {View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {useLibrary, useLibraryHydrated} from './library';
import {player, prepareAudio, isActive} from './player';
import {Button, Label, Muted, Page, ScreenHeader} from './ui';
import {t as translate, useT} from './i18n';

/** An external shortcut can only resolve a saved favorite, never an arbitrary stream URL. */
export default function QuickPlay() {
  const {id} = useLocalSearchParams<{id?: string | string[]}>(); const hydrated = useLibraryHydrated();
  const station = useLibrary(s => s.favorites.find(item => item.id === id));
  const t = useT(); const [error, setError] = useState(''); const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const key = typeof id === 'string' ? id : '';
    if (handled.current === key) return;
    handled.current = key;
    if (!station) return;
    let disposed = false;
    prepareAudio().then(() => {
      if (disposed) return;
      const current = player.getSnapshot();
      if (current.station?.id !== station.id || !isActive(current.state)) player.select(station);
      router.replace('/player');
    }).catch(() => {if (!disposed) {handled.current = null; setError(translate('quickPlay.audioFailed'));}});
    return () => {disposed = true; handled.current = null;};
  }, [hydrated, id, station]);
  const message = error || (hydrated && !station ? t('quickPlay.missing') : '');
  return <View style={{flex: 1}}><ScreenHeader title={t('home.favorites')} back/><Page><Label>{message || t('quickPlay.opening')}</Label>{message ? <><Muted>{t('quickPlay.kept')}</Muted><Button title={t('quickPlay.goLibrary')} onPress={() => router.replace('/library')}/></> : null}</Page></View>;
}
