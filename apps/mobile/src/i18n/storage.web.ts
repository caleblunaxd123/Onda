const KEY = 'onda-lang';

function read() {
  try {return window.localStorage.getItem(KEY);} catch {return null;}
}
export function saveLanguage(lang: string) {
  try {window.localStorage.setItem(KEY, lang);} catch {/* Private mode: the choice lasts for this visit only. */}
}

/**
 * Web start-up language: ?lang= in the URL (shared links, remembered as the visitor's choice),
 * then the language saved in localStorage, then the browser languages, then Spanish.
 */
export function detectLanguage(supported: string[], fallback: string) {
  if (typeof window === 'undefined') return fallback;
  const fromUrl = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
  if (fromUrl && supported.includes(fromUrl)) {saveLanguage(fromUrl); return fromUrl;}
  const saved = read();
  if (saved && supported.includes(saved)) return saved;
  const browser = window.navigator.languages?.length ? window.navigator.languages : [window.navigator.language];
  for (const tag of browser) {
    const base = tag?.slice(0, 2).toLowerCase();
    if (base && supported.includes(base)) return base;
  }
  return fallback;
}

/** On the web the saved language is read synchronously by detectLanguage. */
export const loadSavedLanguage = async (_supported: string[]): Promise<string | null> => null;
