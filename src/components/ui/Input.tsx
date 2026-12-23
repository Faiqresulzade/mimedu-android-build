import React, { forwardRef, useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { fonts, HIT_SIZE, radius } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from './AppText';

export interface InputProps extends TextInputProps {
  label?: string;
  hint?: string;
  /** Sahə altında göstərilən validasiya xətası. */
  error?: string;
  /** Sağ tərəfdə əlavə element (məs. şifrənin göz ikonu). */
  right?: ReactNode;
}

export const Input = forwardRef<TextInput, InputProps>(function InputField(
  { label, hint, error, right, style, onFocus, onBlur, editable = true, ...rest },
  ref,
) {
  const { app } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? app.dangerText : focused ? app.primary : app.border;

  return (
    <View>
      {label ? (
        <AppText style={[styles.label, { color: app.textSecondary }]}>{label}</AppText>
      ) : null}
      <View
        style={[
          styles.box,
          { borderColor, backgroundColor: editable ? app.surface : app.chipBg },
        ]}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={app.faint}
          maxFontSizeMultiplier={1.6}
          editable={editable}
          onFocus={event => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={event => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, { color: app.text }, style]}
          {...rest}
        />
        {right}
      </View>
      {error ? (
        <AppText variant="caption" tone="danger" style={styles.below} accessibilityRole="alert">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="faint" style={styles.below}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, marginBottom: 6 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    minHeight: HIT_SIZE + 4,
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  below: { marginTop: 6 },
});
