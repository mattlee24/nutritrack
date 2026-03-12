/**
 * Light-mode design tokens for auth, onboarding, and main app.
 * Use ThemeColors and cardShadow globally.
 */
export const ThemeColors = {
  background: '#F7F8FC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  primary: '#5B5BD6',
  primaryLight: '#EEEEFF',
  primaryDark: '#4747B8',

  accentGreen: '#12B76A',
  accentGreenLight: '#E8FBF2',
  accentAmber: '#F79009',
  accentAmberLight: '#FFF8EC',
  accentRed: '#F04438',
  accentRedLight: '#FEF3F2',
  accentBlue: '#0EA5E9',
  accentBlueLight: '#F0F9FF',

  textPrimary: '#0F0F1A',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  label: '#374151',

  border: '#E5E7EB',
  borderFocus: '#5B5BD6',

  shadowColor: '#1A1A2E',
} as const;

/** Use on every white card across tabs and auth */
export const cardShadow = {
  shadowColor: '#1A1A2E',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.07,
  shadowRadius: 12,
  elevation: 3,
} as const;

export const Typography = {
  fontDisplay: 'Outfit_700Bold',
  fontSemiBold: 'Outfit_600SemiBold',
  fontMedium: 'Outfit_500Medium',
  fontBody: 'Inter_400Regular',
  fontBodyMedium: 'Inter_500Medium',
} as const;
