export type Scheme = 'light' | 'dark';
export const palette = {
  light: {
    navy: '#1C1565', yellow: '#F9EC00', bg: '#FFFBE7', surface: '#FFFFFF', surfaceAlt: '#EAE7F8',
    border: '#E7E4F2', text: '#1C1565', textMuted: '#6F6B85', onYellow: '#1C1565', onNavy: '#FFFFFF',
    danger: '#D92D20', success: '#2E9E5B', disabled: '#B9B5CC',
    paleYellow: '#FFF9C4', navDeep: '#1C1565', navIcon: 'rgba(255,255,255,0.62)', scrim: 'rgba(14,10,60,0.45)', yellowSoft: '#FFF3A3', info: '#3558D6',
  },
  dark: {
    navy: '#2A2470', yellow: '#F5D90A', bg: '#16161A', surface: '#202026', surfaceAlt: '#2A2A32',
    border: '#34343E', text: '#F2F1F7', textMuted: '#A6A4B5', onYellow: '#1C1565', onNavy: '#FFFFFF',
    danger: '#FF6B5E', success: '#5FBF86', disabled: '#5A5A66',
    paleYellow: '#16161A', navDeep: '#26226B', navIcon: 'rgba(255,255,255,0.62)', scrim: 'rgba(0,0,0,0.6)', yellowSoft: '#3A3716', info: '#8BA3FF',
  },
} as const;
export type Colors = { [K in keyof typeof palette.light]: string };
export const font = { regular: 'Poppins_400Regular', medium: 'Poppins_500Medium', semi: 'Poppins_600SemiBold', bold: 'Poppins_700Bold' };
export const SPLASH_YELLOW = '#FFD500';
