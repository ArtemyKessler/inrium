import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import BannerCanvas from '@/components/banner/BannerCanvas';
import {
  breakpointForWidth,
  createBannerElement,
  deriveMobileLayouts,
  emptyBannerDocument,
  isSparseBannerDocument,
} from '@/lib/banner-document';

describe('документ банера', () => {
  it('обирає breakpoint за шириною екрана', () => {
    expect(breakpointForWidth(320)).toBe('small');
    expect(breakpointForWidth(375)).toBe('mobile');
    expect(breakpointForWidth(390)).toBe('mobile');
    expect(breakpointForWidth(768)).toBe('tablet');
    expect(breakpointForWidth(1024)).toBe('laptop');
    expect(breakpointForWidth(1440)).toBe('desktop');
  });

  it('мобільна розкладка не змінює desktop', () => {
    const document = emptyBannerDocument('Заголовок');
    document.elements.push(createBannerElement('button', 1));
    const desktop = structuredClone(document.elements[0].layouts.desktop);
    const next = deriveMobileLayouts(document);
    expect(next.elements[0].layouts.desktop).toEqual(desktop);
    expect(next.elements[0].layouts.mobile?.w).toBe(84);
    expect(next.elements[1].layouts.mobile?.y).toBeGreaterThan(next.elements[0].layouts.mobile!.y);
  });

  it('полотно малює текст і кнопку без небезпечного HTML', () => {
    const document = emptyBannerDocument('Текст слайда');
    const html = renderToStaticMarkup(<BannerCanvas document={document} breakpoint="desktop" heading />);
    expect(html).toContain('Текст слайда');
    expect(html).toContain('<h1');
    expect(html).not.toContain('<script');
  });

  it('неповний слайд лише з коротким текстом вважається компактним', () => {
    expect(isSparseBannerDocument(emptyBannerDocument('аивсп'))).toBe(true);
    const rich = emptyBannerDocument('Повний');
    rich.elements.push(createBannerElement('button', 1));
    expect(isSparseBannerDocument(rich)).toBe(false);
  });
});
