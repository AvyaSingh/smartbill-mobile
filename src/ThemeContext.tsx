import { createContext, useContext } from 'react';

export const darkPalette = {
  canvas: '#07111F',
  surface: '#101D2E',
  surfaceRaised: '#15253A',
  line: '#263A52',
  text: '#F4F7FB',
  muted: '#9FB0C5',
  input: '#0C1828',
};

type ThemeContextValue = {
  isDark: boolean;
  setDarkMode: (enabled: boolean) => void;
};

const ThemeContext = createContext<ThemeContextValue>({ isDark: false, setDarkMode: () => undefined });

export const ThemeProvider = ThemeContext.Provider;
export const useAppTheme = () => useContext(ThemeContext);
