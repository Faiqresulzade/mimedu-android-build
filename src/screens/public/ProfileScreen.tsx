import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Avatar,
  Button,
  Card,
  StatusBadge,
  type StatusTone,
} from '../../components/ui';
import { MenuList, type MenuItem } from '../../components/MenuList';
import { PupilNote } from '../../components/PupilNote';
import { useAuth } from '../../hooks/useAuth';
import { apiErrorMessage } from '../../hooks/useApiError';
import { WEB_ORIGIN } from '../../lib/constants';
import { formatPhone } from '../../lib/format';
import { openUrl } from '../../lib/openLink';
import { toast } from '../../lib/toast';
import { strings } from '../../lib/strings';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { UserRole } from '../../types';
import type { MainTabScreenProps } from '../../navigation/types';

const roleLabels: Record<UserRole, { label: string; tone: StatusTone }> = {
  // Köhnə təlim alan hesab — çoxu müəllimdir; əsl şagird `isPupil` ilə tanınır.
  Student: { label: 'İstifadəçi', tone: 'neutral' },
  Teacher: { label: 'Müəllim', tone: 'info' },
  Admin: { label: 'Admin', tone: 'paid' },
};

export function ProfileScreen({ navigation }: MainTabScreenProps<'Profile'>) {
  const { app } = useAppTheme();
  const { user, isAdmin, isTeacher, isPupil, logout, deleteAccount } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const t = strings.titles;

  const general: MenuItem[] = [
    {
      key: 'verify',
      label: t.certificateVerify,
      icon: 'certificate-outline',
      onPress: () => navigation.navigate('CertificateVerify'),
    },
    {
      key: 'exams',
      label: t.exams,
      icon: 'clipboard-text-outline',
      onPress: () => navigation.navigate('Exams'),
    },
    {
      key: 'prompts',
      label: t.prompts,
      icon: 'lightbulb-on-outline',
      onPress: () => navigation.navigate('Prompts'),
    },
    {
      key: 'about',
      label: t.about,
      icon: 'information-outline',
      onPress: () => navigation.navigate('About'),
    },
    {
      key: 'contact',
      label: t.contact,
      icon: 'phone-outline',
      onPress: () => navigation.navigate('Contact'),
    },
  ];

  const legal: MenuItem[] = [
    { path: '/istifade-sertleri', label: 'İstifadə şərtləri', icon: 'file-document-outline' },
    { path: '/mexfilik', label: 'Məxfilik siyasəti', icon: 'shield-lock-outline' },
  ].map(({ path, label, icon }) => ({
    key: path,
    label,
    icon,
    onPress: () => openUrl(`${WEB_ORIGIN}${path}`),
  }));

  function confirmLogout() {
    Alert.alert('Çıxış', 'Hesabdan çıxmaq istəyirsiniz?', [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: 'Çıxış',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          await logout();
          setLoggingOut(false);
          toast('Çıxış edildi.');
        },
      },
    ]);
  }

  // Google Play tələbi: hesab tətbiqin içindən silinə bilməlidir. İki addımlı təsdiq.
  function confirmDelete() {
    Alert.alert(
      'Hesabı sil',
      'Hesabınız həmişəlik silinəcək: ad, e-poçt, şifrə və səbət məlumatları silinir, bu hesaba bir daha daxil olmaq mümkün olmayacaq. Sifariş və sertifikat qeydləri adsız saxlanılır. Bu əməliyyat geri qaytarılmır.',
      [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: 'Davam et',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Əminsiniz?', 'Hesabı silmək geri qaytarılmır.', [
              { text: strings.common.cancel, style: 'cancel' },
              {
                text: 'Hesabı sil',
                style: 'destructive',
                onPress: async () => {
                  setDeleting(true);
                  try {
                    await deleteAccount();
                    toast('Hesabınız silindi.', 'success');
                  } catch (error) {
                    toast(
                      apiErrorMessage(
                        error,
                        'Hesabı silmək alınmadı. Yenidən cəhd edin.',
                      ),
                      'error',
                    );
                  } finally {
                    setDeleting(false);
                  }
                },
              },
            ]),
        },
      ],
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: app.background }}
      contentContainerStyle={styles.content}
    >
      {user ? (
        <>
          <Card style={styles.userCard}>
            <Avatar name={user.fullName} size="lg" />
            <View style={styles.userTexts}>
              <AppText variant="h3" numberOfLines={2}>
                {user.fullName}
              </AppText>
              <AppText variant="small" tone="muted" numberOfLines={1}>
                {user.email}
              </AppText>
              {user.phoneNumber ? (
                <AppText variant="small" tone="muted">
                  {formatPhone(user.phoneNumber)}
                </AppText>
              ) : null}
              {user.subject ? (
                <AppText variant="small" tone="muted">
                  {user.subject}
                </AppText>
              ) : null}
              <View style={styles.roles}>
                {user.roles.map(role => (
                  <StatusBadge
                    key={role}
                    tone={roleLabels[role]?.tone ?? 'neutral'}
                  >
                    {isPupil ? 'Şagird' : roleLabels[role]?.label ?? role}
                  </StatusBadge>
                ))}
              </View>
            </View>
          </Card>

          <MenuList
            title="Hesabım"
            items={[
              {
                key: 'notifications',
                label: t.notifications,
                icon: 'bell-outline',
                onPress: () => navigation.navigate('Notifications'),
              },
              {
                key: 'myTrainings',
                label: t.myTrainings,
                icon: 'school-outline',
                onPress: () => navigation.navigate('MyTrainings'),
              },
              {
                key: 'myFolders',
                label: t.myFolders,
                icon: 'folder-outline',
                onPress: () => navigation.navigate('MyFolders'),
              },
              {
                key: 'purchased',
                label: t.purchased,
                icon: 'shopping-outline',
                onPress: () => navigation.navigate('Purchased'),
              },
              {
                key: 'orders',
                label: t.orders,
                icon: 'receipt',
                onPress: () => navigation.navigate('Orders'),
              },
              {
                key: 'cart',
                label: t.cart,
                icon: 'cart-outline',
                onPress: () => navigation.navigate('Cart'),
              },
              {
                key: 'certificates',
                label: t.myCertificates,
                icon: 'certificate',
                onPress: () => navigation.navigate('MyCertificates'),
              },
              {
                key: 'password',
                label: t.changePassword,
                icon: 'lock-outline',
                onPress: () => navigation.navigate('ChangePassword'),
              },
            ].filter(item => !isPupil || (item.key !== 'myTrainings' && item.key !== 'myFolders'))}
          />

          {isPupil ? <PupilNote /> : <MenuList
            title="Panellər"
            items={[
              {
                key: 'teacher',
                label: t.teacherPanel,
                icon: 'briefcase-outline',
                hint: isTeacher
                  ? 'Resurslar, sınaqlar, Test yoxlama'
                  : 'Müəllif olub material yükləyin',
                onPress: () => navigation.navigate('TeacherPanel'),
              },
              ...(isAdmin
                ? [
                    {
                      key: 'admin',
                      label: t.adminPanel,
                      icon: 'shield-account-outline',
                      hint: 'İcmal, moderasiya, istifadəçilər',
                      onPress: () => navigation.navigate('AdminPanel'),
                    },
                  ]
                : []),
            ]}
          />}

          <MenuList title="Ümumi" items={isPupil ? general.filter(item => item.key !== 'prompts') : general} />
          <MenuList title="Hüquqi" items={legal} />

          <Button
            variant="danger"
            icon="logout"
            fullWidth
            loading={loggingOut}
            onPress={confirmLogout}
          >
            Çıxış
          </Button>

          {!isAdmin ? (
            <Button
              variant="ghost"
              icon="account-remove-outline"
              fullWidth
              loading={deleting}
              onPress={confirmDelete}
            >
              Hesabı sil
            </Button>
          ) : null}
        </>
      ) : (
        <>
          <Card style={styles.guestCard}>
            <AppText variant="h3">Hesabınıza daxil olun</AppText>
            <AppText variant="small" tone="muted">
              Təlimlərinizə, resurslarınıza və sertifikatlarınıza giriş.
            </AppText>
            <View style={styles.guestActions}>
              <Button onPress={() => navigation.navigate('Login')}>
                Daxil ol
              </Button>
              <Button
                variant="secondary"
                onPress={() => navigation.navigate('Register')}
              >
                Qeydiyyat
              </Button>
            </View>
          </Card>
          <MenuList title="Ümumi" items={general} />
          <MenuList title="Hüquqi" items={legal} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  userCard: { flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' },
  userTexts: { flex: 1, gap: 4 },
  roles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  guestCard: { gap: spacing.sm },
  guestActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});
