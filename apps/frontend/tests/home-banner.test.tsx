import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import HomeBanner, { HomeBannerFallback } from '@/components/HomeBanner';
import type { HomeBannerData } from '@/lib/api';
import {
  homeBannerToForm,
  homeBannerToPayload,
  isSafeLinkUrl,
  validateHomeBanner,
} from '@/lib/home-banner';

const EMPTY: HomeBannerData = {
  imageUrl: null, coverPositionX: 0.5, coverPositionY: 0.5, coverScale: 1,
  mobileImageUrl: null, mobileCoverPositionX: 0.5, mobileCoverPositionY: 0.5, mobileCoverScale: 1,
  badge: null, title: 'Заголовок', description: null,
  primaryButtonText: null, primaryButtonUrl: null, secondaryButtonText: null, secondaryButtonUrl: null,
};
const render = (patch: Partial<HomeBannerData> = {}) =>
  renderToStaticMarkup(<HomeBanner banner={{ ...EMPTY, ...patch }} />);

describe('HomeBanner', () => {
  it('без необовʼязкових полів показує лише заголовок', () => {
    const html = render();
    expect(html).toContain('Заголовок</h1>');
    for (const part of ['badge', 'description', 'buttons', 'overlay']) expect(html).not.toContain(`home-banner__${part}`);
    expect(html).not.toContain('<img');
  });

  it('із зображенням завжди є затемнення', () => {
    const html = render({ imageUrl: 'https://cdn.example/a.png' });
    expect(html).toContain('src="https://cdn.example/a.png"');
    expect(html).toContain('home-banner__overlay');
  });

  it('телефон: окремий кадр основного зображення або окремий файл', () => {
    const one = render({ imageUrl: '/uploads/a.png', coverPositionX: 0.2, mobileCoverPositionX: 0.9 });
    expect(one.match(/src="\/uploads\/a\.png"/g)).toHaveLength(2);
    expect(one).toContain('object-position:20% 50%');
    expect(one).toContain('object-position:90% 50%');
    expect(one).not.toContain('loading=');

    const two = render({ imageUrl: '/uploads/a.png', mobileImageUrl: '/uploads/m.png' });
    expect(two).toContain('src="/uploads/m.png"');
    expect(two.match(/loading="lazy"/g)).toHaveLength(2);
    expect(two).not.toContain('home-banner--plain');
    expect(render({ imageUrl: null })).toContain('home-banner--plain');
  });

  it('друга кнопка зʼявляється лише коли є і текст, і посилання', () => {
    const primary = { primaryButtonText: 'Ігри', primaryButtonUrl: '/games' };
    expect(render(primary)).toContain('href="/games"');
    expect(render(primary)).not.toContain('btn--outline');
    expect(render({ ...primary, secondaryButtonText: 'Ще' })).not.toContain('btn--outline');
    expect(render({ ...primary, secondaryButtonText: 'Ще', secondaryButtonUrl: '/news' })).toContain('btn--outline');
  });

  it('зовнішнє посилання відкривається безпечно, а javascript: не рендериться', () => {
    expect(render({ primaryButtonText: 'X', primaryButtonUrl: 'https://example.com' })).toContain('rel="noopener noreferrer"');
    expect(render({ primaryButtonText: 'X', primaryButtonUrl: 'javascript:alert(1)' })).not.toContain('javascript:');
  });

  it('прихована кнопка і вимкнене затемнення не рендеряться', () => {
    const html = render({ imageUrl: '/uploads/a.png', overlayEnabled: false, primaryButtonText: 'Ігри', primaryButtonUrl: '/games', primaryButtonVisible: false });
    expect(html).not.toContain('home-banner__overlay');
    expect(html).not.toContain('href="/games"');
    expect(render({ layout: 'CENTER', titleSize: 'LG' })).toContain('data-layout="CENTER"');
  });

  it('текст екранується', () => {
    expect(render({ title: '<img src=x onerror=alert(1)>' })).not.toContain('<img');
  });

  it('fallback не містить кнопок і старого тексту', () => {
    const html = renderToStaticMarkup(<HomeBannerFallback />);
    expect(html).toContain('INRIUM</h1>');
    expect(html).not.toContain('<a');
    expect(html).not.toContain('провідник');
  });
});

describe('форма банера', () => {
  const form = { ...homeBannerToForm(null), title: 'Заголовок', isActive: true };

  it('порожня чернетка валідна, активний банер без заголовка — ні', () => {
    expect(validateHomeBanner(homeBannerToForm(null))).toEqual({});
    expect(validateHomeBanner({ ...form, title: '  ' })).toHaveProperty('title');
    expect(validateHomeBanner(form)).toEqual({});
  });

  it('напівзаповнена кнопка — помилка лише для активного банера', () => {
    const half = { ...form, secondaryButtonText: 'Ще' };
    expect(validateHomeBanner(half)).toHaveProperty('secondaryButtonUrl');
    expect(validateHomeBanner({ ...half, isActive: false })).toEqual({});
  });

  it('небезпечне посилання — помилка навіть для вимкненого', () => {
    const bad = { ...form, isActive: false, primaryButtonText: 'X', primaryButtonUrl: 'javascript:alert(1)' };
    expect(validateHomeBanner(bad)).toHaveProperty('primaryButtonUrl');
  });

  it('збережений стан відновлюється у формі без втрат', () => {
    const payload = homeBannerToPayload({ ...form, focus: { x: 0.1, y: 0.9, scale: 2 }, mobileFocus: { x: 0.7, y: 0.3, scale: 1.2 }, badge: ' Новинка ' });
    expect(payload).toMatchObject({ coverPositionX: 0.1, coverPositionY: 0.9, coverScale: 2, badge: 'Новинка' });
    expect(payload).toMatchObject({ mobileCoverPositionX: 0.7, mobileCoverPositionY: 0.3, mobileCoverScale: 1.2 });
    expect(homeBannerToPayload(homeBannerToForm({ ...payload, updatedAt: '' }))).toEqual(payload);
    expect(validateHomeBanner({ ...form, desktopHeight: 200 })).toHaveProperty('desktopHeight');
    expect(validateHomeBanner({ ...form, overlayOpacity: 95 })).toHaveProperty('overlayOpacity');
  });
});

describe('isSafeLinkUrl', () => {
  it.each(['/', '/games?x=1#y', 'https://example.com', 'http://example.com/a'])('приймає %s', (v) => {
    expect(isSafeLinkUrl(v)).toBe(true);
  });
  it.each(['games', '//evil.example', '/\\evil.example', 'data:text/html,x', 'https:evil.example', 'https://u:p@e.com', '/a b'])(
    'відхиляє %s',
    (v) => {
      expect(isSafeLinkUrl(v)).toBe(false);
    },
  );
});
