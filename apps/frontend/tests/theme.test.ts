import { describe, expect, it } from 'vitest';
import { parseThemePreference, resolveTheme, THEME_BOOT_SCRIPT, THEME_STORAGE_KEY } from '@/lib/theme';

describe('тема оформлення', () => {
  it('невідоме значення вважає системним', () => {
    expect(parseThemePreference(null)).toBe('system');
    expect(parseThemePreference('neon')).toBe('system');
    expect(parseThemePreference('light')).toBe('light');
  });

  it('ручний вибір не залежить від системи', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('стартовий скрипт читає лише ключ теми', () => {
    expect(THEME_BOOT_SCRIPT).toContain(THEME_STORAGE_KEY);
    expect(THEME_BOOT_SCRIPT).not.toContain('token');
    expect(THEME_STORAGE_KEY).toBe('inrium-theme');
  });
});
