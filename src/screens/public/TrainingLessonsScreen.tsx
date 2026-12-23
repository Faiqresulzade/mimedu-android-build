import React, { useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import HapticFeedback from 'react-native-haptic-feedback';
import { ApiError, trainingsApi } from '../../api';
import { AppText, Button, Card, EmptyState, ProgressBar, StatusBadge } from '../../components/ui';
import { DriveAccessCard } from '../../components/DriveAccessCard';
import { CertificateModal } from '../../components/CertificateModal';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { VideoEmbed } from '../../components/VideoEmbed';
import { apiErrorMessage } from '../../hooks/useApiError';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { fonts, spacing } from '../../theme';
import type { TrainingLessons } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function TrainingLessonsScreen({ navigation, route }: RootStackScreenProps<'TrainingLessons'>) {
  const { id } = route.params;
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.lessons(id),
    queryFn: () => trainingsApi.lessons(id),
  });
  const data = query.data;
  const [busyLessonId, setBusyLessonId] = useState<string | null>(null);
  const [newCertificate, setNewCertificate] = useState<string | null>(null);

  useLayoutEffect(() => {
    if (data) navigation.setOptions({ title: data.trainingName });
  }, [navigation, data]);

  async function toggle(lessonId: string, isCompleted: boolean) {
    if (!data) return;
    setBusyLessonId(lessonId);
    try {
      const progress = isCompleted
        ? await trainingsApi.uncompleteLesson(id, lessonId)
        : await trainingsApi.completeLesson(id, lessonId);

      client.setQueryData<TrainingLessons>(queryKeys.lessons(id), current =>
        current
          ? {
              ...current,
              lessons: current.lessons.map(lesson =>
                lesson.id === lessonId
                  ? {
                      ...lesson,
                      isCompleted: progress.isCompleted,
                      completedAt: progress.isCompleted ? lesson.completedAt ?? new Date().toISOString() : null,
                    }
                  : lesson,
              ),
              completedLessonCount: progress.completedLessonCount,
              totalLessonCount: progress.totalLessonCount,
              progressPercent: progress.progressPercent,
              status: progress.status,
              certificateCode: progress.certificateCode ?? current.certificateCode,
            }
          : current,
      );
      client.invalidateQueries({ queryKey: queryKeys.myTrainings });
      if (!isCompleted) HapticFeedback.trigger('impactLight');

      // Sertifikat yalnız 100%-ə çatanda gəlir — təbrik pəncərəsi bir dəfə göstərilir.
      if (progress.certificateCode && !data.certificateCode) {
        setNewCertificate(progress.certificateCode);
        client.invalidateQueries({ queryKey: queryKeys.myCertificates });
        HapticFeedback.trigger('notificationSuccess');
      }
    } catch (err) {
      toast(apiErrorMessage(err, 'Əməliyyat alınmadı.'), 'error');
    } finally {
      setBusyLessonId(null);
    }
  }

  if (!data) {
    // 403 — təlimə yazılmayıb: "əvvəlcə alın".
    if (query.error instanceof ApiError && query.error.status === 403) {
      return (
        <ScreenScroll>
          <EmptyState
            title="Dərslər yalnız yazılanlar üçündür"
            text="Bu təlimin dərslərinə baxmaq üçün əvvəlcə təlimi alın."
            icon="lock-outline"
            action={
              <Button size="sm" onPress={() => navigation.replace('TrainingDetail', { id })}>
                Təlimə keç
              </Button>
            }
          />
        </ScreenScroll>
      );
    }
    return (
      <ScreenScroll>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="Dərslər açılmadı."
        />
      </ScreenScroll>
    );
  }

  const waitingDrive = Boolean(data.drive && !data.drive.granted);

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <Card style={styles.progressCard}>
        <View style={styles.row}>
          <AppText variant="small" tone="muted" style={styles.flex}>
            {data.completedLessonCount} / {data.totalLessonCount} dərs tamamlanıb
          </AppText>
          <StatusBadge tone={data.status === 'Completed' ? 'free' : 'info'}>
            {data.status === 'Completed' ? 'Tamamlandı' : 'Davam edir'}
          </StatusBadge>
        </View>
        <View style={styles.row}>
          <View style={styles.flex}>
            <ProgressBar value={data.progressPercent} />
          </View>
          <AppText variant="label" tone="heading">
            {data.progressPercent}%
          </AppText>
        </View>
        {data.certificateCode ? <Notice tone="success" text={`Sertifikat kodunuz: ${data.certificateCode}`} /> : null}
      </Card>

      {data.drive ? (
        <DriveAccessCard
          trainingId={id}
          drive={data.drive}
          onChange={next => client.setQueryData(queryKeys.lessons(id), next)}
        />
      ) : null}

      {data.exam ? (
        <Card style={styles.lesson}>
          <AppText variant="h3">Yekun imtahan</AppText>
          <AppText variant="small" tone="muted">
            {data.exam.questionCount} sual · {data.exam.durationMinutes} dəqiqə · keçid balı {data.exam.passPercent}%.
            Sertifikat imtahandan keçəndən sonra verilir.
          </AppText>
          {data.exam.passed ? (
            <Notice tone="success" text={`İmtahandan keçmisiniz: ${data.exam.scorePercent ?? 0}%`} />
          ) : data.exam.lockedReason ? (
            <Notice text={data.exam.lockedReason} />
          ) : (
            <Button size="sm" onPress={() => navigation.navigate('ExamDetail', { id: data.exam!.examId })}>
              İmtahana keç
            </Button>
          )}
        </Card>
      ) : null}

      {data.lessons.length === 0 ? <EmptyState title="Bu təlimə hələ dərs əlavə edilməyib" /> : null}

      {data.lessons.map((lesson, index) => (
        <Card key={lesson.id} style={styles.lesson}>
          <View style={styles.row}>
            <AppText variant="caption" tone="faint" style={[styles.flex, styles.bold]}>
              {String(index + 1).padStart(2, '0')}
            </AppText>
            {lesson.isCompleted ? <StatusBadge tone="free">Tamamlanıb</StatusBadge> : null}
          </View>
          <AppText variant="h3">{lesson.title}</AppText>
          {lesson.description ? <AppText variant="small">{lesson.description}</AppText> : null}
          {lesson.durationMinutes !== null ? (
            <AppText variant="small" tone="muted">
              {lesson.durationMinutes} dəqiqə
            </AppText>
          ) : null}
          {lesson.videoUrl ? <VideoEmbed url={lesson.videoUrl} title={lesson.title} /> : null}
          {waitingDrive && !lesson.videoUrl && !lesson.isCompleted ? (
            <AppText variant="caption" tone="faint">
              Video giriş veriləndən sonra açılacaq.
            </AppText>
          ) : (
            <Button
              size="sm"
              icon={lesson.isCompleted ? 'undo' : 'check'}
              variant={lesson.isCompleted ? 'secondary' : 'primary'}
              loading={busyLessonId === lesson.id}
              onPress={() => toggle(lesson.id, lesson.isCompleted)}
            >
              {lesson.isCompleted ? 'İşarəni götür' : 'Tamamladım'}
            </Button>
          )}
        </Card>
      ))}

      <CertificateModal
        code={newCertificate}
        trainingName={data.trainingName}
        onClose={() => setNewCertificate(null)}
        onOpenCertificates={() => {
          setNewCertificate(null);
          navigation.navigate('MyCertificates');
        }}
      />
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  progressCard: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  bold: { fontFamily: fonts.bold },
  lesson: { gap: spacing.sm },
});
