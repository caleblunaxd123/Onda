import {View} from 'react-native';
import {Page, ScreenHeader} from '../src/ui';
import {BackupCard} from '../src/backup-card';
import {useT} from '../src/i18n';
export default function Backup() {const t = useT(); return <View style={{flex: 1}}><ScreenHeader title={t('library.backup')} back/><Page><BackupCard/></Page></View>;}
