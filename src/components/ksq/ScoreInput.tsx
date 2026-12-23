import React, { useEffect, useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { fonts, radius } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';

interface ScoreInputProps {
  value: number | null;
  max: number;
  onChange: (value: number | null) => void;
  label: string;
  disabled?: boolean;
}

const show = (value: number | null) =>
  value === null ? '' : String(value).replace('.', ',');
const parse = (text: string) => {
  const value = Number(text.replace(',', '.'));
  return text.trim() === '' || !Number.isFinite(value) ? null : value;
};

/** Açıq sualın balı (kəsr də olar). Yazılan mətn ayrıca saxlanır ki, "3," yazanda vergül itməsin. */
export function ScoreInput({
  value,
  max,
  onChange,
  label,
  disabled,
}: ScoreInputProps) {
  const { app } = useAppTheme();
  const [text, setText] = useState(show(value));

  // Bal kənardan dəyişəndə (AI yoxlayanda) sahə yenilənir.
  useEffect(() => {
    setText(current => (parse(current) === value ? current : show(value)));
  }, [value]);

  return (
    <TextInput
      value={text}
      editable={!disabled}
      keyboardType="decimal-pad"
      placeholder={`0–${max}`}
      placeholderTextColor={app.faint}
      accessibilityLabel={label}
      onChangeText={raw => {
        const parsed = parse(raw);
        const next =
          parsed === null ? null : Math.max(0, Math.min(max, parsed));
        setText(parsed === null || parsed === next ? raw : show(next));
        onChange(next);
      }}
      style={[
        styles.input,
        {
          borderColor: app.border,
          color: app.text,
          backgroundColor: disabled ? app.chipBg : app.surface,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    width: 72,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingVertical: 8,
  },
});
