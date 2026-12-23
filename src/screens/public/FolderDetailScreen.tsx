import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { foldersApi } from '../../api';
import { AppText, Button, Card, Input, StatusBadge } from '../../components/ui';
import { FolderGate } from '../../components/folders/FolderGate';
import { FolderLibrary } from '../../components/folders/FolderLibrary';
import { Notice } from '../../components/Notice';
import { QueryState } from '../../components/QueryState';
import { ScreenScroll } from '../../components/ScreenScroll';
import { VideoEmbed } from '../../components/VideoEmbed';
import { useAddToCart } from '../../hooks/useAddToCart';
import { apiErrorMessage } from '../../hooks/useApiError';
import { useAuth } from '../../hooks/useAuth';
import { formatDate, formatPhone, formatPrice } from '../../lib/format';
import { openUrl } from '../../lib/openLink';
import { PURCHASE_UNAVAILABLE_TEXT, canGetInApp } from '../../lib/payment';
import { queryKeys } from '../../lib/queryKeys';
import { whatsappLink } from '../../lib/social';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import { useAppTheme } from '../../theme/useAppTheme';
import type { TeacherFolder } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function FolderDetailScreen({ route }: RootStackScreenProps<'FolderDetail'>) {
  const { id } = route.params;
  const { app } = useAppTheme();
  const { user } = useAuth();
  const { add, pendingId } = useAddToCart();
  // Hesab dəyişəndə girişin vəziyyəti də dəyişir.
  const query = useQuery({
    queryKey: [...queryKeys.folder(id), user?.id ?? 'guest'],
    queryFn: () => foldersApi.get(id),
  });
  const folder = query.data;

  if (!folder) {
    return (
      <ScreenScroll onRefresh={query.refetch}>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          errorFallback="Qovluq tapılmadı."
        />
      </ScreenScroll>
    );
  }

  const paused = folder.myAccessUntil && !folder.hasAccess;

  return (
    <ScreenScroll onRefresh={query.refetch}>
      {folder.hasAccess ? <AccessCard key={folder.driveEmail ?? ''} folder={folder} /> : null}
      {folder.hasAccess ? <FolderLibrary folderId={folder.id} /> : null}

      <Card style={styles.card}>
        <StatusBadge tone="info">{folder.subject}</StatusBadge>
        <AppText variant="h1">{folder.name}</AppText>
        <AppText variant="small">{folder.description}</AppText>
      </Card>

      {folder.contents.length > 0 ? (
        <Card style={styles.card}>
          <AppText variant="h3">Qovluqda nə var</AppText>
          {folder.contents.map((line, index) => (
            <View key={index} style={styles.line}>
              <Icon name="folder-outline" size={20} color={app.primary} />
              <AppText variant="small" style={styles.flex}>
                {line}
              </AppText>
            </View>
          ))}
        </Card>
      ) : null}

      <Card style={styles.card}>
        {paused ? (
          <Notice
            tone="danger"
            text={
              new Date(folder.myAccessUntil!) > new Date()
                ? `Girişiniz ${formatDate(folder.myAccessUntil)} tarixinədəkdir, amma yoxlama tamamlanana qədər bağlıdır.`
                : `Girişiniz ${formatDate(folder.myAccessUntil)} tarixində bitib.`
            }
          />
        ) : null}
        <AppText variant="h1">
          {formatPrice(folder.price)}
          <AppText variant="small" tone="muted">
            {' '}
            / {folder.durationDays} günlük giriş
          </AppText>
        </AppText>
        {folder.eligibility !== 'Ok' ? (
          <FolderGate folder={folder} />
        ) : canGetInApp(folder.price) ? (
          <Button
            fullWidth
            variant={folder.hasAccess ? 'secondary' : 'primary'}
            loading={pendingId === folder.id}
            onPress={() => add('Folder', folder.id)}
          >
            {folder.hasAccess ? 'Müddəti uzat' : 'Səbətə əlavə et'}
          </Button>
        ) : folder.hasAccess ? null : (
          <Notice text={PURCHASE_UNAVAILABLE_TEXT} />
        )}
      </Card>

      {/* Drive qaydası yalnız yoxlamadan keçmiş müəllimə görünür. */}
      {folder.eligibility === 'Ok' && folder.guideVideoUrl ? (
        <Card style={styles.card}>
          <AppText variant="h3">Drive qovluğunun istifadə qaydası</AppText>
          <VideoEmbed url={folder.guideVideoUrl} title="Qovluğa qoşulma təlimatı" />
        </Card>
      ) : null}
    </ScreenScroll>
  );
}

