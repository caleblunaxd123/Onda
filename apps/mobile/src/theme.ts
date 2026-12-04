import { Platform, useColorScheme, type ViewStyle } from 'react-native';
import { useLibrary } from './library';
import { t, type TKey } from './i18n';
export const tokens = {space: [0, 4, 8, 12, 16, 24, 32, 48], radius: {small: 12, card: 20, pill: 99}};

export type ThemeId = 'immersive' | 'aurora' | 'sunset' | 'midnight' | 'dark' | 'light';
/** Ambient background tones for immersive themes (mobile/phone web waves). */
export type Ambient = {base: string; a: string; aMid: string; b: string; bMid: string; line: string; lineFill: string};

export type Palette = {
  id: ThemeId; immersive: boolean; ambient: Ambient; overlay: string;
  isDark: boolean; bg: string; surface: string; surfaceAlt: string; text: string; muted: string;
  primary: string; primaryText: string; onPrimary: string; accent: string; accentSoft: string; live: string; border: string;
  shadow: string; featured: string; featuredFallback: string; brand: string; headerGlow: string;
};

/** Colours taken from the ONDA logo: cyan #12D3E6 → blue #1478E0 → violet #6D3BEF. */
const ondaAmbient: Ambient = {base: 'linear-gradient(155deg, #07112C 0%, #12163D 55%, #1B123A 100%)',
  a: '#6233D4', aMid: '#186BFF30', b: '#0DBAD8', bMid: '#137DED22', line: '#56DEFF38', lineFill: '#186BFF16'};

const light: Palette = {
  id: 'light', immersive: false, ambient: ondaAmbient, overlay: '#FFFFFFEE',
  isDark: false, bg: '#F5F8FC', surface: '#FFFFFF', surfaceAlt: '#EAF1F8', text: '#0F1A35', muted: '#55657E',
  // primaryText keeps ≥4.5:1 on white; primary is used for fills with white text and icons.
  primary: '#0C98C8', primaryText: '#0A6E96', onPrimary: '#FFFFFF', accent: '#6D3BEF', accentSoft: '#EEE9FE',
  live: '#E5384F', border: '#E1E8F2',
  shadow: '0px 6px 18px rgba(15, 26, 53, 0.08)',
  featured: 'linear-gradient(120deg, #0B1B4D 0%, #1D3FA6 52%, #6B2FC9 100%)', featuredFallback: '#1A2C78',
  brand: 'linear-gradient(135deg, #12D3E6 0%, #1478E0 62%, #6D3BEF 100%)',
  headerGlow: 'linear-gradient(180deg, #D8F3FA 0%, #EAF4FC 55%, #F5F8FC 100%)',
};
const dark: Palette = {
  id: 'dark', immersive: false, ambient: ondaAmbient, overlay: '#142240EE',
  isDark: true, bg: '#0A1226', surface: '#142240', surfaceAlt: '#1B2B4C', text: '#F4F8FF', muted: '#A6B8D0',
  primary: '#22CBE8', primaryText: '#5EDDF2', onPrimary: '#04202B', accent: '#A78BFA', accentSoft: '#2A2453',
  live: '#FF5C74', border: '#24365A',
  shadow: '0px 6px 18px rgba(0, 0, 0, 0.35)',
  featured: 'linear-gradient(120deg, #0E1E52 0%, #1F3C9C 52%, #6B2FC9 100%)', featuredFallback: '#1B2C70',
  brand: 'linear-gradient(135deg, #12D3E6 0%, #1478E0 62%, #6D3BEF 100%)',
  headerGlow: 'linear-gradient(180deg, #102A52 0%, #0D1A36 60%, #0A1226 100%)',
};

const immersive: Palette = {...dark, id: 'immersive', immersive: true, bg: '#080F28', surface: '#141D40F2', surfaceAlt: '#242B55',
  text: '#F7FAFF', muted: '#B4C3E2', primary: '#22D4EC', primaryText: '#76E6F5', onPrimary: '#08223B',
  accent: '#B19BFF', accentSoft: '#2D2554', border: '#36436A',
  shadow: '0px 8px 24px rgba(2, 6, 25, 0.22)',
  headerGlow: 'linear-gradient(120deg, #102550B8 0%, #26205AA0 65%, #12163D00 100%)',
  featured: 'linear-gradient(120deg, #073E68 0%, #253EB2 50%, #6B30CB 100%)',
  brand: 'linear-gradient(115deg, #0FAFC8 0%, #2674F5 52%, #8045F4 100%)'};

/** Aurora: teal and green northern-lights glow over a deep sea-blue night. */
const aurora: Palette = {...immersive, id: 'aurora', bg: '#04161C', surface: '#0E2A30F2', surfaceAlt: '#163940', overlay: '#0E2A30EE',
  text: '#F2FFFC', muted: '#A9CFC9', primary: '#2EE6B6', primaryText: '#6FF2CF', onPrimary: '#032A22',
  accent: '#7DB8FF', accentSoft: '#17324A', live: '#FF6B7D', border: '#2A4D52',
  headerGlow: 'linear-gradient(120deg, #0D3B40B8 0%, #10324AA0 65%, #04161C00 100%)',
  featured: 'linear-gradient(120deg, #064E4A 0%, #0E6B73 50%, #2B4FA8 100%)', featuredFallback: '#0B4F55',
  brand: 'linear-gradient(115deg, #19D3A8 0%, #12A9C9 52%, #4F7BF2 100%)',
  ambient: {base: 'linear-gradient(155deg, #031318 0%, #072628 55%, #0A1F33 100%)', a: '#12B58A', aMid: '#14C9A030',
    b: '#2F6DF0', bMid: '#2F6DF022', line: '#5CF2CF38', lineFill: '#19D3A816'}};

