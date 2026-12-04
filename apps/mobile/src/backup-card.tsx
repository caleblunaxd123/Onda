import {useState} from 'react';
import {View} from 'react-native';
import {useLibrary, useLibraryHydrated} from './library';
import {parseBackup, mergeBackup, serializeBackup, type LibraryBackup} from './library-backup';
import {readBackup, saveBackup} from './backup-files';
import {Button, Card, Label, Muted, Sheet} from './ui';
import {useT} from './i18n';

export function BackupCard() {
  const t = useT(); const library = useLibrary(); const hydrated = useLibraryHydrated();
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState(false);
  const [preview, setPreview] = useState<LibraryBackup | null>(null);
  const feedback = (text: string, failed = false) => {setMessage(text); setError(failed);};
  const run = async (action: () => Promise<void>) => {setBusy(true); feedback(''); try {await action();} catch (e) {feedback(e instanceof Error ? e.message : t('backup.readFailed'), true);} finally {setBusy(false);}};
  const restore = () => {
    if (!preview) return;
    try {const result = mergeBackup(useLibrary.getState(), preview); library.restoreBackup(result); setPreview(null);
      feedback(!result.addedFavorites && !result.addedCollections && !result.addedStations ? t('backup.nothingNew') :
        t('backup.merged', {favorites: t('backup.favorites', {count: result.addedFavorites}), collections: t('library.collectionCount', {count: result.addedCollections}), stations: t('backup.stationsInCollections', {count: result.addedStations})}));
    } catch (e) {setPreview(null); feedback((e as Error).message, true);}
  };
  return <Card>
    <Label style={{fontWeight: '800', fontSize: 17}}>{t('backup.title')}</Label>
    <Muted>{t('backup.body')}</Muted>
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
      <Button title={t(busy ? 'backup.processing' : 'backup.export')} icon="download-outline" disabled={busy || !hydrated || (!library.favorites.length && !library.collections.length)} onPress={() => void run(async () => {const saved = await saveBackup(serializeBackup(useLibrary.getState())); if (!saved) return; feedback(t('backup.saved'));})}/>
      <Button title={t('backup.import')} icon="cloud-upload-outline" secondary disabled={busy || !hydrated} onPress={() => void run(async () => {const raw = await readBackup(); if (raw === null) return; const parsed = parseBackup(raw); mergeBackup(useLibrary.getState(), parsed); setPreview(parsed);})}/>
    </View>
    {message ? <Label accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite" style={{fontSize: 13}}>{message}</Label> : null}
    {preview && <Sheet title={t('backup.mergeTitle')} onClose={() => setPreview(null)}>
      <Label>{t('backup.favorites', {count: preview.favorites.length})} · {t('library.collectionCount', {count: preview.collections.length})}</Label>
      <Muted>{t('backup.mergeBody')}</Muted>
      <Button title={t('backup.mergeConfirm')} onPress={restore}/><Button title={t('settings.cancel')} secondary onPress={() => setPreview(null)}/>
    </Sheet>}
  </Card>;
}
