import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { AppText, Button, Card, ErrorNote, PasswordInput } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useAuth } from '../../hooks/useAuth';
import { NEW_PASSWORD_HINT, newPasswordProblem } from '../../lib/password';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { RootStackScreenProps } from '../../navigation/types';

function validate(current: string, next: string, confirm: string): string | null {
  if (!current) return 'Hazırkı şifrəni yazın.';
  if (next === current) return 'Yeni şifrə hazırkı şifrədən fərqli olmalıdır.';
  return newPasswordProblem(next, confirm);
}

export function ChangePasswordScreen({ navigation }: RootStackScreenProps<'ChangePassword'>) {
  const { user, changePassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const problem = validate(current, next, confirm);
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      await changePassword({ currentPassword: current, newPassword: next });
      toast('Şifrəniz dəyişdirildi.', 'success');
      navigation.goBack();
    } catch (err) {
      setError(apiErrorMessage(err, 'Şifrəni dəyişmək alınmadı. Yenidən cəhd edin.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormScreen>
      <Card style={styles.card}>
        <AppText variant="small" tone="muted">
          Hesab: {user?.email}. Digər cihazlardakı girişlər bağlanacaq, burada daxil olmuş qalacaqsınız.
        </AppText>
        <PasswordInput label="Hazırkı şifrə" value={current} onChangeText={setCurrent} autoComplete="current-password" />
        <PasswordInput
          label="Yeni şifrə"
          value={next}
          onChangeText={setNext}
          autoComplete="new-password"
          hint={NEW_PASSWORD_HINT}
        />
        <PasswordInput label="Yeni şifrə (təkrar)" value={confirm} onChangeText={setConfirm} autoComplete="new-password" />
        <ErrorNote message={error} />
        <Button fullWidth loading={saving} onPress={save}>
          {saving ? 'Saxlanılır…' : 'Şifrəni dəyiş'}
        </Button>
        <Button variant="ghost" fullWidth onPress={() => navigation.navigate('ForgotPassword')}>
          Hazırkı şifrəni xatırlamıram
        </Button>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.lg } });
