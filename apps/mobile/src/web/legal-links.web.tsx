import {CONTACT_EMAIL, PRIVACY_URL, TERMS_URL} from '../legal';

/** Always-visible legal and discovery links on the web (sidebar on desktop, end of the home screen on phones). */
export function LegalLinks({compact}: {compact?: boolean}) {
  return <nav className={`onda-legal-links${compact ? ' is-compact' : ''}`} aria-label="Información legal">
    <a href="/radios.html">Radios por país</a>
    <a href={PRIVACY_URL.replace('https://onda.lunalav.pe', '')}>Privacidad</a>
    <a href={TERMS_URL.replace('https://onda.lunalav.pe', '')}>Términos</a>
    <a href={'mailto:' + CONTACT_EMAIL}>Contacto</a>
  </nav>;
}
