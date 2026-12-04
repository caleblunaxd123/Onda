import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useLocalizedCountries, useLocalizedTags } from '../src/i18n/catalog';
import { useT } from '../src/i18n';
import { useLibrary } from '../src/library';
import { useTheme } from '../src/theme';
import { deviceCountry } from '../src/region';
import { Ionicons } from '../src/icons';
import { Button, Chip, Label, Loading, Message, Muted, SearchField, flag, fold, formatCount } from '../src/ui';

export default function Onboarding() {
  const c = useTheme(); const t = useT(); const library = useLibrary();
  const countries = useLocalizedCountries(); const tags = useLocalizedTags();
  const [step, setStep] = useState<0 | 1>(0);
  const detected = deviceCountry();
  const [country, setCountry] = useState(detected?.code ?? library.country);
  const [text, setText] = useState('');
  const [liked, setLiked] = useState<string[]>([]);
  const list = useMemo(() => (countries.data ?? []).filter(x => !text || fold(x.name).includes(fold(text))), [countries.data, text]);
  const finish = () => {library.finishOnboarding(country, liked, country === detected?.code ? 'auto' : 'manual'); router.replace('/');};
  return <View style={{flex: 1, backgroundColor: c.bg, padding: 20, gap: 16}}>
    <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
      <Label style={{fontSize: 26, fontWeight: '900', color: c.primaryText, letterSpacing: 1}}>ONDA</Label>
      <Pressable accessibilityRole="button" onPress={finish} hitSlop={10}><Label style={{color: c.primaryText, fontWeight: '600'}}>{t('onboarding.skip')}</Label></Pressable>
    </View>
    <View style={{flexDirection: 'row', gap: 6}}>{[0, 1].map(i => <View key={i} style={{flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? c.primary : c.border}}/>)}</View>
    {step === 0 ? <>
      <View style={{gap: 4}}><Label accessibilityRole="header" style={{fontSize: 26, lineHeight: 32, fontWeight: '800'}}>{t('onboarding.whereTitle')}</Label><Muted style={{fontSize: 14}}>{t(detected ? 'onboarding.whereBodyDetected' : 'onboarding.whereBody')}</Muted></View>
      <SearchField value={text} onChange={setText} placeholder={t('onboarding.searchCountry')} label={t('onboarding.searchCountry')}/>
      {countries.isPending ? <Loading/> : countries.isError ? <Message title={t('search.countriesFailed')} body={countries.error.message} retry={() => countries.refetch()}/> :
        <FlatList data={list} keyExtractor={x => x.code} style={{flex: 1}} initialNumToRender={20} keyboardShouldPersistTaps="handled"
          renderItem={({item}) => <Pressable accessibilityRole="radio" accessibilityState={{checked: item.code === country}} onPress={() => setCountry(item.code)} style={{minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 14, backgroundColor: item.code === country ? c.primary + '18' : 'transparent'}}>
            <Text style={{fontSize: 24}}>{flag(item.code)}</Text><Label style={{flex: 1, fontWeight: item.code === country ? '700' : '500'}}>{item.name}</Label><Muted>{formatCount(item.count)}</Muted>
            {item.code === country && <Ionicons name="checkmark-circle" size={20} color={c.primaryText}/>}
          </Pressable>}/>}
      <Button title={t('onboarding.continue')} onPress={() => setStep(1)}/>
    </> : <>
      <View style={{gap: 4}}><Label accessibilityRole="header" style={{fontSize: 26, lineHeight: 32, fontWeight: '800'}}>{t('onboarding.likeTitle')}</Label><Muted style={{fontSize: 14}}>{t('onboarding.likeBody')}</Muted></View>
      {tags.isPending ? <Loading/> : tags.isError ? <Message title={t('search.genresFailed')} body={tags.error.message} retry={() => tags.refetch()}/> :
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, flex: 1, alignContent: 'flex-start'}}>
          {(tags.data ?? []).slice(0, 30).map(g => <Chip key={g.value} label={g.label} selected={liked.includes(g.value)} onPress={() => setLiked(liked.includes(g.value) ? liked.filter(x => x !== g.value) : liked.length < 5 ? [...liked, g.value] : liked)}/>)}
        </View>}
      <View style={{flexDirection: 'row', gap: 10}}><View style={{flex: 1}}><Button title={t('onboarding.back')} secondary onPress={() => setStep(0)}/></View><View style={{flex: 2}}><Button title={t(liked.length ? 'onboarding.start' : 'onboarding.startWithout')} onPress={finish}/></View></View>
    </>}
  </View>;
}
