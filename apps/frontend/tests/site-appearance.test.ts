import { describe, expect, it } from 'vitest';
import { appearanceCssVars, parseSiteAppearance } from '@/lib/site-appearance';

describe('оформлення бічних смуг', () => {
  it('відкидає некоректний колір і невідомий режим зображення', () => {
    expect(parseSiteAppearance({ sideBackgroundColor: 'red', sideBackgroundFit: 'TILE' })).toEqual({
      sideBackgroundColor: '',
      sideBackgroundImageUrl: null,
      sideBackgroundFit: 'COVER',
    });
  });

  it('підставляє зображення й повтор для візерунка', () => {
    const vars = appearanceCssVars({
      sideBackgroundColor: '#112233',
      sideBackgroundImageUrl: '/uploads/images/side.png',
      sideBackgroundFit: 'REPEAT',
    }) as Record<string, string>;
    expect(vars['--side-bg-color']).toBe('#112233');
    expect(vars['--side-bg-image']).toBe('url("/uploads/images/side.png")');
    expect(vars['--side-bg-repeat']).toBe('repeat');
  });
});
