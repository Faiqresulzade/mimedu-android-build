import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { typography } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

export type TextVariant = keyof typeof typography;
export type TextTone =
  | 'heading'
  | 'text'
  | 'muted'
  | 'faint'
  | 'primary'
  | 'danger'
  | 'onPrimary';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  align?: TextStyle['textAlign'];
}

/** Bütün mətnlər Inter şrifti ilə; dinamik şrift ölçüsü 1.6x-ə qədər böyüyə bilər. */
export function AppText({
  variant = 'body',
  tone,
  align,
  style,
  maxFontSizeMultiplier = 1.6,
  ...rest
}: AppTextProps) {
  const { app } = useAppTheme();
  const isHeading = variant === 'h1' || variant === 'h2' || variant === 'h3';
  const toneColor: Record<TextTone, string> = {
    heading: app.heading,
    text: app.text,
    muted: app.muted,
    faint: app.faint,
    primary: app.primary,
    danger: app.dangerText,
    onPrimary: app.onPrimary,
  };
  const color = toneColor[tone ?? (isHeading ? 'heading' : 'text')];

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[typography[variant], { color }, align ? { textAlign: align } : null, style]}
      {...rest}
    />
  );
}
