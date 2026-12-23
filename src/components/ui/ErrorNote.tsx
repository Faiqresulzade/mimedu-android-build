import React from 'react';
import { StyleSheet, View } from 'react-native';
import { fonts, radius } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from './AppText';
import { Button } from './Button';

interface ErrorNoteProps {
  message: string | null | undefined;
  /** Verilsə "Yenidən cəhd et" düyməsi göstərilir. */
  onRetry?: () => void;
}

export function ErrorNote({ message, onRetry }: ErrorNoteProps) {
  const { app } = useAppTheme();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={[styles.box, { backgroundColor: app.dangerBg }]}>
      <AppText style={[styles.text, { color: app.dangerText }]}>{message}</AppText>
      {onRetry ? (
        <Button variant="danger" size="sm" icon="refresh" onPress={onRetry}>
          Yenidən cəhd et
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
  text: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
});
