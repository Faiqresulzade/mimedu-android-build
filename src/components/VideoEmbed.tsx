import React, { useMemo } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Button } from './ui';
import { toEmbedUrl } from '../lib/video';
import { radius } from '../theme';
import { useAppTheme } from '../theme/useAppTheme';

/**
 * YouTube/Vimeo embed. YouTube embed-i `https` origin tələb edir (əks halda 153 xətası),
 * ona görə iframe `baseUrl` ilə HTML daxilində açılır. Tanınmayan link — xarici açılır.
 */
export function VideoEmbed({ url, title }: { url: string; title: string }) {
  const { app } = useAppTheme();
  const embed = useMemo(() => toEmbedUrl(url), [url]);

  if (!embed) {
    return (
      <Button variant="ghost" icon="open-in-new" onPress={() => Linking.openURL(url)}>
        {url.includes('drive.google.com') ? 'Videonu Drive-da aç' : 'Linki aç'}
      </Button>
    );
  }

  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%}</style></head>
<body><iframe src="${embed}" title="video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></body></html>`;

  return (
    <View
      style={[styles.frame, { borderColor: app.border }]}
      accessibilityLabel={`Video: ${title}`}
    >
      <WebView
        source={{ html, baseUrl: 'https://mimedu.az' }}
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        // Embed daxilindən çıxan keçidlər (məs. "YouTube-da aç") xarici brauzerdə açılsın.
        onShouldStartLoadWithRequest={request => {
          const isEmbedFrame = request.url === 'about:blank' || request.url.startsWith(embed.split('?')[0]);
          if (request.isTopFrame === false || isEmbedFrame || request.url.startsWith('https://mimedu.az')) {
            return true;
          }
          Linking.openURL(request.url);
          return false;
        }}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  webview: { flex: 1, backgroundColor: '#000' },
});