/** Atardecer: warm coral, amber and magenta for late-night listening. */
const sunset: Palette = {...immersive, id: 'sunset', bg: '#1A0C1E', surface: '#2A1530F2', surfaceAlt: '#3A1E3C', overlay: '#2A1530EE',
  text: '#FFF6F2', muted: '#E0BFC4', primary: '#FF8A5B', primaryText: '#FFB08A', onPrimary: '#3A1206',
  accent: '#FF7FB2', accentSoft: '#4A1F3A', live: '#FF5470', border: '#4F2C4C',
  headerGlow: 'linear-gradient(120deg, #4A1B3AB8 0%, #3A1830A0 65%, #1A0C1E00 100%)',
  featured: 'linear-gradient(120deg, #5A1E3E 0%, #A0364C 50%, #D9653B 100%)', featuredFallback: '#7A2A44',
  brand: 'linear-gradient(115deg, #FFB347 0%, #FF6B5B 52%, #D9468F 100%)',
  ambient: {base: 'linear-gradient(155deg, #160A1C 0%, #2A0F2A 55%, #3A1622 100%)', a: '#E2457A', aMid: '#FF6B5B30',
    b: '#FF8A3D', bMid: '#FFB34722', line: '#FFB08A38', lineFill: '#FF6B5B16'}};

/** Medianoche: true black for OLED screens, ONDA colours as accents. */
const midnight: Palette = {...dark, id: 'midnight', bg: '#000000', surface: '#0F1117', surfaceAlt: '#181B24', overlay: '#0F1117EE',
  muted: '#A3ADBF', border: '#252A36', shadow: '0px 6px 18px rgba(0, 0, 0, 0.6)',
  headerGlow: 'linear-gradient(180deg, #0B0F1A 0%, #000000 100%)'};

const palettes: Record<ThemeId, Palette> = {immersive, aurora, sunset, midnight, dark, light};

/** Theme picker order and names. Inmersivo ONDA is the default identity and stays first. */
export const themeOptions: {id: ThemeId | 'system'; label: TKey; detail: TKey}[] = [
  {id: 'immersive', label: 'themes.immersive', detail: 'themes.immersiveDetail'},
  {id: 'aurora', label: 'themes.aurora', detail: 'themes.auroraDetail'},
  {id: 'sunset', label: 'themes.sunset', detail: 'themes.sunsetDetail'},
  {id: 'midnight', label: 'themes.midnight', detail: 'themes.midnightDetail'},
  {id: 'dark', label: 'themes.dark', detail: 'themes.darkDetail'},
  {id: 'light', label: 'themes.light', detail: 'themes.lightDetail'},
  {id: 'system', label: 'themes.system', detail: 'themes.systemDetail'},
];
export const themeIds = themeOptions.map(t => t.id);
export const paletteFor = (id: ThemeId) => palettes[id];

export function gradientStyle(image: string, fallback = 'transparent'): ViewStyle {
  return Platform.OS === 'web' ? {backgroundImage: image, backgroundColor: fallback} as ViewStyle
    : {experimental_backgroundImage: image, backgroundColor: fallback};
}

export function useTheme(): Palette {
  const setting = useLibrary(s => s.theme); const system = useColorScheme();
  if (setting === 'system') return system === 'dark' ? dark : light;
  return palettes[setting] ?? immersive;
}

/** Mood palette from the owner's reference: soft tinted tiles with a saturated icon. `name` is a translation key. */
export const moods = [
  {name: 'moods.chillout', tag: 'chillout', icon: 'leaf', color: '#27A86B'},
  {name: 'moods.ambient', tag: 'ambient', icon: 'headset', color: '#7A5AF0'},
  {name: 'moods.dance', tag: 'dance', icon: 'flash', color: '#E58A13'},
  {name: 'moods.romantic', tag: 'romantic', icon: 'heart', color: '#E5487E'},
  {name: 'moods.oldies', tag: 'oldies', icon: 'disc', color: '#1E9DB5'},
  {name: 'moods.news', tag: 'news', icon: 'newspaper', color: '#6C63E8'},
  {name: 'moods.sports', tag: 'sports', icon: 'football', color: '#3F9E3A'},
  {name: 'moods.worldMusic', tag: 'world music', icon: 'planet', color: '#2E86E8'},
] as const;

/** Greeting from the device's local time: 05–11 días, 12–18 tardes, otherwise noches. */
export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return {text: t('greeting.morning'), icon: 'sunny' as const};
  if (hour >= 12 && hour < 19) return {text: t('greeting.afternoon'), icon: 'partly-sunny' as const};
  return {text: t('greeting.night'), icon: 'moon' as const};
}
