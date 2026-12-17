import { describe, expect, it } from 'vitest';
import {
  THEME_COLORS,
  THEME_STORAGE_KEY,
  getNextThemeMode,
  parseThemeMode,
  readStoredTheme,
} from '@/utils/theme';

describe('theme helpers', () => {
  it('interpreta valores válidos y usa modo oscuro por defecto', () => {
    expect(parseThemeMode('light')).toBe('light');
    expect(parseThemeMode('dark')).toBe('dark');
    expect(parseThemeMode(null)).toBe('dark');
    expect(parseThemeMode(undefined)).toBe('dark');
    expect(parseThemeMode('invalido')).toBe('dark');
  });

  it('alterna correctamente entre Día (light) y Noche (dark)', () => {
    expect(getNextThemeMode('dark')).toBe('light');
    expect(getNextThemeMode('light')).toBe('dark');
  });

  it('define colores válidos para theme-color en ambos modos y clave estable', () => {
    expect(THEME_STORAGE_KEY).toBe('nak_muay_theme');
    expect(THEME_COLORS.dark).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(THEME_COLORS.light).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it('devuelve modo dark de forma segura en entorno Node sin window', () => {
    expect(readStoredTheme()).toBe('dark');
  });
});
