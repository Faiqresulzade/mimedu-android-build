import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { authApi } from '../../api';
import { AppText, Button, Card, ErrorNote, Input } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useAuth } from '../../hooks/useAuth';
import { SELLER_PHONE_HREF, SUPPORT_EMAIL } from '../../lib/legal';
import { openUrl } from '../../lib/openLink';
import { whatsappLink } from '../../lib/social';
import { spacing } from '../../theme';

/** Unudulmuş şifrə: e-poçt qurulubsa link gedir (saytda açılır), qurulmayıbsa istifadəçi dəstəyə yazır. */
export function ForgotPasswordScreen() {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? '');
  const [result, setResult] = useState<'sent' | 'support' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const message = `Salam! mimedu.az şifrəmi unutmuşam. Hesabımın e-poçtu: ${email.trim()}`;

  async function send() {
    setError(null);
    if (!email.includes('@')) {
      setError('E-poçt düzgün deyil.');
      return;
    }
    setSending(true);
    try {
      const { emailAvailable } = await authApi.forgotPassword(email.trim());
      setResult(emailAvailable ? 'sent' : 'support');
    } catch (err) {
      setError(apiErrorMessage(err, 'Sorğu göndərilmədi. Yenidən cəhd edin.'));
    } finally {
      setSending(false);
    }
  }

  return (
    <FormScreen>
      <Card style={styles.card}>
        {result === null ? (
          <>
            <AppText variant="small" tone="muted">
              Qeydiyyatdan keçdiyiniz e-poçtu yazın.
            </AppText>
            <Input
              label="E-poçt"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              placeholder="ad@gmail.com"
            />
            <ErrorNote message={error} />
            <Button fullWidth loading={sending} onPress={send}>
              {sending ? 'Gözləyin…' : 'Davam et'}
            </Button>
          </>
        ) : result === 'sent' ? (
          <AppText>
            Bu e-poçtla hesab varsa, {email.trim()} ünvanına bərpa linki göndərildi. Link 1 saat işləyir. Məktub
            görünmürsə, «Spam» qovluğuna da baxın.
          </AppText>
        ) : (
          <>
            <AppText>
              Bizə yazın, hesabın sizə aid olduğunu yoxlayıb yeni şifrə təyin etmək üçün link göndərək. Mesaj
              hazırdır, sadəcə göndərin.
            </AppText>
            <Button fullWidth icon="whatsapp" onPress={() => openUrl(whatsappLink(SELLER_PHONE_HREF, message))}>
              WhatsApp-da yaz
            </Button>
            <Button
              fullWidth
              variant="ghost"
              icon="email-outline"
              onPress={() =>
                openUrl(
                  `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Şifrənin bərpası')}&body=${encodeURIComponent(message)}`,
                )
              }
            >
              E-poçtla yaz
            </Button>
          </>
        )}
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.lg } });
