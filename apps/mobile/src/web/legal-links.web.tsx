import {CONTACT_EMAIL, PRIVACY_URL, TERMS_URL} from '../legal';
import {useT} from '../i18n';

/** Always-visible legal and discovery links on the web (sidebar on desktop, end of the home screen on phones). */
export function LegalLinks({compact}: {compact?: boolean}) {
  const t = useT();
  return <nav className={`onda-legal-links${compact ? ' is-compact' : ''}`} aria-label={t('legal.nav')}>
    <a href="/radios.html">{t('legal.byCountry')}</a>
    <a href={PRIVACY_URL.replace('https://onda.lunalav.pe', '')}>{t('settings.privacy')}</a>
    <a href={TERMS_URL.replace('https://onda.lunalav.pe', '')}>{t('legal.terms')}</a>
    <a href={'mailto:' + CONTACT_EMAIL}>{t('legal.contact')}</a>
  </nav>;
}
