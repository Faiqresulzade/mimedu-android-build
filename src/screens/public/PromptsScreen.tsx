import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import HapticFeedback from 'react-native-haptic-feedback';
import { AppText, Button, Card } from '../../components/ui';
import { ScreenScroll } from '../../components/ScreenScroll';
import { prompts } from '../../lib/staticContent';
import { radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

/** Kopyalandıqdan sonra düymə mətni 1.8 saniyə "Kopyalandı ✓" qalır. */
const COPIED_DURATION = 1800;

export function PromptsScreen() {
  const { app } = useAppTheme();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function copy(id: string, text: string) {
    Clipboard.setString(text);
    HapticFeedback.trigger('impactLight');
    setCopiedId(id);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopiedId(null), COPIED_DURATION);
  }

  return (
    <ScreenScroll>
      <AppText variant="small" tone="muted">
        Dərs planı, sual dəsti və valideyn rəyi üçün hazır promptlar. Mötərizədəki sahələri öz dərsinizə
        uyğun doldurun.
      </AppText>
      {prompts.map(prompt => (
        <Card key={prompt.id} style={styles.card}>
          <View style={styles.texts}>
            <AppText variant="h3">{prompt.title}</AppText>
            <AppText variant="small" tone="muted">
              {prompt.description}
            </AppText>
          </View>
          <View style={[styles.code, { backgroundColor: app.chipBg }]}>
            <AppText variant="small" selectable>
              {prompt.text}
            </AppText>
          </View>
          <Button
            variant="secondary"
            fullWidth
            icon={copiedId === prompt.id ? 'check' : 'content-copy'}
            onPress={() => copy(prompt.id, prompt.text)}
          >
            {copiedId === prompt.id ? 'Kopyalandı ✓' : 'Promptu kopyala'}
          </Button>
        </Card>
      ))}
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  texts: { gap: 4 },
  code: { borderRadius: radius.md, padding: spacing.lg },
});
