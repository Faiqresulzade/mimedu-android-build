import React, { createContext, useCallback, useRef, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { Modal, Portal } from 'react-native-paper';
import { PhoneForm } from '../components/PhoneForm';
import { AppText, Button } from '../components/ui';
import { radius, spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

/** Nömrə soruşur; yazılıb saxlanılsa true, bağlansa false qaytarır. */
export const PhonePromptContext = createContext<() => Promise<boolean>>(() => Promise.resolve(false));

export function PhonePromptProvider({ children }: { children: ReactNode }) {
  const { app } = useAppTheme();
  const [open, setOpen] = useState(false);
  const resolver = useRef<((saved: boolean) => void) | null>(null);

  const ask = useCallback(
    () =>
      new Promise<boolean>(resolve => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOpen(true);
      }),
    [],
  );

  const close = useCallback((saved: boolean) => {
    resolver.current?.(saved);
    resolver.current = null;
    setOpen(false);
  }, []);

  return (
    <PhonePromptContext.Provider value={ask}>
      {children}
      <Portal>
        <Modal
          visible={open}
          onDismiss={() => close(false)}
          contentContainerStyle={[styles.modal, { backgroundColor: app.surface }]}
        >
          <AppText variant="h3" accessibilityRole="header">
            Əlaqə nömrəniz
          </AppText>
          <AppText variant="small">
            Təlim və ya qovluqla bağlı sizinlə əlaqə saxlamağımız üçün nömrənizi yazın. Bir dəfə soruşulur.
          </AppText>
          {open ? <PhoneForm onSaved={() => close(true)} /> : null}
          <Button variant="ghost" fullWidth onPress={() => close(false)}>
            İmtina
          </Button>
        </Modal>
      </Portal>
    </PhonePromptContext.Provider>
  );
}

const styles = StyleSheet.create({
  modal: { margin: spacing.xl, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
});
