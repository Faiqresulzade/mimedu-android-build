import React, { useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { examsApi } from '../../api';
import { AppText, Button, Card, PriceBadge, StatusBadge } from '../../components/ui';
import { AuthorLink } from '../../components/AuthorLink';
import { InfoRows } from '../../components/InfoRows';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { useAddToCart } from '../../hooks/useAddToCart';
import { useAuth } from '../../hooks/useAuth';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useLoginRedirect } from '../../hooks/useLoginRedirect';
import { formatNumber, formatPrice } from '../../lib/format';
import { PURCHASE_UNAVAILABLE_TEXT, canGetInApp } from '../../lib/payment';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { fonts, palette, radius, spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

export function ExamDetailScreen({ navigation, route }: RootStackScreenProps<'ExamDetail'>) {
  const { id } = route.params;
  const { isAuthenticated } = useAuth();
  const requireLogin = useLoginRedirect();
  const { add, pendingId } = useAddToCart();
  const [starting, setStarting] = useState(false);

  const query = useQuery({ queryKey: queryKeys.exam(id), queryFn: () => examsApi.get(id) });
  const exam = query.data;

  useLayoutEffect(() => {
    if (exam) navigation.setOptions({ title: exam.name });
  }, [navigation, exam]);

  async function start() {
    if (!isAuthenticated) {
      requireLogin('Sınaq üçün hesaba daxil olun');
      return;
    }
    setStarting(true);
    try {
      // Təkrar çağırmaq təhlükəsizdir — eyni cəhd qayıdır, vaxt sıfırlanmır.
      const run = await examsApi.start(id);
      navigation.navigate('ExamRun', { id, attemptId: run.attemptId });
    } catch (error) {
      toast(apiErrorMessage(error, 'Sınaq başlamadı.'), 'error');
    } finally {
      setStarting(false);
    }
  }

  if (!exam) {
    return (
      <ScreenScroll>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch} errorFallback="Sınaq tapılmadı." />
      </ScreenScroll>
    );
  }

  const attempt = exam.myAttempt;
  const sections = exam.sections.slice().sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <ScreenScroll onRefresh={query.refetch}>
      <View style={styles.badges}>
        <StatusBadge tone="info">{exam.durationMinutes} dəqiqə</StatusBadge>
        <PriceBadge isPaid={exam.isPaid} price={exam.price} />
        {exam.status !== 'Approved' ? (
          <StatusBadge tone={exam.status === 'Pending' ? 'info' : 'danger'}>
            {exam.status === 'Pending' ? 'Moderasiyada' : 'Rədd edilib'}
          </StatusBadge>
        ) : null}
      </View>

      <AppText variant="h1">{exam.name}</AppText>
      {exam.description ? <AppText>{exam.description}</AppText> : null}
      {exam.status === 'Rejected' && exam.rejectionReason ? (
        <Notice tone="danger" text={`Rədd səbəbi: ${exam.rejectionReason}`} />
      ) : null}

      <Card style={styles.card}>
        <InfoRows
          rows={[
            ['Vaxt limiti', `${exam.durationMinutes} dəqiqə`],
            ['Sual sayı', String(exam.questionCount)],
            ['Keçid balı', `${exam.passPercent}%`],
            ['Cəhd sayı', formatNumber(exam.attemptCount)],
          ]}
        />
        <View style={[styles.divider, { borderTopColor: palette.brand.borderLight }]} />
        {attempt && attempt.status !== 'InProgress' ? (
          <>
            <AppText variant="small">
              Bu sınağı vermisiniz — nəticə: <AppText variant="small" style={styles.bold}>{attempt.scorePercent}%</AppText>
            </AppText>
            <Button fullWidth onPress={() => navigation.navigate('ExamResult', { attemptId: attempt.id })}>
              Nəticəyə bax
            </Button>
          </>
        ) : attempt ? (
          <>
            <AppText variant="small">Başlanmış cəhdiniz var — vaxt işləyir.</AppText>
            <Button fullWidth loading={starting} onPress={start}>
              {starting ? 'Açılır…' : 'Davam et'}
            </Button>
          </>
        ) : exam.canAccess ? (
          <>
            <Button fullWidth icon="play" loading={starting} onPress={start}>
              {starting ? 'Başlayır…' : 'Sınağa başla'}
            </Button>
            <AppText variant="caption" tone="faint">
              Başladıqdan sonra sayğac dayanmır. Bir sınaq bir dəfə verilir. Adınızı və
              nəticənizi sınağın müəllifi də görür.
            </AppText>
          </>
        ) : (
          <>
            <AppText variant="h1">{formatPrice(exam.price)}</AppText>
            {canGetInApp(exam.price) ? (
              <Button fullWidth icon="cart-plus" loading={pendingId === id} onPress={() => add('Exam', id)}>
                Səbətə əlavə et
              </Button>
            ) : (
              <Notice text={PURCHASE_UNAVAILABLE_TEXT} />
            )}
          </>
        )}
      </Card>

      <View style={styles.section}>
        <AppText variant="h2" accessibilityRole="header">
          Bölmələr
        </AppText>
        {sections.map((section, index) => (
          <Card key={section.id} style={styles.sectionItem}>
            <View style={styles.number}>
              <AppText style={styles.numberText}>{String(index + 1).padStart(2, '0')}</AppText>
            </View>
            <AppText variant="label" tone="heading" style={styles.flex}>
              {section.subject}
            </AppText>
            <AppText variant="small" tone="muted">
              {section.questionCount} sual
            </AppText>
          </Card>
        ))}
      </View>

      <AuthorLink
        name={exam.authorName}
        subtitle="Sınağın müəllifi"
        onPress={() => navigation.navigate('Author', { id: exam.authorId })}
      />
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: { gap: spacing.md },
  divider: { borderTopWidth: 1 },
  bold: { fontFamily: fonts.bold },
  section: { gap: spacing.md },
  sectionItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, padding: spacing.lg },
  number: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: palette.online.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontFamily: fonts.bold, fontSize: 13, color: palette.brand.blueDark },
  flex: { flex: 1 },
});
