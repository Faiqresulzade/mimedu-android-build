import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, type TextInput } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { HIT_SIZE } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import { Input, type InputProps } from './Input';

/** Şifrə sahəsi — göz ikonu ilə mətni göstər/gizlət. */
export const PasswordInput = forwardRef<TextInput, Omit<InputProps, 'secureTextEntry' | 'right'>>(
  function PasswordField(props, ref) {
    const { app } = useAppTheme();
    const [visible, setVisible] = useState(false);

    return (
      <Input
        ref={ref}
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
        secureTextEntry={!visible}
        right={
          <Pressable
            onPress={() => setVisible(current => !current)}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Şifrəni gizlət' : 'Şifrəni göstər'}
            accessibilityState={{ selected: visible }}
            style={styles.eye}
          >
            <Icon name={visible ? 'eye-outline' : 'eye-off-outline'} size={20} color={app.faint} />
          </Pressable>
        }
      />
    );
  },
);

const styles = StyleSheet.create({
  eye: { width: HIT_SIZE, height: HIT_SIZE, alignItems: 'center', justifyContent: 'center' },
});
