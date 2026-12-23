import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AppText } from '../ui';
import { palette, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

export interface StatusLine {
  text: string;
  warn?: boolean;
}
export type AiStatus = { lines: StatusLine[]; busy?: boolean } | null;

/** AI işləyəndə və bitəndə nəticə sətirləri. */
export function StatusLines({ status }: { status: AiStatus }) {
  const { app } = useAppTheme();
  if (!status?.lines.length) return null;
  return (
    <View style={styles.box} accessibilityLiveRegion="polite">
      {status.busy ? (
        <ActivityIndicator
          size="small"
          color={app.primary}
          style={styles.spin}
        />
      ) : null}
      {status.lines.map((line, index) => (
        <AppText
          key={index}
          variant="small"
          style={line.warn ? styles.warn : undefined}
        >
          {line.text}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs },
  spin: { alignSelf: 'flex-start' },
  warn: { color: palette.paid.text },
});
