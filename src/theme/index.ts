import { StyleSheet } from 'react-native';
import { DefaultTheme as NavigationLight, type Theme as NavigationTheme } from '@react-navigation/native';
import { MD3LightTheme, configureFonts, type MD3Theme } from 'react-native-paper';
import { lightColors, palette, type AppColors } from './colors';

export { palette, lightColors, type AppColors };

/** Android-də hər çəki ayrıca TTF faylıdır (android/app/src/main/assets/fonts). */
export const fonts = {
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semibold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/** Minimum toxunma sahəsi (accessibility). */
export const HIT_SIZE = 44;

/** Veb `shadow-card`: 0 10px 26px rgba(16,36,61,.11) */
export const shadows = {
  card: {
    shadowColor: palette.brand.navy,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.11,
    shadowRadius: 26,
    elevation: 4,
  },
  toast: {
    shadowColor: palette.brand.navy,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 34,
    elevation: 8,
  },
} as const;

export const typography = {
  h1: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 32 },
  h2: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28 },
  h3: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
} as const;

type PaperVariant = keyof typeof MD3LightTheme.fonts;

/** Hər Paper variantı üçün Inter-in uyğun çəkisi (Android-də fontWeight yox, ayrıca fayl seçilir). */
const variantFonts: Partial<Record<PaperVariant, string>> = {
  displayLarge: fonts.bold,
  displayMedium: fonts.bold,
  displaySmall: fonts.bold,
  headlineLarge: fonts.bold,
  headlineMedium: fonts.bold,
  headlineSmall: fonts.bold,
  titleLarge: fonts.semibold,
  titleMedium: fonts.semibold,
  titleSmall: fonts.semibold,
  labelLarge: fonts.semibold,
  labelMedium: fonts.semibold,
  labelSmall: fonts.medium,
  bodyLarge: fonts.regular,
  bodyMedium: fonts.regular,
  bodySmall: fonts.regular,
};

const paperFonts = configureFonts({
  config: Object.fromEntries(
    Object.entries(variantFonts).map(([variant, fontFamily]) => [
      variant,
      { ...MD3LightTheme.fonts[variant as PaperVariant], fontFamily, fontWeight: 'normal' },
    ]),
  ),
});

export interface AppTheme extends MD3Theme {
  app: AppColors;
}

function buildPaperTheme(colors: AppColors): AppTheme {
  return {
    ...MD3LightTheme,
    roundness: 4,
    fonts: paperFonts,
    colors: {
      ...MD3LightTheme.colors,
      primary: colors.primary,
      onPrimary: colors.onPrimary,
      primaryContainer: palette.online.bg,
      onPrimaryContainer: colors.primaryDark,
      secondary: colors.textSecondary,
      background: colors.background,
      surface: colors.surface,
      surfaceVariant: colors.chipBg,
      onSurface: colors.heading,
      onSurfaceVariant: colors.muted,
      outline: colors.border,
      outlineVariant: colors.borderLight,
      error: colors.dangerText,
      errorContainer: colors.dangerBg,
      elevation: {
        ...MD3LightTheme.colors.elevation,
        level2: colors.surface,
        level3: colors.surface,
      },
    },
    app: colors,
  };
}

export const lightTheme = buildPaperTheme(lightColors);

export const navigationTheme: NavigationTheme = {
  ...NavigationLight,
  colors: {
    ...NavigationLight.colors,
    primary: lightColors.primary,
    background: lightColors.background,
    card: lightColors.surface,
    text: lightColors.heading,
    border: lightColors.border,
    notification: palette.paid.text,
  },
};

/** Siyahı sətirləri arasındakı ayırıcı — rəngi `app.borderLight` ilə ayrıca verilir. */
export const layout = StyleSheet.create({
  dividerTop: { borderTopWidth: 1 },
});
