import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppText, Button } from '../ui';
import { SELLER_PHONE_HREF } from '../../lib/legal';
import { openUrl } from '../../lib/openLink';
import { whatsappLink } from '../../lib/social';
import { radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { TeacherFolder } from '../../types';

/** Qovluğa qoşula bilməyənə səbəbi və növbəti addımı deyir. Hüququ server yoxlayır. */
export function FolderGate({ folder }: { folder: TeacherFolder }) {
  const { app } = useAppTheme();
  const navigation = useNavigation();
  const verify = (label: string) => (
    <Button fullWidth onPress={() => navigation.navigate('TeacherVerification')}>
      {label}
    </Button>
  );
  const write = (text: string) => (
    <Button fullWidth variant="secondary" icon="whatsapp" onPress={() => openUrl(whatsappLink(SELLER_PHONE_HREF, text))}>
      WhatsApp-da yazın
    </Button>
  );

  let title = `Yalnız ${folder.subject} müəllimləri üçün`;
  let text =
    folder.eligibility === null
      ? 'Qovluq yalnız ixtisası təsdiqlənmiş müəllimlər üçündür. Daxil olandan sonra qoşulma qaydası sizə göstəriləcək.'
      : 'Qoşulmazdan əvvəl ixtisasınızı bir dəfə yoxlayırıq.';
  let action = null;

  switch (folder.eligibility) {
    case null:
      action = (
        <Button
          fullWidth
          onPress={() => navigation.navigate('Login', { redirect: { name: 'FolderDetail', params: { id: folder.id } } })}
        >
          Daxil ol
        </Button>
      );
      break;
    case 'Pending':
      title = 'Diplomunuz yoxlanılır';
      text = 'Baxandan sonra sizinlə qısa video zəng edəcəyik. Nəticə bildiriş kimi gələcək.';
      break;
    case 'VideoCallNeeded':
      title = 'Qısa video zəng qalıb';
      text =
        'Diplomunuz təsdiqlənib. Sizinlə WhatsApp-da video zəng edəcəyik: diplomun əsli yanınızda olsun. Uyğun vaxtı özünüz də yaza bilərsiniz.';
      action = write(
        `Salam! «${folder.name}» qovluğuna qoşulmaq üçün video zəngə hazıram. Mənə uyğun vaxt: `,
      );
      break;
    case 'Rejected':
      title = 'Müraciətiniz təsdiqlənmədi';
      text = `Səbəb: ${folder.rejectionReason ?? '—'}`;
      action = verify('Yenidən göndər');
      break;
    case 'WrongSubject':
      text = `Sizin təsdiqlənmiş fənniniz: ${folder.mySubjects.join(', ')}. Diplomunuzda ${folder.subject} ixtisası da varsa, bizə yazın.`;
      action = write(
        `Salam! Diplomumda ${folder.subject} ixtisası da var, «${folder.name}» qovluğuna qoşulmaq istəyirəm.`,
      );
      break;
    default:
      action = verify('Müəllim təsdiqindən keç');
  }

  return (
    <View style={[styles.box, { backgroundColor: app.chipBg }]}>
      <AppText variant="label" tone="heading">
        {title}
      </AppText>
      <AppText variant="small">{text}</AppText>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, padding: spacing.lg, gap: spacing.md },
});
