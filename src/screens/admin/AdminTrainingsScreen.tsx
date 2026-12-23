import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { trainingsApi } from '../../api';
import { AppText, Button, Card, FormatBadge, StatusBadge, SwitchRow } from '../../components/ui';
import { Poster } from '../../components/Poster';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { formatNumber, formatPrice } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { Training } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function AdminTrainingsScreen({ navigation }: RootStackScreenProps<'AdminTrainings'>) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.trainings, queryFn: trainingsApi.list });
  const [showArchived, setShowArchived] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const trainings = query.data ?? [];
  const archivedCount = trainings.filter(item => item.isArchived).length;

  async function run(id: string, action: () => Promise<unknown>, done: string, fallback: string, hint = '') {
    setBusyId(id);
    try {
      await action();
      client.invalidateQueries({ queryKey: queryKeys.trainings });
      toast(done, 'success');
    } catch (err) {
      toast(apiErrorMessage(err, fallback) + hint, 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function remove(training: Training) {
    const ok = await confirm(
      `«${training.name}» silinsin?`,
      'Qeydiyyatı olan təlim silinmir — keçirilmiş təlimi arxivə çıxarın.',
      'Sil',
    );
    if (!ok) return;
    run(
      training.id,
      () => trainingsApi.remove(training.id),
      'Təlim silindi.',
      'Bu təlimə qeydiyyat var, silinə bilməz.',
      ' Keçirilmiş təlimi «Arxivə çıxar» ilə gizlədin.',
    );
  }

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <Button icon="plus" onPress={() => navigation.navigate('AdminTrainingForm')}>
        Yeni təlim
      </Button>
      {archivedCount > 0 ? (
        <SwitchRow
          label={`Arxivdəki təlimləri göstər (${archivedCount})`}
          value={showArchived}
          onChange={setShowArchived}
        />
      ) : null}
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={query.refetch}
        isEmpty={trainings.length === 0}
        emptyTitle="Hələ təlim yoxdur"
        errorFallback="Təlimlər yüklənmədi."
      >
        {trainings
          .filter(item => showArchived || !item.isArchived)
          .map(training => (
            <Card key={training.id} style={styles.card}>
              <View style={styles.row}>
                <FormatBadge format={training.format} />
                {training.isArchived ? <StatusBadge>Arxivdə · keçirilib</StatusBadge> : null}
              </View>
              {training.posterUrl ? (
                <View style={styles.poster}>
                  <Poster path={training.posterUrl} name={training.name} />
                </View>
              ) : null}
              <AppText variant="h3">{training.name}</AppText>
              <AppText variant="small" tone="muted">
                {formatPrice(training.price)} · {formatNumber(training.seatsTaken)} nəfər yazılıb ·{' '}
                {training.seatLimit === null ? 'limitsiz' : `${training.seatLimit} yer`} · {training.lessonCount} dərs
              </AppText>
              <View style={styles.row}>
                <Button size="sm" onPress={() => navigation.navigate('AdminTrainingForm', { id: training.id })}>
                  Redaktə et
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => navigation.navigate('AdminEnrollments', { id: training.id, name: training.name })}
                >
                  {`Qeydiyyatlar (${training.seatsTaken})`}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={busyId === training.id}
                  onPress={() =>
                    training.isArchived
                      ? run(
                          training.id,
                          () => trainingsApi.unarchive(training.id),
                          'Təlim arxivdən qaytarıldı.',
                          'Əməliyyat alınmadı.',
                        )
                      : run(
                          training.id,
                          () => trainingsApi.archive(training.id),
                          'Təlim arxivə çıxarıldı — saytda görünmür, alınmır.',
                          'Əməliyyat alınmadı.',
                        )
                  }
                >
                  {training.isArchived ? 'Arxivdən qaytar' : 'Arxivə çıxar'}
                </Button>
                <Button size="sm" variant="danger" disabled={busyId === training.id} onPress={() => remove(training)}>
                  Sil
                </Button>
              </View>
            </Card>
          ))}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  poster: { width: 120 },
});
