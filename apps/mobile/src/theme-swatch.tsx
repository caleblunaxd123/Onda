import { View, type ViewStyle } from 'react-native';
import { gradientStyle, paletteFor, type ThemeId } from './theme';

/** Small preview of a theme: its background with the brand gradient as a dot (split light/dark for Automático). */
export function ThemeSwatch({id, size = 34}: {id: ThemeId | 'system'; size?: number}) {
  const box: ViewStyle = {width: size, height: size, borderRadius: size / 3, overflow: 'hidden', borderWidth: 1, borderColor: '#8894AA55'};
  if (id === 'system') {
    const light = paletteFor('light'); const dark = paletteFor('dark');
    return <View style={[box, {flexDirection: 'row'}]}>
      <View style={{flex: 1, backgroundColor: light.bg}}/><View style={{flex: 1, backgroundColor: dark.bg}}/>
      <View style={{position: 'absolute', left: size * .3, top: size * .3, width: size * .4, height: size * .4, borderRadius: size, ...gradientStyle(light.brand)}}/>
    </View>;
  }
  const p = paletteFor(id);
  return <View style={[box, p.immersive ? gradientStyle(p.ambient.base, p.bg) : {backgroundColor: p.bg}]}>
    {p.immersive && <View style={{position: 'absolute', right: -size * .3, top: -size * .3, width: size, height: size, opacity: .7,
      ...gradientStyle(`radial-gradient(circle at center, ${p.ambient.a} 0%, transparent 70%)`)}}/>}
    <View style={{position: 'absolute', left: size * .3, top: size * .3, width: size * .4, height: size * .4, borderRadius: size, ...gradientStyle(p.brand, p.primary)}}/>
  </View>;
}
