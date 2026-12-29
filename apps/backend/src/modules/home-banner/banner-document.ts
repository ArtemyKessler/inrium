import { BadRequestException } from '@nestjs/common';
import { isSafeImageUrl } from '../../common/validators/safe-image-url.validator';
import { isSafeLinkUrl } from '../../common/validators/safe-link-url.validator';

export const BANNER_BREAKPOINTS = ['desktop', 'laptop', 'tablet', 'mobile', 'small'] as const;
export type BannerBreakpoint = (typeof BANNER_BREAKPOINTS)[number];

export const BANNER_CANVAS: Record<BannerBreakpoint, { width: number; height: number }> = {
  desktop: { width: 1440, height: 620 },
  laptop: { width: 1024, height: 560 },
  tablet: { width: 768, height: 520 },
  mobile: { width: 390, height: 600 },
  small: { width: 320, height: 560 },
};

const ELEMENT_TYPES = ['text', 'image', 'button', 'shape'] as const;
const SHAPES = ['rect', 'ellipse'] as const;
const ALIGNS = ['left', 'center', 'right'] as const;
const FONTS = ['Inter', 'inherit'] as const;
const BUTTON_STYLES = ['primary', 'secondary', 'outline'] as const;
const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const BANNER_DOCUMENT_LIMITS = {
  elements: 40,
  text: 500,
  buttonText: 40,
  name: 60,
  fontSize: { min: 10, max: 96 },
  radius: { min: 0, max: 80 },
} as const;

export interface BannerBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BannerElement {
  id: string;
  type: (typeof ELEMENT_TYPES)[number];
  name: string;
  hidden: boolean;
  locked: boolean;
  zIndex: number;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  align?: (typeof ALIGNS)[number];
  lineHeight?: number;
  imageUrl?: string;
  focusX?: number;
  focusY?: number;
  focusScale?: number;
  opacity?: number;
  radius?: number;
  href?: string;
  newTab?: boolean;
  buttonStyle?: (typeof BUTTON_STYLES)[number];
  background?: string;
  shape?: (typeof SHAPES)[number];
  borderColor?: string;
  borderWidth?: number;
  layouts: Partial<Record<BannerBreakpoint, BannerBox>>;
}

export interface BannerDocument {
  documentVersion: 1;
  canvas: Record<BannerBreakpoint, { width: number; height: number }>;
  background: {
    color: string;
    imageUrl: string | null;
    mobileImageUrl: string | null;
    gradientFrom: string | null;
    gradientTo: string | null;
    overlayColor: string;
    overlayOpacity: number;
    focusX: number;
    focusY: number;
    focusScale: number;
    mobileFocusX: number;
    mobileFocusY: number;
    mobileFocusScale: number;
  };
  elements: BannerElement[];
}

function fail(message: string): never {
  throw new BadRequestException(message);
}

function num(value: unknown, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) fail(`${label}: число від ${min} до ${max}`);
  return value;
}

function str(value: unknown, max: number, label: string): string {
  if (typeof value !== 'string' || value.length > max) fail(`${label}: рядок до ${max} символів`);
  return value;
}

function color(value: unknown, label: string): string {
  if (typeof value !== 'string' || !HEX.test(value)) fail(`${label}: колір лише у форматі #RGB або #RRGGBB`);
  return value;
}

function box(value: unknown, label: string): BannerBox {
  if (!value || typeof value !== 'object') fail(`${label}: потрібні координати`);
  const item = value as Record<string, unknown>;
  const next = {
    x: num(item.x, 0, 100, `${label}.x`),
    y: num(item.y, 0, 100, `${label}.y`),
    w: num(item.w, 1, 100, `${label}.w`),
    h: num(item.h, 1, 100, `${label}.h`),
  };
  if (next.x + next.w > 100.01 || next.y + next.h > 100.01) fail(`${label}: елемент виходить за межі полотна`);
  return next;
}

