import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Modal, Portal } from 'react-native-paper';
import { AppText, Button } from './ui';
import { CertificateDownloadButtons } from './CertificateDownloadButtons';
import { fonts, palette, radius, spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

/** Təlim 100% tamamlananda backend sertifikatı özü yaradır — təbrik pəncərəsi. */
export function CertificateModal({
  code,
  trainingName,
  onClose,
  onOpenCertificates,
}: {
  code: string | null;
  trainingName: string;
  onClose: () => void;
  onOpenCertificates: () => void;
}) {
  const { app } = useAppTheme();

  return (
    <Portal>
      <Modal
        visible={Boolean(code)}
        onDismiss={onClose}
        contentContainerStyle={[styles.modal, { backgroundColor: app.surface }]}
      >
        <View style={styles.body} accessibilityViewIsModal>
          <AppText style={styles.emoji}>🎓</AppText>
          <AppText variant="h2" align="center" accessibilityRole="header">
            Təbrik edirik!
          </AppText>
          <AppText variant="small" align="center">
            «{trainingName}» təlimini tamamladınız. Sertifikatınız hazırdır.
          </AppText>
          <View style={styles.code}>
            <AppText style={styles.codeText} selectable>
              {code}
            </AppText>
          </View>
          {code ? <CertificateDownloadButtons code={code} /> : null}
          <View style={[styles.actions, { borderTopColor: app.borderLight }]}>
            <Button fullWidth onPress={onOpenCertificates}>
              Sertifikatlarıma bax
            </Button>
            <Button fullWidth variant="secondary" onPress={onClose}>
              Bağla
            </Button>
          </View>
        </View>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modal: { margin: spacing.xl, borderRadius: radius.lg, padding: spacing.xl },
  body: { gap: spacing.md, alignItems: 'center' },
  emoji: { fontSize: 40, lineHeight: 48 },
  code: { backgroundColor: palette.free.bg, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  codeText: { fontFamily: fonts.bold, fontSize: 18, color: palette.free.text, letterSpacing: 1 },
  actions: { alignSelf: 'stretch', gap: spacing.sm, borderTopWidth: 1, paddingTop: spacing.md },
});
