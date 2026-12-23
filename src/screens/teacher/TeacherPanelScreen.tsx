import React from 'react';
import { StyleSheet } from 'react-native';
import { AppText } from '../../components/ui';
import { BecomeAuthorPrompt } from '../../components/BecomeAuthorPrompt';
import { MenuList } from '../../components/MenuList';
import { ScreenScroll } from '../../components/ScreenScroll';
import { PupilNote } from '../../components/PupilNote';
import { useAuth } from '../../hooks/useAuth';
import { strings } from '../../lib/strings';
import { spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

/** Veb `/panel/*` tablarının mobil menyusu. */
export function TeacherPanelScreen({ navigation }: RootStackScreenProps<'TeacherPanel'>) {
  const { canPublishResources, isPupil } = useAuth();
  const t = strings.titles;

  const learner = (
    <MenuList
      title="Öyrənmə"
      items={[
        { key: 'trainings', label: t.myTrainings, icon: 'school-outline', onPress: () => navigation.navigate('MyTrainings') },
        { key: 'folders', label: t.myFolders, icon: 'folder-outline', onPress: () => navigation.navigate('MyFolders') },
        { key: 'purchased', label: t.purchased, icon: 'shopping-outline', onPress: () => navigation.navigate('Purchased') },
        { key: 'certs', label: t.myCertificates, icon: 'certificate', onPress: () => navigation.navigate('MyCertificates') },
      ].filter(item => !isPupil || item.key === 'purchased' || item.key === 'certs')}
    />
  );

  // Şagird hesabı material satmır — əvvəlcə "Müəllif ol" təklifi.
  if (!canPublishResources) {
    return (
      <ScreenScroll>
        {isPupil ? null : <BecomeAuthorPrompt />}
        {learner}
        {isPupil ? <PupilNote /> : null}
      </ScreenScroll>
    );
  }

  return (
    <ScreenScroll contentStyle={styles.content}>
      <AppText variant="small" tone="muted">
        Müəllim · müəllif
      </AppText>
      <MenuList
        title="Müəllif"
        items={[
          {
            key: 'ksq',
            label: t.ksq,
            icon: 'camera-document',
            hint: 'Cavab kartlarını kamera ilə yoxla',
            onPress: () => navigation.navigate('Ksq'),
          },
          {
            key: 'resources',
            label: t.teacherResources,
            icon: 'folder-outline',
            hint: 'Statuslar, endirmə və qazanc',
            onPress: () => navigation.navigate('TeacherResources'),
          },
          {
            key: 'upload',
            label: t.teacherUpload,
            icon: 'upload',
            hint: 'Fayl (PDF, DOCX, PPTX) və ya video/link',
            onPress: () => navigation.navigate('TeacherUpload'),
          },
          {
            key: 'quiz',
            label: t.teacherQuiz,
            icon: 'comment-question-outline',
            hint: 'Resurslarınıza imtahan əlavə edin',
            onPress: () => navigation.navigate('TeacherQuizBuilder'),
          },
          {
            key: 'exams',
            label: t.teacherExams,
            icon: 'timer-outline',
            hint: 'Vaxt limitli sınaq qurucusu',
            onPress: () => navigation.navigate('TeacherExams'),
          },
          {
            key: 'earnings',
            label: t.teacherEarnings,
            icon: 'cash-multiple',
            onPress: () => navigation.navigate('TeacherEarnings'),
          },
          {
            key: 'verification',
            label: t.teacherVerification,
            icon: 'check-decagram',
            hint: 'Ödənişli satış və nişan üçün',
            onPress: () => navigation.navigate('TeacherVerification'),
          },
        ]}
      />
      {learner}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl },
});
