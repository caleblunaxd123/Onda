import {useEffect} from 'react';
import {usePathname} from 'expo-router';
import {useI18n, useT, type TKey} from './i18n';

/** Per-route document titles: what search results, browser tabs and analytics show for each screen. */
const TITLES: Record<string, TKey> = {
  '/': 'meta.siteTitle',
  '/world': 'titles.world',
  '/radar': 'titles.radar',
  '/search': 'titles.search',
  '/library': 'titles.library',
  '/settings': 'titles.settings',
  '/backup': 'titles.backup',
  '/player': 'titles.player',
  '/onboarding': 'titles.onboarding',
};

/** Keeps <html lang>, the title and the meta description in the chosen language and route. */
export function usePageTitle() {
  const pathname = usePathname(); const t = useT(); const lang = useI18n(s => s.lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t(TITLES[pathname] ?? 'meta.siteTitle');
    const description = t('meta.description');
    for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
      document.head.querySelector(selector)?.setAttribute('content', description);
    }
    document.head.querySelector('meta[property="og:locale"]')?.setAttribute('content', lang === 'es' ? 'es_PE' : lang === 'en' ? 'en_US' : lang);
  }, [pathname, t, lang]);
}
