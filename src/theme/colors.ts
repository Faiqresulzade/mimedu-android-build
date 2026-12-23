/** Veb-in `tailwind.config.js` palitrası — eyni adlarla. */
export const palette = {
  brand: {
    blue: '#014572',
    blueDark: '#01304f',
    navy: '#0d2b45',
    navyDeep: '#0a3556',
    ink: '#26445a',
    slate: '#38566b',
    muted: '#587183',
    faint: '#678092',
    border: '#d3e2e9',
    borderLight: '#e1ebf0',
    borderHover: '#b9d3df',
    bg: '#faf9f5',
    surface: '#ffffff',
    chipBg: '#f3f8fa',
    hoverBg: '#edf5f8',
  },
  live: { bg: '#e7f5f2', text: '#0e7c6b' },
  online: { bg: '#e6f2f7', text: '#01304f' },
  video: { bg: '#f0edfd', text: '#4b3fa8' },
  paid: { bg: '#fdf0e7', text: '#a1532a' },
  free: { bg: '#e7f5f2', text: '#0e7c6b' },
  danger: { bg: '#fdf0e7', text: '#8f4520', border: '#f0d3c0' },
  white: '#ffffff',
} as const;

/**
 * Komponentlər birbaşa `palette`-ə yox, semantik rənglərə baxır —
 * qaranlıq tema sonra yalnız bu obyektin ikinci variantı ilə əlavə olunacaq.
 */
export interface AppColors {
  primary: string;
  primaryDark: string;
  onPrimary: string;
  background: string;
  surface: string;
  heading: string;
  text: string;
  textSecondary: string;
  muted: string;
  faint: string;
  border: string;
  borderLight: string;
  borderHover: string;
  chipBg: string;
  hoverBg: string;
  dangerBg: string;
  dangerText: string;
  dangerBorder: string;
  shadow: string;
}

export const lightColors: AppColors = {
  primary: palette.brand.blue,
  primaryDark: palette.brand.blueDark,
  onPrimary: palette.white,
  background: palette.brand.bg,
  surface: palette.brand.surface,
  heading: palette.brand.navy,
  text: palette.brand.ink,
  textSecondary: palette.brand.slate,
  muted: palette.brand.muted,
  faint: palette.brand.faint,
  border: palette.brand.border,
  borderLight: palette.brand.borderLight,
  borderHover: palette.brand.borderHover,
  chipBg: palette.brand.chipBg,
  hoverBg: palette.brand.hoverBg,
  dangerBg: palette.danger.bg,
  dangerText: palette.danger.text,
  dangerBorder: palette.danger.border,
  shadow: palette.brand.navy,
};
