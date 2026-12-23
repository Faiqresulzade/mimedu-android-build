import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { certificateDocumentUrl } from '../api';
import { Button } from './ui';
import { downloadFile, openFile } from '../lib/files';
import { toast } from '../lib/toast';
import { spacing } from '../theme';

/** Sertifikat sənədini (PNG/PDF) endirib açır; endpoint publikdir. */
export function CertificateDownloadButtons({ code, showCopy = true }: { code: string; showCopy?: boolean }) {
  const [pending, setPending] = useState<'png' | 'pdf' | null>(null);

  async function download(format: 'png' | 'pdf') {
    setPending(format);
    try {
      const file = await downloadFile(certificateDocumentUrl(code, format), `sertifikat-${code}.${format}`);
      toast(file.savedToDownloads ? 'Sertifikat Downloads/MIMEDU qovluğuna yazıldı.' : 'Sertifikat endirildi.', 'success');
      await openFile(file);
    } catch (error) {
      toast(error instanceof Error && error.message ? error.message : 'Endirmə alınmadı.', 'error');
    } finally {
      setPending(null);
    }
  }

  return (
    <View style={styles.row}>
      <Button variant="secondary" size="sm" icon="image-outline" loading={pending === 'png'} onPress={() => download('png')}>
        PNG endir
      </Button>
      <Button variant="secondary" size="sm" icon="file-pdf-box" loading={pending === 'pdf'} onPress={() => download('pdf')}>
        PDF endir
      </Button>
      {showCopy ? (
        <Button
          variant="ghost"
          size="sm"
          icon="content-copy"
          onPress={() => {
            Clipboard.setString(code);
            toast('Kod kopyalandı.');
          }}
        >
          Kodu kopyala
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
