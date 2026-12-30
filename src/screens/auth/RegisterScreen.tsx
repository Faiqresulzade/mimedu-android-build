import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { StackActions } from '@react-navigation/native';
import { AppText, Button, Card, ErrorNote } from '../../components/ui';
import { FormInput } from '../../components/form/FormInput';
import { TermsCheckbox } from '../../components/TermsCheckbox';
import { FormScreen } from '../../components/FormScreen';
import { useAuth } from '../../hooks/useAuth';
import { useAuthRedirect } from '../../hooks/useAuthRedirect';
import { useServerErrors } from '../../hooks/useServerErrors';
import { registerSchema, type RegisterForm } from '../../lib/validation';
import { PHONE_HINT } from '../../lib/phone';
import { PASSWORD_MIN_LENGTH } from '../../lib/constants';
import { toast } from '../../lib/toast';
import { fonts, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { AccountType } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

/** Heç biri əvvəlcədən seçilmir — müəllimlər bilmədən şagird kimi qeydiyyatdan keçirdi. */
const ACCOUNT_TYPES: { value: AccountType; title: string; hint: string }[] = [
  {
    value: 'Teacher',
    title: 'Müəlliməm',
    hint: 'Təlimlər və sertifikatlar, Test yoxlama, Resurs Bankı, öz materialını və sınağını yükləmək.',
  },
  {
    value: 'Student',
    title: 'Şagirdəm',
    hint: 'Müəllimlərin hazırladığı sınaqlar, video izahlar və oyunlar.',
  },
];

const FIELDS = [
  'fullName',
  'phone',
  'subject',
  'email',
  'password',
  'confirmPassword',
] as const;

export function RegisterScreen({
  navigation,
  route,
}: RootStackScreenProps<'Register'>) {
  const { register } = useAuth();
  const { app } = useAppTheme();
  const redirect = route.params?.redirect;
  const [acceptTerms, setAcceptTerms] = useState(false);
  const finish = useAuthRedirect(redirect);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { isSubmitting },
  } = useForm<RegisterForm>({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      subject: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });
  const accountType = useWatch({ control, name: 'accountType' });
  const { formError, setFormError, handleServerError } = useServerErrors(
    setError,
    FIELDS,
  );

  const onSubmit = handleSubmit(
    async values => {
      setFormError(null);
      try {
        const user = await register({
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          password: values.password,
          // Fənn yalnız müəllif hesabında mənalıdır.
          subject:
            values.accountType === 'Teacher'
              ? values.subject?.trim() || undefined
              : undefined,
          accountType: values.accountType,
          acceptTerms,
          phone: values.accountType === 'Teacher' ? values.phone?.trim() : undefined,
        });
        toast(`Xoş gəldiniz, ${user.fullName.split(' ')[0]}!`, 'success');
        finish();
      } catch (error) {
        handleServerError(error, 'Qeydiyyat alınmadı.');
      }
    },
    errors => {
      if (errors.accountType)
        setFormError('Müəllim və ya şagird olduğunuzu seçin.');
    },
  );

  return (
    <FormScreen>
      <Card style={styles.card}>
        <View style={styles.header}>
          <AppText variant="h2">Yeni hesab aç</AppText>
          <AppText variant="small" tone="muted">
            Əvvəlcə müəllim və ya şagird olduğunuzu seçin.
          </AppText>
        </View>

        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Siz kimsiniz?"
          style={styles.types}
        >
          <AppText style={[styles.legend, { color: app.textSecondary }]}>
            Siz kimsiniz?
          </AppText>
          {ACCOUNT_TYPES.map(option => {
            const active = accountType === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  setValue('accountType', option.value);
                  setFormError(null);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                accessibilityLabel={`${option.title}. ${option.hint}`}
                style={[
                  styles.type,
                  active
                    ? { borderColor: app.primary, backgroundColor: app.chipBg }
                    : { borderColor: app.border, backgroundColor: app.surface },
                ]}
              >
                <AppText variant="label" tone="heading">
                  {option.title}
                </AppText>
                <AppText variant="small" tone="muted">
                  {option.hint}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <FormInput
          control={control}
          name="fullName"
          label="Ad və soyad"
          placeholder="Nigar Əliyeva"
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
        />

        {accountType === 'Teacher' ? (
          <FormInput
            control={control}
            name="phone"
            label="Əlaqə nömrəsi"
            placeholder="050 123 45 67"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={25}
            hint={PHONE_HINT}
          />
        ) : null}

        {accountType === 'Teacher' ? (
          <FormInput
            control={control}
            name="subject"
            label="Fənn (istəyə bağlı)"
            placeholder="Riyaziyyat"
          />
        ) : null}

        <FormInput
          control={control}
          name="email"
          label="E-poçt"
          placeholder="ad@mimedu.az"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
        />
        <FormInput
          control={control}
          name="password"
          password
          label="Şifrə"
          placeholder="••••••••"
          autoComplete="new-password"
          textContentType="newPassword"
          hint={`Ən azı ${PASSWORD_MIN_LENGTH} simvol, bir rəqəm və bir kiçik hərf.`}
        />
        <FormInput
          control={control}
          name="confirmPassword"
          password
          label="Şifrəni təsdiqlə"
          placeholder="••••••••"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={onSubmit}
        />

        <TermsCheckbox checked={acceptTerms} onChange={setAcceptTerms} />

        <ErrorNote message={formError} />

        <Button
          fullWidth
          disabled={!acceptTerms}
          loading={isSubmitting}
          onPress={onSubmit}
        >
          {isSubmitting ? 'Gözləyin…' : 'Qeydiyyatdan keç'}
        </Button>

        <View style={styles.switchRow}>
          <AppText variant="small" tone="muted">
            Artıq hesabınız var?
          </AppText>
          <Button
            variant="ghost"
            size="sm"
            onPress={() =>
              navigation.dispatch(StackActions.replace('Login', { redirect }))
            }
          >
            Daxil olun
          </Button>
        </View>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  header: { gap: spacing.sm },
  types: { gap: spacing.sm },
  legend: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  type: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 2,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
});
