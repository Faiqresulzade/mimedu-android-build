import React, { memo, useMemo, useState } from 'react';
import { Platform, StyleSheet, type TextStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { AppText } from './ui';
import { hasMath, renderMathHtml } from '../lib/math';
import { palette } from '../theme';

/** KaTeX CSS/şriftləri tətbiqin içindədir (android/app/src/main/assets/katex) — internet lazım deyil. */
const ASSET_BASE = Platform.OS === 'android' ? 'file:///android_asset/katex/' : '';

const HEIGHT_SCRIPT = `
  (function () {
    function send() {
      window.ReactNativeWebView.postMessage(String(Math.ceil(document.body.getBoundingClientRect().height)));
    }
    window.addEventListener('load', send);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(send);
    setTimeout(send, 300);
  })();
  true;
`;

interface MathTextProps {
  text: string;
  /** Mətnin rəngi/ölçüsü — WebView daxilində də eyni tətbiq olunur. */
  color?: string;
  fontSize?: number;
  bold?: boolean;
  style?: TextStyle;
}

/**
 * Sual mətnlərində `$...$` LaTeX parçalarını render edir. Formula yoxdursa adi `Text`
 * istifadə olunur (WebView yalnız lazım olanda açılır — siyahılarda performans üçün).
 */
export const MathText = memo(function MathTextView({
  text,
  color = palette.brand.ink,
  fontSize = 15,
  bold = false,
  style,
}: MathTextProps) {
  const containsMath = hasMath(text);
  const [height, setHeight] = useState(fontSize * 1.6);

  const html = useMemo(() => {
    if (!containsMath) return '';
    return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="katex.min.css">
<style>
@font-face{font-family:Inter;src:url(file:///android_asset/fonts/Inter-Regular.ttf)}
@font-face{font-family:Inter;font-weight:600;src:url(file:///android_asset/fonts/Inter-SemiBold.ttf)}
html,body{margin:0;padding:0;background:transparent}
body{font-family:Inter,sans-serif;font-size:${fontSize}px;line-height:1.55;color:${color};
font-weight:${bold ? 600 : 400};overflow-wrap:anywhere}
.katex{font-size:1.08em}.katex-display{margin:.4em 0;overflow-x:auto;overflow-y:hidden}
</style></head><body>${renderMathHtml(text)}</body></html>`;
  }, [containsMath, text, color, fontSize, bold]);

  if (!containsMath) {
    return (
      <AppText style={[{ color, fontSize, lineHeight: fontSize * 1.5 }, bold && styles.bold, style]}>
        {text}
      </AppText>
    );
  }

  return (
    <WebView
      source={{ html, baseUrl: ASSET_BASE }}
      originWhitelist={['*']}
      allowFileAccess
      scrollEnabled={false}
      injectedJavaScript={HEIGHT_SCRIPT}
      onMessage={(event: WebViewMessageEvent): void => {
        const next = Number(event.nativeEvent.data);
        if (next > 0 && Math.abs(next - height) > 1) setHeight(next);
      }}
      style={[styles.webview, { height }]}
      // Formula toxunuşu alt elementə (variant düyməsi) ötürülsün.
      pointerEvents="none"
      accessible
      accessibilityLabel={text.replace(/\$/g, '')}
      androidLayerType="software"
    />
  );
});

const styles = StyleSheet.create({
  bold: { fontFamily: 'Inter-SemiBold' },
  webview: { backgroundColor: 'transparent', flexGrow: 0, width: '100%' },
});
