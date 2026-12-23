import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { AppText, Card, StatCard } from '../../components/ui';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { formatDateTime, formatNumber, formatPrice } from '../../lib/format';
import { layout, fonts, palette, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

/** İki sütunlu kart şəbəkəsi. */
function Grid({ title, items }: { title: string; items: [string, string][] }) {
  const rows: [string, string][][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={styles.section}>
      <AppText variant="h3" accessibilityRole="header">
        {title}
      </AppText>
      {rows.map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map(([label, value]) => (
            <StatCard key={label} label={label} value={value} />
          ))}
        </View>
      ))}
    </View>
  );
}

function ListCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="h3">{title}</AppText>
      <Card padded={false}>{children}</Card>
    </View>
  );
}

export function AdminDashboardScreen() {
  const { app } = useAppTheme();
  const query = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: adminApi.dashboard });
  const data = query.data;

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch} errorFallback="İcmal yüklənmədi.">
        {data ? (
          <>
            <AppText variant="small" tone="muted">
              Son yenilənmə: {formatDateTime(data.generatedAt)}
            </AppText>
            <Grid
              title="Satış"
              items={[
                ['Ümumi satış', formatPrice(data.sales.gmv)],
                ['Komissiya', formatPrice(data.sales.commissionTotal)],
                ['Müəlliflərə', formatPrice(data.sales.authorPayoutTotal)],
                ['Ödənilmiş sifariş', formatNumber(data.sales.paidOrders)],
              ]}
            />
            <Grid
              title="Məzmun"
              items={[
                ['İstifadəçi', formatNumber(data.content.totalUsers)],
                ['Resurs', formatNumber(data.content.totalResources)],
                ['Moderasiyada', formatNumber(data.content.pendingResources)],
                ['Müəllim təsdiqi gözləyir', formatNumber(data.content.pendingVerifications ?? 0)],
                ['Ümumi endirmə', formatNumber(data.content.totalDownloads)],
                ['Təsdiqlənmiş', formatNumber(data.content.approvedResources)],
                ['Rədd edilmiş', formatNumber(data.content.rejectedResources)],
                ['Bloq yazısı', formatNumber(data.content.blogPosts)],
                ['Sertifikat', formatNumber(data.content.issuedCertificates)],
              ]}
            />
            <Grid
              title="Təlimlər"
              items={[
                ['Təlim sayı', formatNumber(data.trainings.totalTrainings)],
                ['Dərs sayı', formatNumber(data.trainings.totalLessons)],
                ['Qeydiyyat', formatNumber(data.trainings.totalEnrollments)],
                ['Tamamlanmış', formatNumber(data.trainings.completedEnrollments)],
                ['Canlı / Onlayn', `${data.trainings.liveTrainings} / ${data.trainings.onlineTrainings}`],
                ['Video', formatNumber(data.trainings.videoTrainings)],
                ['Təlim gəliri', formatPrice(data.trainings.trainingRevenue)],
              ]}
            />
            <Grid
              title="Sınaqlar"
              items={[
                ['Sınaq sayı', formatNumber(data.exams.totalExams)],
                ['Moderasiyada', formatNumber(data.exams.pendingExams)],
                ['Sual sayı', formatNumber(data.exams.totalQuestions)],
                ['Cəhd sayı', formatNumber(data.exams.totalAttempts)],
                ['Davam edən', formatNumber(data.exams.attemptsInProgress)],
                ['Keçən cəhd', formatNumber(data.exams.passedAttempts)],
                ['Orta bal', `${Math.round(data.exams.averageScorePercent)}%`],
                ['Sınaq gəliri', formatPrice(data.exams.examRevenue)],
              ]}
            />
            <Grid
              title="Trafik"
              items={[
                ['Ümumi sorğu', formatNumber(data.traffic.totalRequests)],
                ['Son 24 saat', formatNumber(data.traffic.requestsLast24Hours)],
                ['Xəta faizi', `${data.traffic.errorRatePercent.toFixed(1)}%`],
                ['Orta müddət', `${Math.round(data.traffic.averageDurationMs)} ms`],
                ['4xx', formatNumber(data.traffic.clientErrors)],
                ['5xx (24 saat)', `${data.traffic.serverErrors} (${data.traffic.serverErrorsLast24Hours})`],
              ]}
            />

            {data.topTrainings.length > 0 ? (
              <ListCard title="Ən çox yazılan təlimlər">
                {data.topTrainings.map((item, index) => (
                  <View key={item.trainingId} style={[styles.item, index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]]}>
                    <AppText variant="label" tone="heading" style={styles.flex} numberOfLines={2}>
                      {item.name}
                    </AppText>
                    <View style={styles.right}>
                      <AppText variant="caption" tone="muted">
                        {formatNumber(item.enrollmentCount)} qeydiyyat
                      </AppText>
                      <AppText style={styles.bold}>{formatPrice(item.revenue)}</AppText>
                    </View>
                  </View>
                ))}
              </ListCard>
            ) : null}

            {data.topErrors.length > 0 ? (
              <ListCard title="Ən çox təkrarlanan xətalar">
                {data.topErrors.map((item, index) => (
                  <View
                    key={`${item.method}-${item.path}-${item.statusCode}-${index}`}
                    style={[styles.item, index > 0 && [layout.dividerTop, { borderTopColor: app.borderLight }]]}
                  >
                    <AppText style={[styles.bold, { color: palette.danger.text }]}>{item.statusCode}</AppText>
                    <View style={styles.flex}>
                      <AppText variant="small" numberOfLines={2}>
                        <AppText variant="small" style={styles.bold}>{item.method}</AppText> {item.path}
                      </AppText>
                      <AppText variant="caption" tone="faint">
                        {formatNumber(item.count)} dəfə · {formatDateTime(item.lastOccurredAt)}
                      </AppText>
                    </View>
                  </View>
                ))}
              </ListCard>
            ) : null}
          </>
        ) : null}
      </QueryState>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  flex: { flex: 1, gap: 2 },
  right: { alignItems: 'flex-end' },
  bold: { fontFamily: fonts.bold },
});
