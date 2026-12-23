import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { examsApi } from '../../api';
import { AppText, Button, Card, Chip, EmptyState, ProgressBar, StatCard } from '../../components/ui';
import { ExamClasses } from '../../components/exam/ExamClasses';
import { ExamStatusBadge } from '../../components/exam/ExamStatusBadge';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { apiErrorMessage } from '../../hooks/useApiError';
import { confirm } from '../../lib/confirm';
import { buildExamXlsx, minutes, questionPercent, statusText } from '../../lib/examExport';
import { shareBase64File } from '../../lib/files';
import { formatDate } from '../../lib/format';
import { exportFileName } from '../../lib/ksqExport';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { fonts, layout, palette, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { ExamResultRow } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

const ALL = 'hamisi';
const ACCOUNTS = 'sayt';

/** Bir sınaq: sinfə vermək, kim neçə bal yığıb, hansı sual çətin olub. */
export function TeacherExamManageScreen({ navigation, route }: RootStackScreenProps<'TeacherExamManage'>) {
  const { id } = route.params;
  const { app } = useAppTheme();
  const client = useQueryClient();
  const examQuery = useQuery({ queryKey: ['exams', 'detail', id], queryFn: () => examsApi.get(id) });
  const query = useQuery({
    queryKey: queryKeys.examResults(id),
    queryFn: () => examsApi.results(id),
    // Dərsdə ekran açıq qalır — şagirdlər bitirdikcə siyahı özü yenilənir.
    refetchInterval: current => (current.state.data?.classes.some(item => item.isOpen) ? 20_000 : false),
  });
  const [group, setGroup] = useState(ALL);
  const [byName, setByName] = useState(false);
  const [busy, setBusy] = useState(false);

  const exam = examQuery.data;
  const results = query.data;

  const rows = useMemo(() => {
    const list = (results?.rows ?? []).filter(
      row => group === ALL || (group === ACCOUNTS ? row.classId === null : row.classId === group),
    );
    return [...list].sort((a, b) =>
      byName
        ? a.name.localeCompare(b.name, 'az')
        : Number(b.status === 'Submitted') - Number(a.status === 'Submitted') ||
          b.scorePercent - a.scorePercent ||
          a.name.localeCompare(b.name, 'az'),
    );
  }, [results, group, byName]);

  const refresh = () => Promise.all([examQuery.refetch(), query.refetch()]);

  if (!exam || !results) {
    return (
      <ScreenScroll onRefresh={refresh}>
        <QueryState
          isLoading={examQuery.isLoading || query.isLoading}
          error={examQuery.error ?? query.error}
          onRetry={refresh}
          errorFallback="Sınaq açılmadı."
        />
      </ScreenScroll>
    );
  }

  const done = rows.filter(row => row.status === 'Submitted');
  const average = done.length ? Math.round(done.reduce((sum, row) => sum + row.scorePercent, 0) / done.length) : null;
  const hasAccounts = results.rows.some(row => row.classId === null);
  const groups = [
    { key: ALL, label: 'Hamısı' },
    ...results.classes.map(item => ({ key: item.id, label: item.name })),
    ...(hasAccounts ? [{ key: ACCOUNTS, label: 'Hesabla işləyənlər' }] : []),
  ];

  async function exportExcel() {
    if (!results) return;
    setBusy(true);
    try {
      const label = group === ALL ? '' : ` ${groups.find(item => item.key === group)?.label}`;
      const base64 = await buildExamXlsx(results, rows, `${results.examName}${label} · nəticələr`);
      await shareBase64File(base64, exportFileName(`${results.examName}${label} netice`, '.xlsx'));
    } catch {
      toast('Fayl yaradılmadı.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function removeExam() {
    const count = results?.rows.length ?? 0;
    const text = count ? `${count} nəticə də silinəcək. Geri qaytarmaq olmur.` : 'Geri qaytarmaq olmur.';
    if (!(await confirm('Sınaq silinsin?', text, 'Sil'))) return;
    try {
      await examsApi.remove(id, true);
      client.invalidateQueries({ queryKey: queryKeys.myExams });
      toast('Sınaq silindi.');
      navigation.goBack();
    } catch (err) {
      toast(apiErrorMessage(err, 'Sınaq silinmədi.'), 'error');
    }
  }

  async function removeAttempt(row: ExamResultRow) {
    if (!(await confirm(`${row.name}: nəticə silinsin?`, 'Şagird eyni adla yenidən işləyə biləcək.', 'Sil'))) return;
    try {
      await examsApi.removeClassAttempt(row.id);
      await query.refetch();
    } catch (err) {
      toast(apiErrorMessage(err, 'Silinmədi.'), 'error');
    }
  }

  return (
    <ScreenScroll onRefresh={refresh}>
      <View style={styles.section}>
        <View style={styles.row}>
          <ExamStatusBadge exam={exam} />
        </View>
        <AppText variant="h2">{exam.name}</AppText>
        <AppText variant="small" tone="muted">
          {exam.questionCount} sual · {exam.durationMinutes} dəq · keçid balı {exam.passPercent}%
        </AppText>
        {exam.status === 'Rejected' && exam.rejectionReason ? (
          <AppText tone="danger">Rədd səbəbi: {exam.rejectionReason}</AppText>
        ) : null}
        <View style={styles.row}>
          <Button size="sm" variant="secondary" onPress={() => navigation.navigate('TeacherExamBuilder', { id })}>
            Sınağı düzəlt
          </Button>
          <Button size="sm" variant="secondary" onPress={() => navigation.navigate('TeacherExamBuilder', { copyOf: id })}>
            Nüsxəsini çıxar
          </Button>
          <Button size="sm" variant="danger" disabled={hasAccounts} onPress={removeExam}>
            Sil
          </Button>
        </View>
        {hasAccounts ? (
          <AppText variant="caption" tone="faint">
            Hesabı ilə işləyənlər olduğu üçün sınaq silinmir.
          </AppText>
        ) : null}
      </View>

      {exam.status !== 'Rejected' ? (
        <ExamClasses examId={id} examName={exam.name} classes={results.classes} onChanged={query.refetch} />
      ) : null}

      <View style={styles.between}>
        <AppText variant="h2">Nəticələr</AppText>
        {rows.length > 0 ? (
          <Button size="sm" variant="secondary" icon="microsoft-excel" loading={busy} onPress={exportExcel}>
            Excel
          </Button>
        ) : null}
      </View>

      {results.rows.length === 0 ? (
        <EmptyState title="Hələ heç kim işləməyib" text="Şagirdlər bitirdikcə nəticələr burada görünəcək." />
      ) : (
        <>
          {groups.length > 2 ? (
            <View style={styles.row}>
              {groups.map(item => (
                <Chip key={item.key} active={group === item.key} onPress={() => setGroup(item.key)}>
                  {item.label}
                </Chip>
              ))}
            </View>
          ) : null}
          <View style={styles.stats}>
            <StatCard label="Bitirib" value={`${done.length} / ${rows.length}`} />
            <StatCard label="Orta bal" value={average === null ? '—' : `${average}%`} />
          </View>
          <Button size="sm" variant="ghost" onPress={() => setByName(current => !current)}>
            {byName ? 'Bala görə sırala' : 'Ada görə sırala'}
          </Button>
          <Card padded={false}>
            {rows.map((row, index) => (
              <View key={row.id} style={[styles.result, index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]]}>
                <View style={styles.between}>
                  <View style={styles.flex}>
                    <AppText variant="label" tone="heading">
                      {row.name}
                    </AppText>
                    <AppText variant="small" tone="muted">
                      {row.className ?? 'Hesabla'} · {formatDate(row.startedAt)}
                      {row.status === 'Submitted'
                        ? ` · ${row.correctCount} / ${row.questionCount} düz · ${minutes(row.elapsedSeconds)} dəq`
                        : ''}
                    </AppText>
                  </View>
                  <AppText
                    style={[
                      styles.score,
                      {
                        color:
                          row.status !== 'Submitted' ? app.faint : row.passed ? palette.free.text : palette.danger.text,
                      },
                    ]}
                  >
                    {statusText(row)}
                  </AppText>
                </View>
                <View style={styles.row}>
                  {row.status !== 'InProgress' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onPress={() =>
                        navigation.navigate('TeacherExamAnswers', {
                          id: row.id,
                          kind: row.classId ? 'class' : 'account',
                          name: row.name,
                        })
                      }
                    >
                      Cavablar
                    </Button>
                  ) : null}
                  {row.classId ? (
                    <Button size="sm" variant="ghost" onPress={() => removeAttempt(row)}>
                      Sil
                    </Button>
                  ) : null}
                </View>
              </View>
            ))}
          </Card>
        </>
      )}

      {done.length > 0 ? (
        <Card style={styles.section}>
          <AppText variant="h3">Suallar üzrə</AppText>
          <AppText variant="small" tone="muted">
            Düz cavab verənlərin faizi. Aşağı faiz — mövzunu təkrar edin.
          </AppText>
          {results.questions.map((question, index) => {
            const percent = questionPercent(rows, index, question.correctOptionIndex) ?? 0;
            return (
              <View key={index} style={styles.gap}>
                <View style={styles.between}>
                  <AppText variant="small" numberOfLines={2} style={styles.flex}>
                    {index + 1}. {question.questionText || 'Şəkilli sual'}
                  </AppText>
                  <AppText style={[styles.percent, percent < 50 && { color: palette.danger.text }]}>{percent}%</AppText>
                </View>
                <ProgressBar value={percent} />
              </View>
            );
          })}
        </Card>
      ) : null}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  gap: { gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.md },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  flex: { flex: 1 },
  result: { padding: spacing.lg, gap: spacing.sm },
  score: { fontFamily: fonts.bold, fontSize: 17 },
  percent: { fontFamily: fonts.bold, fontSize: 14 },
});
