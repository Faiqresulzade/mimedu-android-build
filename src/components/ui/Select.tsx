import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Modal, Portal } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { fonts, HIT_SIZE, radius, spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { AppText } from './AppText';
import { upperAz } from '../../lib/format';

export interface SelectOption<T> {
  value: T;
  label: string;
  /** Qrup başlığı (məs. "Fayl yüklənir" / "Link saxlanılır"). */
  group?: string;
}

interface SelectProps<T> {
  label?: string;
  hint?: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
}

/** Veb `<select>`-in qarşılığı: toxunanda seçimlər siyahısı açılır. */
export function Select<T>({ label, hint, value, options, onChange, placeholder = 'Seçin', disabled }: SelectProps<T>) {
  const { app } = useAppTheme();
  const [open, setOpen] = useState(false);
  const current = options.find(option => option.value === value);

  return (
    <View>
      {label ? <AppText style={[styles.label, { color: app.textSecondary }]}>{label}</AppText> : null}
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? ''}: ${current?.label ?? placeholder}`}
        accessibilityHint="Seçimləri açır"
        style={[
          styles.box,
          { borderColor: app.border, backgroundColor: disabled ? app.chipBg : app.surface },
        ]}
      >
        <AppText style={[styles.value, { color: current ? app.text : app.faint }]} numberOfLines={1}>
          {current?.label ?? placeholder}
        </AppText>
        <Icon name="chevron-down" size={20} color={app.muted} />
      </Pressable>
      {hint ? (
        <AppText variant="caption" tone="faint" style={styles.hint}>
          {hint}
        </AppText>
      ) : null}

      <Portal>
        <Modal
          visible={open}
          onDismiss={() => setOpen(false)}
          contentContainerStyle={[styles.modal, { backgroundColor: app.surface }]}
        >
          {label ? (
            <AppText variant="h3" style={styles.modalTitle} accessibilityRole="header">
              {label}
            </AppText>
          ) : null}
          <FlatList
            data={options}
            keyExtractor={(item, index) => `${String(item.value)}-${index}`}
            renderItem={({ item, index }) => {
              const selected = item.value === value;
              const showGroup = item.group && item.group !== options[index - 1]?.group;
              return (
                <View>
                  {showGroup ? (
                    <AppText variant="caption" tone="faint" style={styles.group}>
                      {upperAz(item.group!)}
                    </AppText>
                  ) : null}
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    style={({ pressed }) => [styles.option, (pressed || selected) && { backgroundColor: app.hoverBg }]}
                  >
                    <AppText style={[styles.flex, selected && { color: app.primary, fontFamily: fonts.semibold }]}>
                      {item.label}
                    </AppText>
                    {selected ? <Icon name="check" size={20} color={app.primary} /> : null}
                  </Pressable>
                </View>
              );
            }}
          />
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, marginBottom: 6 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    minHeight: HIT_SIZE + 4,
    paddingHorizontal: 16,
    gap: spacing.sm,
  },
  value: { flex: 1, fontSize: 15 },
  hint: { marginTop: 6 },
  modal: { margin: spacing.xl, borderRadius: radius.lg, paddingVertical: spacing.md, maxHeight: '75%' },
  modalTitle: { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  group: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.xs, letterSpacing: 0.8 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: spacing.xl, gap: spacing.md },
  flex: { flex: 1 },
});
