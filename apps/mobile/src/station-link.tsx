import {useState} from 'react';
import {ActivityIndicator, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {useQuery} from '@tanstack/react-query';
import {ApiError} from './api';
import {fetchStation, isStationId} from './catalog';
import {player, prepareAudio, isActive} from './player';
import {useTheme} from './theme';
import {Artwork, Button, Card, Label, Muted, Page, ScreenHeader, flag, tagLabel} from './ui';

/** Shared link (onda.lunalav.pe/radio/<id>). Never autoplays: browsers need a tap before audio can start. */
export default function StationLink() {
  const c = useTheme();
  const {id} = useLocalSearchParams<{id?: string | string[]}>();
  const valid = isStationId(id);
  const station = useQuery({
    queryKey: ['station', id], enabled: valid, staleTime: 5 * 60_000,
    queryFn: ({signal}) => fetchStation(id as string, signal),
    retry: (count, error) => !(error instanceof ApiError && (error.status === 404 || error.status === 410)) && count < 1,
  });
  const [audioError, setAudioError] = useState('');
  const listen = () => {
    const item = station.data; if (!item) return;
    setAudioError('');
    prepareAudio().then(() => {
      const current = player.getSnapshot();
      if (current.station?.id !== item.id || !isActive(current.state)) player.select(item);
      router.replace('/player');
    }).catch(() => setAudioError('No se pudo abrir el audio. Inténtalo de nuevo.'));
  };
  const status = station.error instanceof ApiError ? station.error.status : 0;
  const problem = !valid || status === 404 ? 'No encontramos esta emisora. Revisa el enlace o busca otra radio en ONDA.'
    : status === 410 ? 'Esta emisora ya no está disponible en ONDA.'
    : station.error ? station.error.message : '';
  const item = station.data;
  return <View style={{flex: 1}}>
    <ScreenHeader title="Emisora" back/>
    <Page>
      {problem ? <Card>
        <Label style={{fontWeight: '700'}}>{problem}</Label>
        <Button title="Ir al inicio" onPress={() => router.replace('/')}/>
        {valid && status !== 404 && status !== 410 ? <Button secondary title="Reintentar" onPress={() => void station.refetch()}/> : null}
      </Card> : !item ? <ActivityIndicator color={c.primary} style={{marginTop: 32}}/> : <Card style={{alignItems: 'center', gap: 14, paddingVertical: 28}}>
        <Artwork station={item} size={160} round/>
        <Label accessibilityRole="header" style={{fontSize: 24, lineHeight: 30, fontWeight: '800', textAlign: 'center'}}>{item.name}</Label>
        <Muted style={{fontSize: 15}}>{flag(item.countryCode)} {[item.region, item.country].filter(Boolean).join(' · ')}</Muted>
        {item.tags.length > 0 ? <Muted>{item.tags.slice(0, 3).map(tagLabel).join(' · ')}</Muted> : null}
        <Button icon="play" title="Escuchar" onPress={listen}/>
        {audioError ? <Muted style={{color: c.live}}>{audioError}</Muted> : null}
        <Muted style={{fontSize: 11}}>Datos del catálogo comunitario Radio Browser.</Muted>
      </Card>}
    </Page>
  </View>;
}