export function validateBannerDocument(input: unknown): BannerDocument {
  if (!input || typeof input !== 'object') fail('Документ банера відсутній');
  const raw = input as Record<string, unknown>;
  if (raw.documentVersion !== 1) fail('Підтримується лише documentVersion 1');
  if (!raw.canvas || typeof raw.canvas !== 'object') fail('Немає полотна');
  if (!raw.background || typeof raw.background !== 'object') fail('Немає тла');
  if (!Array.isArray(raw.elements)) fail('Немає списку елементів');
  if (raw.elements.length > BANNER_DOCUMENT_LIMITS.elements) fail(`Не більше ${BANNER_DOCUMENT_LIMITS.elements} елементів`);

  const canvas = {} as BannerDocument['canvas'];
  for (const key of BANNER_BREAKPOINTS) {
    const item = (raw.canvas as Record<string, unknown>)[key] as Record<string, unknown> | undefined;
    if (!item) fail(`Немає полотна ${key}`);
    canvas[key] = {
      width: num(item.width, 280, 1920, `${key}.width`),
      height: num(item.height, 240, 1200, `${key}.height`),
    };
  }

  const bg = raw.background as Record<string, unknown>;
  const imageUrl = bg.imageUrl == null || bg.imageUrl === '' ? null : str(bg.imageUrl, 512, 'background.imageUrl');
  const mobileImageUrl = bg.mobileImageUrl == null || bg.mobileImageUrl === '' ? null : str(bg.mobileImageUrl, 512, 'background.mobileImageUrl');
  if (imageUrl && !isSafeImageUrl(imageUrl)) fail('Небезпечне зображення тла');
  if (mobileImageUrl && !isSafeImageUrl(mobileImageUrl)) fail('Небезпечне мобільне зображення тла');

  const background: BannerDocument['background'] = {
    color: color(bg.color, 'background.color'),
    imageUrl,
    mobileImageUrl,
    gradientFrom: bg.gradientFrom == null || bg.gradientFrom === '' ? null : color(bg.gradientFrom, 'gradientFrom'),
    gradientTo: bg.gradientTo == null || bg.gradientTo === '' ? null : color(bg.gradientTo, 'gradientTo'),
    overlayColor: color(bg.overlayColor, 'overlayColor'),
    overlayOpacity: num(bg.overlayOpacity, 0, 90, 'overlayOpacity'),
    focusX: num(bg.focusX, 0, 1, 'focusX'),
    focusY: num(bg.focusY, 0, 1, 'focusY'),
    focusScale: num(bg.focusScale, 1, 3, 'focusScale'),
    mobileFocusX: num(bg.mobileFocusX, 0, 1, 'mobileFocusX'),
    mobileFocusY: num(bg.mobileFocusY, 0, 1, 'mobileFocusY'),
    mobileFocusScale: num(bg.mobileFocusScale, 1, 3, 'mobileFocusScale'),
  };

  const ids = new Set<string>();
  const elements = raw.elements.map((item, index) => validateElement(item, index, ids));
  return { documentVersion: 1, canvas, background, elements };
}

