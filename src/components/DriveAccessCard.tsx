import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { trainingsApi } from '../api';
import { apiErrorMessage } from '../hooks/useApiError';
import { useAuth } from '../hooks/useAuth';
import { toast } from '../lib/toast';
import { fonts, spacing } from '../theme';
import type { TrainingLessons } from '../types';
import { AppText, Button, Card, Input } from './ui';

/** Videolar Drive-dadır: müəllim Gmail-ini yazır, admin giriş verənə qədər gözləyir (saytdakı ilə eyni). */
export function DriveAccessCard({
  trainingId,
  drive,
  onChange,
}: {
  trainingId: string;
  drive: NonNullable<TrainingLessons['drive']>;
  onChange: (data: TrainingLessons) => void;
}) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(drive.email === null);
  const [email, setEmail] = useState(
    drive.email ?? (user?.email?.toLowerCase().endsWith('@gmail.com') ? user.email : ''),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function save() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Gmail ünvanınızı düzgün yazın.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      onChange(await trainingsApi.setDriveEmail(trainingId, email.trim()));
      setEditing(false);
      toast('Göndərildi. Giriş veriləndə bildiriş alacaqsınız.', 'success');
    } catch (err) {
      setError(apiErrorMessage(err, 'Göndərilmədi. Yenidən cəhd edin.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={styles.card}>
      <AppText variant="h3">
        {editing
          ? 'Videolar üçün Gmail-inizi yazın'
          : drive.granted
          ? 'Videolar sizin üçün açıqdır'
          : 'Giriş gözlənilir'}
      </AppText>
      {editing ? (
        <>
          <AppText variant="small" tone="muted">
            Videolar Google Drive-dadır və yalnız təlimə yazılanlara açılır. Telefonunuzda işlətdiyiniz Gmail-i yazın.
            {drive.granted ? ' Gmail-i dəyişsəniz, giriş yenidən verilməlidir.' : ''}
          </AppText>
          <Input
            label="Gmail"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="nigar@gmail.com"
            error={error}
          />
          <View style={styles.row}>
            <Button size="sm" loading={busy} onPress={save}>
              Göndər
            </Button>
            {drive.email ? (
              <Button size="sm" variant="ghost" onPress={() => setEditing(false)}>
                İmtina
              </Button>
            ) : null}
          </View>
        </>
      ) : (
        <>
          <AppText variant="small">
            {drive.granted ? 'Google-a bu hesabla daxil olun: ' : 'Bu Gmail-ə giriş veriləcək: '}
            <AppText variant="small" tone="heading" style={styles.bold}>
              {drive.email}
            </AppText>
            {drive.granted
              ? '. Başqa hesabla girsəniz, Drive icazə istəyəcək.'
              : '. Giriş veriləndə bildiriş alacaqsınız.'}
          </AppText>
          <View style={styles.row}>
            <Button size="sm" variant="ghost" onPress={() => setEditing(true)}>
              Gmail-i dəyiş
            </Button>
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  bold: { fontFamily: fonts.bold },
});
