import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api';
import { MenuList } from '../../components/MenuList';
import { ScreenScroll } from '../../components/ScreenScroll';
import { strings } from '../../lib/strings';
import type { RootStackScreenProps } from '../../navigation/types';

/** Veb `/admin/*` tablarının mobil menyusu. */
export function AdminPanelScreen({ navigation }: RootStackScreenProps<'AdminPanel'>) {
  const t = strings.titles;
  // Gözləyənlərin sayı menyuda göstərilir — keş icmal ekranı ilə paylaşılır.
  const { data, refetch } = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: adminApi.dashboard });

  return (
    <ScreenScroll onRefresh={refetch}>
      <MenuList
        title="İdarəetmə"
        items={[
          {
            key: 'dash',
            label: t.adminDashboard,
            icon: 'view-dashboard-outline',
            onPress: () => navigation.navigate('AdminDashboard'),
          },
          {
            key: 'moderation',
            label: t.adminModeration,
            icon: 'shield-check-outline',
            hint: data ? `${data.content.pendingResources} resurs, ${data.exams.pendingExams} sınaq gözləyir` : undefined,
            onPress: () => navigation.navigate('AdminModeration'),
          },
          {
            key: 'verifications',
            label: t.adminVerifications,
            icon: 'check-decagram',
            hint: data ? `${data.content.pendingVerifications ?? 0} müraciət gözləyir` : undefined,
            onPress: () => navigation.navigate('AdminVerifications'),
          },
          {
            key: 'trainings',
            label: t.adminTrainings,
            icon: 'school-outline',
            onPress: () => navigation.navigate('AdminTrainings'),
          },
          {
            key: 'folders',
            label: t.adminFolders,
            icon: 'folder-outline',
            onPress: () => navigation.navigate('AdminFolders'),
          },
          {
            key: 'users',
            label: t.adminUsers,
            icon: 'account-group-outline',
            onPress: () => navigation.navigate('AdminUsers'),
          },
          { key: 'sales', label: t.adminSales, icon: 'chart-line', onPress: () => navigation.navigate('AdminSales') },
          {
            key: 'payouts',
            label: t.adminPayouts,
            icon: 'cash-multiple',
            onPress: () => navigation.navigate('AdminPayouts'),
          },
          {
            key: 'certs',
            label: t.adminCertificates,
            icon: 'certificate-outline',
            onPress: () => navigation.navigate('AdminCertificates'),
          },
          {
            key: 'ai',
            label: t.adminAiUsage,
            icon: 'creation',
            hint: 'Test yoxlamanın xərci və müəllim limitləri',
            onPress: () => navigation.navigate('AdminAiUsage'),
          },
          {
            key: 'logs',
            label: t.adminLogs,
            icon: 'text-box-search-outline',
            onPress: () => navigation.navigate('AdminLogs'),
          },
        ]}
      />
    </ScreenScroll>
  );
}