function validateElement(input: unknown, index: number, ids: Set<string>): BannerElement {
  if (!input || typeof input !== 'object') fail(`Елемент ${index} пошкоджений`);
  const raw = input as Record<string, unknown>;
  const id = str(raw.id, 64, `elements[${index}].id`);
  if (!/^[A-Za-z0-9_-]+$/.test(id) || ids.has(id)) fail(`Некоректний або повторний id елемента`);
  ids.add(id);
  if (!ELEMENT_TYPES.includes(raw.type as (typeof ELEMENT_TYPES)[number])) fail(`Невідомий тип елемента`);
  if (!raw.layouts || typeof raw.layouts !== 'object') fail(`Немає розкладки елемента ${id}`);

  const layouts: BannerElement['layouts'] = {};
  for (const key of BANNER_BREAKPOINTS) {
    const value = (raw.layouts as Record<string, unknown>)[key];
    if (value !== undefined) layouts[key] = box(value, `${id}.${key}`);
  }
  if (!layouts.desktop || !layouts.mobile) fail(`Елемент ${id} потребує desktop і mobile розкладку`);

  const element: BannerElement = {
    id,
    type: raw.type as BannerElement['type'],
    name: str(raw.name ?? raw.type, BANNER_DOCUMENT_LIMITS.name, `${id}.name`),
    hidden: Boolean(raw.hidden),
    locked: Boolean(raw.locked),
    zIndex: num(raw.zIndex, 0, 100, `${id}.zIndex`),
    layouts,
  };

  if (element.type === 'text' || element.type === 'button') {
    element.text = str(raw.text ?? '', element.type === 'button' ? BANNER_DOCUMENT_LIMITS.buttonText : BANNER_DOCUMENT_LIMITS.text, `${id}.text`);
    element.fontFamily = FONTS.includes(raw.fontFamily as (typeof FONTS)[number]) ? (raw.fontFamily as string) : 'Inter';
    element.fontSize = num(raw.fontSize ?? 24, BANNER_DOCUMENT_LIMITS.fontSize.min, BANNER_DOCUMENT_LIMITS.fontSize.max, `${id}.fontSize`);
    element.fontWeight = num(raw.fontWeight ?? 700, 400, 800, `${id}.fontWeight`);
    element.color = color(raw.color ?? '#f9f9f9', `${id}.color`);
    element.align = ALIGNS.includes(raw.align as (typeof ALIGNS)[number]) ? (raw.align as BannerElement['align']) : 'left';
    element.lineHeight = num(raw.lineHeight ?? 1.2, 1, 2, `${id}.lineHeight`);
  }
  if (element.type === 'button') {
    const href = str(raw.href ?? '', 512, `${id}.href`);
    if (href && !isSafeLinkUrl(href)) fail(`Небезпечне посилання кнопки`);
    element.href = href;
    element.newTab = Boolean(raw.newTab);
    element.buttonStyle = BUTTON_STYLES.includes(raw.buttonStyle as (typeof BUTTON_STYLES)[number]) ? (raw.buttonStyle as BannerElement['buttonStyle']) : 'primary';
    element.background = color(raw.background ?? '#ffda55', `${id}.background`);
    element.radius = num(raw.radius ?? 10, 0, 80, `${id}.radius`);
  }
  if (element.type === 'image') {
    const imageUrl = str(raw.imageUrl ?? '', 512, `${id}.imageUrl`);
    if (imageUrl && !isSafeImageUrl(imageUrl)) fail('Небезпечне зображення елемента');
    element.imageUrl = imageUrl;
    element.focusX = num(raw.focusX ?? 0.5, 0, 1, `${id}.focusX`);
    element.focusY = num(raw.focusY ?? 0.5, 0, 1, `${id}.focusY`);
    element.focusScale = num(raw.focusScale ?? 1, 1, 3, `${id}.focusScale`);
    element.opacity = num(raw.opacity ?? 1, 0, 1, `${id}.opacity`);
    element.radius = num(raw.radius ?? 0, 0, 80, `${id}.radius`);
  }
  if (element.type === 'shape') {
    element.shape = SHAPES.includes(raw.shape as (typeof SHAPES)[number]) ? (raw.shape as BannerElement['shape']) : 'rect';
    element.background = color(raw.background ?? '#ffda55', `${id}.background`);
    element.opacity = num(raw.opacity ?? 1, 0, 1, `${id}.opacity`);
    element.radius = num(raw.radius ?? 0, 0, 80, `${id}.radius`);
    element.borderColor = color(raw.borderColor ?? '#ffda55', `${id}.borderColor`);
    element.borderWidth = num(raw.borderWidth ?? 0, 0, 12, `${id}.borderWidth`);
  }
  return element;
}

function layoutPair(desktop: BannerBox, mobile: BannerBox): BannerElement['layouts'] {
  return { desktop, laptop: desktop, tablet: desktop, mobile, small: mobile };
}