/** Girişi olan müəllim: Drive üçün Gmail, Drive linki, WhatsApp qrupu. */
function AccessCard({ folder }: { folder: TeacherFolder }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [editing, setEditing] = useState(folder.driveEmail === null);
  // Qeydiyyat e-poçtu Gmail-dirsə hazır yazılır, müəllim yoxlayıb saxlayır.
  const [email, setEmail] = useState(
    folder.driveEmail ?? (user?.email?.toLowerCase().endsWith('@gmail.com') ? user.email : ''),
  );
  const [saving, setSaving] = useState(false);

  // Köməkçi müəllimi ödəniş edənlərin siyahısı ilə tutuşdura bilsin deyə məlumat hazır yazılır.
  const groupRequest = [
    `Salam! Mən ${user?.fullName ?? ''}. mimedu.az-da «${folder.name}» (${folder.subject}) üçün giriş almışam.`,
    'Məni WhatsApp qrupuna əlavə edin, zəhmət olmasa.',
    `Gmail: ${folder.driveEmail ?? ''}`,
    ...(user?.phoneNumber ? [`Nömrəm: ${formatPhone(user.phoneNumber)}`] : []),
  ].join('\n');

  async function save() {
    setSaving(true);
    try {
      await foldersApi.setDriveEmail(folder.id, email.trim());
      setEditing(false);
      toast('Gmail hesabınız saxlanıldı.', 'success');
      await client.invalidateQueries({ queryKey: queryKeys.folders });
    } catch (err) {
      toast(apiErrorMessage(err, 'Saxlanmadı.'), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card style={styles.card}>
      <AppText variant="h3">{folder.driveEmail ? 'Qovluq sizin üçün açıqdır' : 'Son addım: Gmail hesabınız'}</AppText>
      <AppText variant="small" tone="muted">
        Giriş {formatDate(folder.myAccessUntil)} tarixinədək.
      </AppText>
      {editing ? (
        <>
          <Notice text="Qovluq Google Drive-dadır və yalnız burada yazdığınız hesaba açılacaq. Saytda başqa e-poçtla qeydiyyatdan keçmisinizsə, buraya telefonunuzda və ya kompüterinizdə Google Drive-a daxil olduğunuz Gmail-i yazın." />
          <Input
            label="Gmail hesabınız"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="adiniz@gmail.com"
          />
          <Button fullWidth loading={saving} disabled={!email.trim()} onPress={save}>
            Gmail-i saxla
          </Button>
        </>
      ) : (
        <>
          <AppText variant="small">Drive-a bu hesabla daxil olun: {folder.driveEmail}</AppText>
          {folder.driveUrl ? (
            <Button fullWidth icon="google-drive" onPress={() => openUrl(folder.driveUrl!)}>
              Drive qovluğunu aç
            </Button>
          ) : null}
          {folder.contactPhone ? (
            <Button
              fullWidth
              variant="secondary"
              icon="whatsapp"
              onPress={() => openUrl(whatsappLink(folder.contactPhone!, groupRequest))}
            >
              WhatsApp qrupuna əlavə olun
            </Button>
          ) : null}
          <Button fullWidth variant="ghost" onPress={() => setEditing(true)}>
            Gmail-i dəyiş
          </Button>
          <AppText variant="caption" tone="muted">
            Drive «Giriş lazımdır» yazsa, «Giriş istəyin» düyməsini basın — 1 iş günü ərzində təsdiqləyirik.
          </AppText>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  line: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
