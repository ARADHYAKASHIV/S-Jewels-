'use client';

import React, { createContext, useContext, useEffect, useMemo } from 'react';

export type ThemeMode = 'dark';

export const THEME_STORAGE_KEY = 'sjewell-theme';

export function resolveInitialTheme(_raw: string | null): ThemeMode {
  return 'dark';
}

function applyThemeToDocument(): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.dataset.theme = 'dark';
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', 'dark');
  }
}

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    applyThemeToDocument();
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: 'dark',
      toggleTheme: () => {
        applyThemeToDocument();
      },
    }),
    [],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