/** Переносить старий singleton-банер у документ конструктора без втрати текстів і зображень. */
export function legacyBannerToDocument(banner: {
  imageUrl: string | null;
  coverPositionX: number;
  coverPositionY: number;
  coverScale: number;
  mobileImageUrl: string | null;
  mobileCoverPositionX: number;
  mobileCoverPositionY: number;
  mobileCoverScale: number;
  badge: string | null;
  title: string;
  description: string | null;
  primaryButtonText: string | null;
  primaryButtonUrl: string | null;
  secondaryButtonText: string | null;
  secondaryButtonUrl: string | null;
  desktopHeight?: number;
  mobileHeight?: number;
  overlayEnabled?: boolean;
  overlayOpacity?: number;
  badgeVisible?: boolean;
  titleVisible?: boolean;
  descriptionVisible?: boolean;
  primaryButtonVisible?: boolean;
  secondaryButtonVisible?: boolean;
  textColor?: string;
  textAlign?: string;
  mobileTextAlign?: string;
}): BannerDocument {
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const textColor = banner.textColor === 'DARK' ? '#111111' : banner.textColor === 'ACCENT' ? '#ffda55' : '#f9f9f9';
  const desktopAlign = banner.textAlign === 'CENTER' ? 'center' : banner.textAlign === 'RIGHT' ? 'right' : 'left';
  const elements: BannerElement[] = [];
  let z = 1;
  if (banner.badge) {
    elements.push({
      id: 'legacy-badge', type: 'text', name: 'Бейдж', hidden: banner.badgeVisible === false, locked: false, zIndex: z++,
      text: banner.badge.slice(0, 500), fontFamily: 'Inter', fontSize: 20, fontWeight: 700, color: textColor, align: desktopAlign, lineHeight: 1.3,
      layouts: layoutPair({ x: 8, y: 28, w: 40, h: 10 }, { x: 8, y: 28, w: 84, h: 10 }),
    });
  }
  elements.push({
    id: 'legacy-title', type: 'text', name: 'Заголовок', hidden: banner.titleVisible === false, locked: false, zIndex: z++,
    text: (banner.title || 'Банер').slice(0, 500), fontFamily: 'Inter', fontSize: 42, fontWeight: 800, color: textColor, align: desktopAlign, lineHeight: 1.2,
    layouts: layoutPair({ x: 8, y: 38, w: 42, h: 22 }, { x: 8, y: 36, w: 84, h: 20 }),
  });
  if (banner.description) {
    elements.push({
      id: 'legacy-description', type: 'text', name: 'Опис', hidden: banner.descriptionVisible === false, locked: false, zIndex: z++,
      text: banner.description.slice(0, 500), fontFamily: 'Inter', fontSize: 18, fontWeight: 500, color: textColor, align: desktopAlign, lineHeight: 1.45,
      layouts: layoutPair({ x: 8, y: 62, w: 40, h: 14 }, { x: 8, y: 58, w: 84, h: 16 }),
    });
  }
  if (banner.primaryButtonText && banner.primaryButtonUrl && isSafeLinkUrl(banner.primaryButtonUrl)) {
    elements.push({
      id: 'legacy-primary', type: 'button', name: 'Кнопка 1', hidden: banner.primaryButtonVisible === false, locked: false, zIndex: z++,
      text: banner.primaryButtonText.slice(0, 40), href: banner.primaryButtonUrl, newTab: true, buttonStyle: 'primary',
      fontFamily: 'Inter', fontSize: 16, fontWeight: 700, color: '#0a0a0a', align: 'center', lineHeight: 1.2,
      background: '#ffda55', radius: 10,
      layouts: layoutPair({ x: 8, y: 78, w: 18, h: 10 }, { x: 8, y: 78, w: 84, h: 10 }),
    });
  }
  if (banner.secondaryButtonText && banner.secondaryButtonUrl && isSafeLinkUrl(banner.secondaryButtonUrl)) {
    elements.push({
      id: 'legacy-secondary', type: 'button', name: 'Кнопка 2', hidden: banner.secondaryButtonVisible === false, locked: false, zIndex: z++,
      text: banner.secondaryButtonText.slice(0, 40), href: banner.secondaryButtonUrl, newTab: true, buttonStyle: 'outline',
      fontFamily: 'Inter', fontSize: 16, fontWeight: 700, color: '#f9f9f9', align: 'center', lineHeight: 1.2,
      background: '#0a0a0a', radius: 10,
      layouts: layoutPair({ x: 28, y: 78, w: 18, h: 10 }, { x: 8, y: 89, w: 84, h: 9 }),
    });
  }

  const canvas = structuredClone(BANNER_CANVAS);
  if (banner.desktopHeight) canvas.desktop.height = clamp(banner.desktopHeight, 240, 1200);
  if (banner.mobileHeight) {
    canvas.mobile.height = clamp(banner.mobileHeight, 240, 1200);
    canvas.small.height = clamp(banner.mobileHeight, 240, 1200);
  }

  const overlay = banner.overlayEnabled === false ? 0 : clamp(banner.overlayOpacity ?? (banner.imageUrl ? 55 : 0), 0, 90);

  return validateBannerDocument({
    documentVersion: 1,
    canvas,
    background: {
      color: '#0a0a0a',
      imageUrl: banner.imageUrl && isSafeImageUrl(banner.imageUrl) ? banner.imageUrl : null,
      mobileImageUrl: banner.mobileImageUrl && isSafeImageUrl(banner.mobileImageUrl) ? banner.mobileImageUrl : null,
      gradientFrom: null,
      gradientTo: null,
      overlayColor: '#0a0a0a',
      overlayOpacity: overlay,
      focusX: clamp(banner.coverPositionX, 0, 1),
      focusY: clamp(banner.coverPositionY, 0, 1),
      focusScale: clamp(banner.coverScale, 1, 3),
      mobileFocusX: clamp(banner.mobileCoverPositionX, 0, 1),
      mobileFocusY: clamp(banner.mobileCoverPositionY, 0, 1),
      mobileFocusScale: clamp(banner.mobileCoverScale, 1, 3),
    },
    elements,
  });
}

export function emptyBannerDocument(title = 'Новий банер'): BannerDocument {
  return legacyBannerToDocument({
    imageUrl: null, coverPositionX: 0.5, coverPositionY: 0.5, coverScale: 1,
    mobileImageUrl: null, mobileCoverPositionX: 0.5, mobileCoverPositionY: 0.5, mobileCoverScale: 1,
    badge: null, title, description: null,
    primaryButtonText: null, primaryButtonUrl: null, secondaryButtonText: null, secondaryButtonUrl: null,
  });
}
