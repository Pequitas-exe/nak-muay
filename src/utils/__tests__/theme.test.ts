import { describe, expect, it } from 'vitest';
import {
  THEME_COLORS,
  THEME_STORAGE_KEY,
  getNextThemeMode,
  parseThemeMode,
  readStoredTheme,
} from '@/utils/theme';

describe('theme helpers', () => {
  it('interpreta valores válidos y usa modo Día (light) por defecto', () => {
    expect(parseThemeMode('dark')).toBe('dark');
    expect(parseThemeMode('light')).toBe('light');
    expect(parseThemeMode(null)).toBe('light');
    expect(parseThemeMode(undefined)).toBe('light');
    expect(parseThemeMode('invalido')).toBe('light');
  });

  it('alterna correctamente entre Día (light) y Noche (dark)', () => {
    expect(getNextThemeMode('light')).toBe('dark');
    expect(getNextThemeMode('dark')).toBe('light');
  });

  it('define colores válidos para theme-color en ambos modos y clave estable', () => {
    expect(THEME_STORAGE_KEY).toBe('nak_muay_theme');
    expect(THEME_COLORS.dark).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(THEME_COLORS.light).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it('devuelve modo Día (light) de forma segura en entorno Node sin window', () => {
    expect(readStoredTheme()).toBe('light');
  });
});
