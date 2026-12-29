import type { HomeBannerAdmin, HomeBannerData, SaveHomeBannerPayload } from '@/lib/api';
import { coverFocusFromEntity, coverFocusToPayload, normalizeCoverFocus, type CoverFocus } from '@/lib/cover-focus';

/** Пропорції кадру в редакторі: приблизно банер на 1440px і на телефоні 390px. */
export const BANNER_ASPECT_RATIO = 7 / 3;
export const BANNER_MOBILE_ASPECT_RATIO = 2 / 3;

export const BANNER_LIMITS = { badge: 60, title: 120, description: 300, buttonText: 40, url: 512 } as const;

export interface HomeBannerForm {
  isActive: boolean;
  imageUrl: string;
  focus: CoverFocus;
  /** Порожньо — телефон показує основне зображення з кадром mobileFocus. */
  mobileImageUrl: string;
  mobileFocus: CoverFocus;
  badge: string;
  title: string;
  description: string;
  primaryButtonText: string;
  primaryButtonUrl: string;
  secondaryButtonText: string;
  secondaryButtonUrl: string;
  layout: string;
  textAlign: string;
  mobileTextAlign: string;
  verticalAlign: string;
  textWidth: number;
  titleSize: string;
  mobileTitleSize: string;
  textColor: string;
  textGap: string;
  contentPadding: string;
  desktopHeight: number;
  mobileHeight: number;
  badgeVisible: boolean;
  titleVisible: boolean;
  descriptionVisible: boolean;
  overlayEnabled: boolean;
  overlayOpacity: number;
  overlayDirection: string;
  overlayColor: string;
  backgroundColor: string;
  primaryButtonVisible: boolean;
  secondaryButtonVisible: boolean;
  primaryButtonStyle: string;
  secondaryButtonStyle: string;
  primaryButtonOrder: number;
  secondaryButtonOrder: number;
  primaryButtonNewTab: boolean;
  secondaryButtonNewTab: boolean;
}

export const BANNER_DESIGN_DEFAULTS = {
  layout: 'LEFT', textAlign: 'LEFT', mobileTextAlign: 'CENTER', verticalAlign: 'CENTER',
  textWidth: 620, titleSize: 'MD', mobileTitleSize: 'MD', textColor: 'LIGHT', textGap: 'MD', contentPadding: 'MD',
  desktopHeight: 620, mobileHeight: 600, badgeVisible: true, titleVisible: true, descriptionVisible: true,
  overlayEnabled: true, overlayOpacity: 76, overlayDirection: 'LEFT', overlayColor: 'DARK', backgroundColor: 'DARK',
  primaryButtonVisible: true, secondaryButtonVisible: true, primaryButtonStyle: 'PRIMARY', secondaryButtonStyle: 'OUTLINE',
  primaryButtonOrder: 0, secondaryButtonOrder: 1, primaryButtonNewTab: true, secondaryButtonNewTab: true,
} as const;

export const BANNER_DESIGN_LIMITS = {
  textWidth: { min: 280, max: 900 },
  desktopHeight: { min: 360, max: 900 },
  mobileHeight: { min: 360, max: 860 },
  overlayOpacity: { min: 0, max: 90 },
} as const;

export const BANNER_PREVIEW_WIDTHS = [1440, 1024, 768, 390, 320] as const;

type DesignKey = keyof typeof BANNER_DESIGN_DEFAULTS;

export function bannerDesign(banner: Partial<HomeBannerData> | null | undefined) {
  const design = { ...BANNER_DESIGN_DEFAULTS } as Record<DesignKey, string | number | boolean>;
  for (const key of Object.keys(BANNER_DESIGN_DEFAULTS) as DesignKey[]) {
    const value = banner?.[key];
    if (value !== undefined && value !== null) design[key] = value as string | number | boolean;
  }
  return design as { [K in DesignKey]: (typeof BANNER_DESIGN_DEFAULTS)[K] extends boolean ? boolean : (typeof BANNER_DESIGN_DEFAULTS)[K] extends number ? number : string };
}

