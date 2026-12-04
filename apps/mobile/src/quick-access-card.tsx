import {useState} from 'react';
import {quickAccessAvailable, requestQuickWidget} from './quick-access';
import {Button, Card, Label, Muted} from './ui';
import {useT} from './i18n';
export function QuickAccessCard() {
  const t = useT(); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  if (!quickAccessAvailable) return null;
  return <Card><Label style={{fontWeight: '800', fontSize: 17}}>{t('widget.title')}</Label>
    <Muted>{t('widget.body')}</Muted>
    <Button title={t('widget.add')} icon="grid-outline" disabled={busy} onPress={() => {setBusy(true); void requestQuickWidget().then(requested => setMessage(t(requested ? 'widget.confirm' : 'widget.manual'))).catch(() => setMessage(t('widget.fallback'))).finally(() => setBusy(false));}}/>
    {message ? <Muted accessibilityLiveRegion="polite">{message}</Muted> : null}
  </Card>;
}
