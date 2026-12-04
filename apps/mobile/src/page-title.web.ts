import {useEffect} from 'react';
import {usePathname} from 'expo-router';

export const SITE_TITLE = 'ONDA: radios en vivo de todo el mundo, gratis';
/** Per-route document titles: what search results, browser tabs and analytics show for each screen. */
const TITLES: Record<string, string> = {
  '/': SITE_TITLE,
  '/world': 'Mapa de radios del mundo en vivo · ONDA',
  '/radar': 'Radio Radar: descubre emisoras nuevas · ONDA',
  '/search': 'Buscar radios en vivo por país y género · ONDA',
  '/library': 'Tu biblioteca de radios · ONDA',
  '/settings': 'Ajustes · ONDA',
  '/backup': 'Respaldo de favoritas · ONDA',
  '/player': 'Escuchando en vivo · ONDA',
  '/onboarding': 'Bienvenido a ONDA',
};

export function usePageTitle() {
  const pathname = usePathname();
  useEffect(() => {document.title = TITLES[pathname] ?? SITE_TITLE;}, [pathname]);
}
