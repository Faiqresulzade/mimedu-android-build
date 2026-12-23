import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ErrorNote, Input } from './ui';
import { apiErrorMessage } from '../hooks/useApiError';
import { useAuth } from '../hooks/useAuth';
import { spacing } from '../theme';

/** Əlaqə nömrəsi — təlimə yazılanda bir dəfə istənilir, profildə saxlanılır. */
export function PhoneForm({ onSaved, submitLabel = 'Davam et' }: { onSaved?: () => void; submitLabel?: string }) {
  const { user, updatePhone } = useAuth();
  const [phone, setPhone] = useState(user?.phoneNumber ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setError(null);
    if (phone.replace(/\D/g, '').length < 8) {
      setError('Nömrəni tam yazın. Məsələn: 050 123 45 67.');
      return;
    }
    setSaving(true);
    try {
      await updatePhone(phone);
      onSaved?.();
    } catch (err) {
      setError(apiErrorMessage(err, 'Nömrə saxlanmadı.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.form}>
      <Input
        label="Əlaqə nömrəsi"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={25}
        placeholder="050 123 45 67"
        hint="Yalnız aldığınız təlim və ya qovluqla bağlı əlaqə üçündür. Saytda görünmür və başqasına verilmir."
      />
      <ErrorNote message={error} />
      <Button fullWidth loading={saving} onPress={save}>
        {submitLabel}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.md } });
