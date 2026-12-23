import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SUBJECTS } from '../lib/constants';
import { subjectSelect } from '../lib/selectOptions';
import { spacing } from '../theme';
import { Input, Select } from './ui';

const OTHER = '__diger';
const options = [...subjectSelect, { value: OTHER, label: 'Digər…' }];

interface Props {
  label: string;
  value: string;
  onChange: (subject: string) => void;
}

/** Məktəb fənləri + «Digər»: siyahıda olmayan fənni müəllim özü yazır. Boş dəyər — hələ seçilməyib. */
export function SubjectSelect({ label, value, onChange }: Props) {
  const known = (SUBJECTS as readonly string[]).includes(value);
  const [other, setOther] = useState(false);
  const showOther = other || (value !== '' && !known);

  return (
    <View style={styles.box}>
      <Select
        label={label}
        value={showOther ? OTHER : value}
        options={options}
        placeholder="Fənni seçin"
        onChange={next => {
          setOther(next === OTHER);
          onChange(next === OTHER ? '' : next);
        }}
      />
      {showOther ? (
        <Input
          accessibilityLabel="Digər fənnin adı"
          value={value}
          maxLength={60}
          onChangeText={onChange}
          placeholder="Fənnin və ya mövzunun adını yazın"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: spacing.md } });
