import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { AppText, Button, Card, ErrorNote } from './ui';
import { PupilNote } from './PupilNote';
import { FormInput } from './form/FormInput';
import { useAuth } from '../hooks/useAuth';
import { useServerErrors } from '../hooks/useServerErrors';
import { becomeAuthorSchema, type BecomeAuthorForm } from '../lib/validation';
import { toast } from '../lib/toast';
import { spacing } from '../theme';

const FIELDS = ['subject'] as const;

/**
 * Şagird hesabı resurs yükləyə bilmir (backend `POST /resources`-da 403 verir).
 * Müəllim panelində yükləmə formasının yerinə bu təklif göstərilir.
 */
export function BecomeAuthorPrompt({ forVerification = false }: { forVerification?: boolean }) {
  const { becomeAuthor, isPupil } = useAuth();
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<BecomeAuthorForm>({
    resolver: yupResolver(becomeAuthorSchema),
    defaultValues: { subject: '' },
  });
  const { formError, setFormError, handleServerError } = useServerErrors(setError, FIELDS);

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    try {
      await becomeAuthor({ subject: values.subject?.trim() || undefined });
      toast('Artıq müəllif hesabınız var. Material yükləyə bilərsiniz.', 'success');
    } catch (error) {
      handleServerError(error, 'Keçid alınmadı.');
    }
  });

  // Şagird özünü müəllim edə bilməz (backend 403).
  if (isPupil) {
    return (
      <Card style={styles.card}>
        <AppText variant="h3">Bu bölmə müəllimlər üçündür</AppText>
        <PupilNote />
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <AppText variant="h3">Müəllif ol</AppText>
        <AppText variant="small" tone="muted">
          {forVerification
            ? 'Əvvəlcə müəllif hesabına keçin, sonra diplomunuzu göndərin.'
            : 'Müəllif olduqda Resurs Bankına iş vərəqi, test və təqdimat yükləyə bilərsiniz. Satışın 80%-i sizə hesablanır, ondan vergi tutulur. Mövcud təlimləriniz və sertifikatlarınız olduğu kimi qalır.'}
        </AppText>
      </View>

      <FormInput control={control} name="subject" label="Fənn (istəyə bağlı)" placeholder="Riyaziyyat" />

      <ErrorNote message={formError} />

      <Button loading={isSubmitting} onPress={onSubmit}>
        {isSubmitting ? 'Gözləyin…' : 'Müəllif ol'}
      </Button>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  texts: { gap: spacing.sm },
});
