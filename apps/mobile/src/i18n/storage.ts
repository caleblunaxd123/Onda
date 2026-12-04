import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'onda-lang';

export function saveLanguage(lang: string) {
  void AsyncStorage.setItem(KEY, lang).catch(() => {});
}

/** Device language when supported, otherwise Spanish; a saved choice is applied once storage loads. */
export function detectLanguage(supported: string[], fallback: string) {
  try {
    const base = Intl.DateTimeFormat().resolvedOptions().locale.slice(0, 2).toLowerCase();
    return supported.includes(base) ? base : fallback;
  } catch {return fallback;}
}

export async function loadSavedLanguage(supported: string[]) {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved && supported.includes(saved) ? saved : null;
  } catch {return null;}
}
