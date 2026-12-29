import { registerDecorator, ValidationOptions } from 'class-validator';

/**
 * Допустимі посилання для кнопок: внутрішній маршрут (`/games?x=1#y`) або http(s)-URL.
 * Відхиляє javascript:/data:, `//host`, `/\host`, облікові дані в URL, пробіли та керівні символи.
 * Дзеркало для форми — apps/frontend/src/lib/home-banner.ts.
 */
export function isSafeLinkUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  if (value === '') return true; // порожнє значення = «кнопки немає»
  if (value.length > 512) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\s\\]/.test(value)) return false;

  if (value.startsWith('/')) return !value.startsWith('//');
  if (!/^https?:\/\//i.test(value)) return false;

  try {
    const url = new URL(value);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export function IsSafeLinkUrl(options?: ValidationOptions) {
  return (target: object, propertyName: string) => {
    registerDecorator({
      name: 'isSafeLinkUrl',
      target: target.constructor,
      propertyName,
      options: {
        message: 'Посилання має починатися з «/» (сторінка сайту) або з http(s)://',
        ...options,
      },
      validator: { validate: (value: unknown) => isSafeLinkUrl(value) },
    });
  };
}
