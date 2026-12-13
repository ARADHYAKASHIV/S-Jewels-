import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import {
  ThemeProvider,
  useTheme,
  resolveInitialTheme,
  THEME_STORAGE_KEY,
} from '../src/components/ThemeProvider';

function ThemeProbe() {
  const { theme, toggleTheme } = useTheme();
  return React.createElement(
    'button',
    { type: 'button', onClick: toggleTheme },
    theme,
  );
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    cleanup();
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('defaults to dark when storage is empty or invalid', () => {
    expect(resolveInitialTheme(null)).toBe('dark');
    expect(resolveInitialTheme('corrupt')).toBe('dark');
    expect(resolveInitialTheme('light')).toBe('light');
  });

  it('toggles theme, updates documentElement.dataset.theme, and persists to localStorage', () => {
    render(
      React.createElement(
        ThemeProvider,
        null,
        React.createElement(ThemeProbe),
      ),
    );

    const button = screen.getByRole('button');
    expect(button.textContent).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    fireEvent.click(button);

    expect(button.textContent).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });
});