export type HomeBannerErrors = Partial<Record<keyof HomeBannerForm, string>>;

/**
 * Внутрішній маршрут (`/games`) або http(s)-URL без облікових даних.
 * Дзеркало backend-валідатора safe-link-url.validator.ts (сервер — джерело істини).
 */
export function isSafeLinkUrl(value: string): boolean {
  if (value.length > BANNER_LIMITS.url) return false;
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

export function mobileFocusFromBanner(
  banner: Pick<HomeBannerData, 'mobileCoverPositionX' | 'mobileCoverPositionY' | 'mobileCoverScale'> | null,
): CoverFocus {
  return normalizeCoverFocus({
    x: banner?.mobileCoverPositionX,
    y: banner?.mobileCoverPositionY,
    scale: banner?.mobileCoverScale,
  });
}

export function homeBannerToForm(banner: HomeBannerAdmin | null): HomeBannerForm {
  return {
    isActive: banner?.isActive ?? false,
    imageUrl: banner?.imageUrl ?? '',
    focus: coverFocusFromEntity(banner),
    mobileImageUrl: banner?.mobileImageUrl ?? '',
    mobileFocus: mobileFocusFromBanner(banner),
    badge: banner?.badge ?? '',
    title: banner?.title ?? '',
    description: banner?.description ?? '',
    primaryButtonText: banner?.primaryButtonText ?? '',
    primaryButtonUrl: banner?.primaryButtonUrl ?? '',
    secondaryButtonText: banner?.secondaryButtonText ?? '',
    secondaryButtonUrl: banner?.secondaryButtonUrl ?? '',
    ...bannerDesign(banner),
  };
}

export function homeBannerToPayload(form: HomeBannerForm): SaveHomeBannerPayload {
  const mobileFocus = normalizeCoverFocus(form.mobileFocus);
  return {
    isActive: form.isActive,
    imageUrl: form.imageUrl,
    ...coverFocusToPayload(form.focus),
    mobileImageUrl: form.mobileImageUrl,
    mobileCoverPositionX: mobileFocus.x,
    mobileCoverPositionY: mobileFocus.y,
    mobileCoverScale: mobileFocus.scale,
    badge: form.badge.trim(),
    title: form.title.trim(),
    description: form.description.trim(),
    primaryButtonText: form.primaryButtonText.trim(),
    primaryButtonUrl: form.primaryButtonUrl.trim(),
    secondaryButtonText: form.secondaryButtonText.trim(),
    secondaryButtonUrl: form.secondaryButtonUrl.trim(),
    ...bannerDesign(form),
  };
}

export function validateHomeBanner(form: HomeBannerForm): HomeBannerErrors {
  const errors: HomeBannerErrors = {};
  const data = homeBannerToPayload(form);

  if (data.isActive && !data.title) errors.title = 'Щоб показати банер, заповніть заголовок';

  for (const name of ['primaryButton', 'secondaryButton'] as const) {
    const text = data[`${name}Text`];
    const url = data[`${name}Url`];
    const visible = form[`${name}Visible`];
    if (url && !isSafeLinkUrl(url)) {
      errors[`${name}Url`] = 'Посилання має починатися з «/» (сторінка сайту) або з http(s)://';
    } else if (visible && data.isActive && text && !url) {
      errors[`${name}Url`] = 'Додайте посилання або приберіть текст кнопки';
    } else if (visible && data.isActive && url && !text) {
      errors[`${name}Text`] = 'Додайте текст або приберіть посилання';
    }
  }
  for (const [key, range] of Object.entries(BANNER_DESIGN_LIMITS) as [keyof typeof BANNER_DESIGN_LIMITS, { min: number; max: number }][]) {
    const value = form[key];
    if (!Number.isInteger(value) || value < range.min || value > range.max) {
      errors[key] = `Має бути ціле число від ${range.min} до ${range.max}`;
    }
  }
  return errors;
}
