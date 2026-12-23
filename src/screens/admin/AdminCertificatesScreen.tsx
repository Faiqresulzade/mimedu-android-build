import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { certificatesApi, trainingsApi } from '../../api';
import { AppText, Button, Card, Input, Select } from '../../components/ui';
import { CertificateDownloadButtons } from '../../components/CertificateDownloadButtons';
import { FormScreen } from '../../components/FormScreen';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { apiErrorMessage } from '../../hooks/useApiError';
import { formatDate } from '../../lib/format';
import { queryKeys } from '../../lib/queryKeys';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { Certificate } from '../../types';

/** Əl ilə sertifikat vermə. Bütün sertifikatların siyahısı üçün backend endpoint-i yoxdur. */
export function AdminCertificatesScreen() {
  const trainings = useQuery({ queryKey: queryKeys.trainings, queryFn: trainingsApi.list });
  const [fullName, setFullName] = useState('');
  const [trainingId, setTrainingId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [issued, setIssued] = useState<Certificate[]>([]);

  useEffect(() => {
    if (!trainingId && trainings.data?.length) setTrainingId(trainings.data[0].id);
  }, [trainings.data, trainingId]);

  async function issue() {
    if (fullName.trim().length < 3) {
      toast('Müəllimin e-poçtunu yazın.');
      return;
    }
    setSubmitting(true);
    try {
      const certificate = await certificatesApi.issue(fullName.trim(), trainingId);
      setIssued(current => [certificate, ...current]);
      toast(`Sertifikat verildi: ${certificate.code}`, 'success');
      setFullName('');
    } catch (err) {
      toast(apiErrorMessage(err, 'Sertifikat verilmədi.'), 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormScreen>
      <QueryState isLoading={trainings.isLoading} error={trainings.error} onRetry={trainings.refetch} errorFallback="Təlimlər yüklənmədi.">
        <Card style={styles.card}>
          <AppText variant="h3">Əl ilə sertifikat ver</AppText>
          <AppText variant="small" tone="muted">
            Müəllimin saytdakı e-poçtunu yazın — eyni adlı hesablar qarışmır. Tam adı da yazmaq olar.
          </AppText>
          <Input
            label="Müəllimin saytdakı e-poçtu"
            value={fullName}
            onChangeText={setFullName}
            placeholder="nigar@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Select
            label="Təlim"
            value={trainingId}
            onChange={setTrainingId}
            options={(trainings.data ?? []).map(t => ({ value: t.id, label: t.name }))}
          />
          <Button icon="certificate" loading={submitting} disabled={!trainingId} onPress={issue}>
            {submitting ? 'Verilir…' : 'Sertifikat ver'}
          </Button>
        </Card>
      </QueryState>

      <Notice text="Bütün verilmiş sertifikatların siyahısı backend-də hazır olanda əlavə olunacaq. Aşağıda bu sessiyada verilənlər göstərilir." />

      {issued.map(certificate => (
        <Card key={certificate.id} style={styles.card}>
          <AppText variant="h3" selectable>
            {certificate.code}
          </AppText>
          <AppText variant="small">
            {certificate.holderName} · {certificate.trainingName ?? certificate.description}
          </AppText>
          <AppText variant="caption" tone="faint">
            {formatDate(certificate.issuedAt)}
          </AppText>
          <View>
            <CertificateDownloadButtons code={certificate.code} />
          </View>
        </Card>
      ))}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});
