import { useColorScheme } from 'react-native';

const light = {
  bg: '#FFF9F7',
  card: '#FFFFFF',
  text: '#241B1F',
  muted: '#7A6B72',
  border: '#EFE2E0',
  primary: '#C2255C',
  primaryText: '#FFFFFF',
  soft: '#FBE7EE',
  good: '#2B8A3E',
  goodSoft: '#E3F5E8',
  warn: '#C77700',
  warnSoft: '#FFF1D6',
  bad: '#C92A2A',
  badSoft: '#FDE3E3',
  info: '#1971C2',
  infoSoft: '#E3F0FC',
};

const dark: typeof light = {
  bg: '#16111A',
  card: '#221A27',
  text: '#F6EEF2',
  muted: '#B1A1AB',
  border: '#3A2D40',
  primary: '#F06595',
  primaryText: '#1A0F16',
  soft: '#3A2231',
  good: '#69DB7C',
  goodSoft: '#1F3A28',
  warn: '#FFC078',
  warnSoft: '#43341C',
  bad: '#FF8787',
  badSoft: '#432224',
  info: '#74C0FC',
  infoSoft: '#1D3348',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
