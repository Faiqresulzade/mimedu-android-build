import React, { useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import { fileUrl } from '../api';
import { radius } from '../theme';

/** Poster kartın enini tutur, hündürlüyü şəklin öz nisbətinə görədir — mətnli poster kəsilmir. */
export function Poster({ path, name }: { path: string; name: string }) {
  const [ratio, setRatio] = useState(4 / 5);
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <Image
      source={{ uri: fileUrl(path) }}
      // Şəkil göstərildiyi ölçüdə açılır — yaddaş və sürüşmə yüngülləşir.
      resizeMethod="resize"
      accessibilityLabel={`${name} — poster`}
      onLoad={event => {
        const { width, height } = event.nativeEvent.source;
        if (width && height) setRatio(width / height);
      }}
      onError={() => setFailed(true)}
      style={[styles.image, { aspectRatio: ratio }]}
    />
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', borderRadius: radius.md },
});
