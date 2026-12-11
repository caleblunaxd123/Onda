/** Public contact and legal pages. The contact address can be overridden at build time (EXPO_PUBLIC_CONTACT_EMAIL). */
export const CONTACT_EMAIL = process.env.EXPO_PUBLIC_CONTACT_EMAIL || 'calebluna41@gmail.com';
/** Static pages published with the web export (public/*.html). The privacy URL is the one declared in Google Play. */
export const PRIVACY_URL = 'https://onda.lunalav.pe/privacidad.html';
export const TERMS_URL = 'https://onda.lunalav.pe/terminos.html';
export const NOT_AFFILIATED = 'ONDA no está afiliada a las emisoras. Nombres, logos y transmisiones pertenecen a sus titulares. Si eres titular y quieres retirar tu emisora, escríbenos.';
export const takedownMailto = (stationName?: string) =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Retiro de emisora en ONDA' + (stationName ? ': ' + stationName : ''))}`;
