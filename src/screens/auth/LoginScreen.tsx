import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { StackActions } from '@react-navigation/native';
import { AppText, Button, Card, ErrorNote } from '../../components/ui';
import { FormInput } from '../../components/form/FormInput';
import { FormScreen } from '../../components/FormScreen';
import { useAuth } from '../../hooks/useAuth';
import { useAuthRedirect } from '../../hooks/useAuthRedirect';
import { useServerErrors } from '../../hooks/useServerErrors';
import { loginSchema, type LoginForm } from '../../lib/validation';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

const FIELDS = ['email', 'password'] as const;

export function LoginScreen({ navigation, route }: RootStackScreenProps<'Login'>) {
  const { login, isAuthenticated } = useAuth();
  const redirect = route.params?.redirect;
  const finish = useAuthRedirect(redirect);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<LoginForm>({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const { formError, setFormError, handleServerError } = useServerErrors(setError, FIELDS);

  // Artıq daxil olubsa (məs. deep link ilə gəlib) login ekranı lazım deyil.
  useEffect(() => {
    if (isAuthenticated) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = handleSubmit(async values => {
    setFormError(null);
    try {
      const user = await login({ email: values.email.trim(), password: values.password });
      toast(`Xoş gəldiniz, ${user.fullName.split(' ')[0]}!`, 'success');
      finish();
    } catch (error) {
      handleServerError(error, 'Giriş alınmadı.');
    }
  });

  return (
    <FormScreen>
      <Card style={styles.card}>
        <View style={styles.header}>
          <AppText variant="h2">Hesaba daxil ol</AppText>
          <AppText variant="small" tone="muted">
            {route.params?.message ?? 'Təlimlərinizə, resurslarınıza və sertifikatlarınıza giriş.'}
          </AppText>
        </View>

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
          returnKeyType="next"
        />
        <FormInput
          control={control}
          name="password"
          password
          label="Şifrə"
          placeholder="••••••••"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={onSubmit}
        />

        <Button variant="ghost" size="sm" style={styles.forgot} onPress={() => navigation.navigate('ForgotPassword')}>
          Şifrəni unutmusunuz?
        </Button>

        <ErrorNote message={formError} />

        <Button fullWidth loading={isSubmitting} onPress={onSubmit}>
          {isSubmitting ? 'Gözləyin…' : 'Daxil ol'}
        </Button>

        <View style={styles.switchRow}>
          <AppText variant="small" tone="muted">
            Hesabınız yoxdur?
          </AppText>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => navigation.dispatch(StackActions.replace('Register', { redirect }))}
          >
            Qeydiyyatdan keçin
          </Button>
        </View>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  header: { gap: spacing.sm },
  forgot: { alignSelf: 'flex-end' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' },
});
