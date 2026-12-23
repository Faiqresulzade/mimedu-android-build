import React from 'react';
import { StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AppText, Avatar, Card } from './ui';
import { VerifiedBadge } from './VerifiedBadge';
import { spacing } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

/** Detal ekranlarında müəllif kartı — müəllif səhifəsinə keçid. */
export function AuthorLink({
  name,
  subtitle,
  verified,
  onPress,
}: {
  name: string;
  subtitle: string;
  verified?: boolean;
  onPress: () => void;
}) {
  const { app } = useAppTheme();
  return (
    <Card onPress={onPress} accessibilityLabel={`Müəllif: ${name}`} style={styles.card}>
      <Avatar name={name} />
      <View style={styles.texts}>
        <AppText variant="label" tone="heading" numberOfLines={1}>
          {name}
        </AppText>
        <AppText variant="caption" tone="faint">
          {subtitle}
        </AppText>
        {verified ? <VerifiedBadge /> : null}
      </View>
      <Icon name="chevron-right" size={22} color={app.faint} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  texts: { flex: 1, gap: 2 },
});
