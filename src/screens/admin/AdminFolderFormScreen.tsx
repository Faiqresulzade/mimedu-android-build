import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { foldersApi } from '../../api';
import { Button, Card, ErrorNote, Input, Spinner, SwitchRow } from '../../components/ui';
import { FormScreen } from '../../components/FormScreen';
import { SubjectSelect } from '../../components/SubjectSelect';
import { apiErrorMessage } from '../../hooks/useApiError';
import { queryKeys } from '../../lib/queryKeys';
import { parseDecimal } from '../../lib/selectOptions';
import { toast } from '../../lib/toast';
import { spacing } from '../../theme';
import type { AdminFolder } from '../../types';
import type { RootStackScreenProps } from '../../navigation/types';

export function AdminFolderFormScreen({ navigation, route }: RootStackScreenProps<'AdminFolderForm'>) {
  const id = route.params?.id;
  const query = useQuery({ queryKey: ['admin', 'folders'], queryFn: foldersApi.all, enabled: Boolean(id) });
  const folder = query.data?.find(item => item.id === id);
  if (id && !folder) return <Spinner />;
  return <FolderForm folder={folder} onDone={() => navigation.goBack()} />;
}

function FolderForm({ folder, onDone }: { folder?: AdminFolder; onDone: () => void }) {
  const client = useQueryClient();
  const [name, setName] = useState(folder?.name ?? '');
  const [subject, setSubject] = useState(folder?.subject ?? '');
  const [description, setDescription] = useState(folder?.description ?? '');
  const [contents, setContents] = useState(folder?.contents.join('\n') ?? '');
  const [price, setPrice] = useState(folder ? String(folder.price) : '');
  const [days, setDays] = useState(String(folder?.durationDays ?? 30));
  const [driveUrl, setDriveUrl] = useState(folder?.driveUrl ?? '');
  const [contactPhone, setContactPhone] = useState(folder?.contactPhone ?? '');
  const [guideVideoUrl, setGuideVideoUrl] = useState(folder?.guideVideoUrl ?? '');
  const [isPublished, setIsPublished] = useState(folder?.isPublished ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setError(null);
    const priceValue = price.trim() === '' ? 0 : parseDecimal(price);
    if (!Number.isFinite(priceValue) || priceValue < 0) return setError('Qiyməti düzgün yazın.');
    const payload = {
      name,
      subject,
      description,
      contents: contents.split('\n'),
      price: priceValue,
      durationDays: Number(days) || 0,
      driveUrl: driveUrl.trim() || null,
      contactPhone: contactPhone.trim() || null,
      guideVideoUrl: guideVideoUrl.trim() || null,
      isPublished,
    };
    setSaving(true);
    try {
      if (folder) await foldersApi.update(folder.id, payload);
      else await foldersApi.create(payload);
      client.invalidateQueries({ queryKey: ['admin', 'folders'] });
      client.invalidateQueries({ queryKey: queryKeys.folders });
      toast('Saxlanıldı.', 'success');
      onDone();
    } catch (err) {
      setError(apiErrorMessage(err, 'Saxlanmadı.'));
      setSaving(false);
    }
  }

  return (
    <FormScreen>
      <Card style={styles.card}>
        <Input label="Ad" value={name} maxLength={200} onChangeText={setName} placeholder="Kimya müəllimi qovluğu" />
        <SubjectSelect label="Fənn" value={subject} onChange={setSubject} />
        <Input label="Təsvir" multiline maxLength={3000} value={description} onChangeText={setDescription} style={styles.area} />
        <Input
          label="Qovluqda nə var"
          multiline
          value={contents}
          onChangeText={setContents}
          style={styles.area}
          placeholder={'İllik planlaşdırma (Word və PDF)\nHazır icmallar'}
          hint="Hər sətirdə bir maddə."
        />
        <Input label="Qiymət (₼)" keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
        <Input label="Müddət (gün)" keyboardType="number-pad" value={days} onChangeText={setDays} />
        <Input
          label="Google Drive qovluğunun linki"
          value={driveUrl}
          onChangeText={setDriveUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://drive.google.com/…"
          hint="Yalnız girişi olan müəllimə görünür. Drive-da «Məhdud» giriş saxlayın ki, link başqasında açılmasın."
        />
        <Input
          label="Qrupa əlavə edən şəxsin WhatsApp nömrəsi"
          keyboardType="phone-pad"
          value={contactPhone}
          onChangeText={setContactPhone}
          placeholder="050 123 45 67"
        />
        <Input
          label="Video təlimat (istəyə bağlı)"
          value={guideVideoUrl}
          onChangeText={setGuideVideoUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="https://youtu.be/…"
        />
        <SwitchRow label="Saytda göstər və sat" value={isPublished} onChange={setIsPublished} />
        <ErrorNote message={error} />
        <Button fullWidth loading={saving} onPress={save}>
          Saxla
        </Button>
      </Card>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  area: { minHeight: 110, textAlignVertical: 'top' },
});
