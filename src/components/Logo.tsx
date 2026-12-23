import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { palette } from '../theme';

/** Veb `favicon.svg` ilə eyni loqo: mavi kvadrat + ağ "M". */
export function Logo({ size = 48, inverted = false }: { size?: number; inverted?: boolean }) {
  const bg = inverted ? palette.white : palette.brand.blue;
  const fg = inverted ? palette.brand.blue : palette.white;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel="MIMEDU.AZ loqosu">
      <Rect width={48} height={48} rx={12} fill={bg} />
      <Path
        d="M12 33V17.2l12 8 12-8V33"
        stroke={fg}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
