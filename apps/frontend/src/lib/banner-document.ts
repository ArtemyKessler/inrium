export const BANNER_BREAKPOINTS = ['desktop', 'laptop', 'tablet', 'mobile', 'small'] as const;
export type BannerBreakpoint = (typeof BANNER_BREAKPOINTS)[number];

export const BANNER_CANVAS: Record<BannerBreakpoint, { width: number; height: number }> = {
  desktop: { width: 1440, height: 620 },
  laptop: { width: 1024, height: 560 },
  tablet: { width: 768, height: 520 },
  mobile: { width: 390, height: 600 },
  small: { width: 320, height: 560 },
};

export const BANNER_BREAKPOINT_LABEL: Record<BannerBreakpoint, string> = {
  desktop: 'Desktop 1440',
  laptop: 'Laptop 1024',
  tablet: 'Tablet 768',
  mobile: 'Mobile 390',
  small: 'Small 320',
};

export interface BannerBox { x: number; y: number; w: number; h: number }

export interface BannerElement {
  id: string;
  type: 'text' | 'image' | 'button' | 'shape';
  name: string;
  hidden: boolean;
  locked: boolean;
  zIndex: number;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  imageUrl?: string;
  focusX?: number;
  focusY?: number;
  focusScale?: number;
  opacity?: number;
  radius?: number;
  href?: string;
  newTab?: boolean;
  buttonStyle?: 'primary' | 'secondary' | 'outline';
  background?: string;
  shape?: 'rect' | 'ellipse';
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

export function layoutFor(element: BannerElement, breakpoint: BannerBreakpoint): BannerBox {
  return element.layouts[breakpoint] ?? element.layouts.desktop ?? element.layouts.mobile ?? { x: 8, y: 8, w: 40, h: 12 };
}

export function clampBox(box: BannerBox): BannerBox {
  const w = Math.min(100, Math.max(1, box.w));
  const h = Math.min(100, Math.max(1, box.h));
  return {
    x: Math.min(100 - w, Math.max(0, box.x)),
    y: Math.min(100 - h, Math.max(0, box.y)),
    w,
    h,
  };
}

export function newElementId() {
  return `el-${crypto.randomUUID()}`;
}

export function breakpointForWidth(width: number): BannerBreakpoint {
  if (width <= 320) return 'small';
  if (width <= 390) return 'mobile';
  if (width <= 768) return 'tablet';
  if (width <= 1024) return 'laptop';
  return 'desktop';
}

export function cloneDocument(document: BannerDocument): BannerDocument {
  return structuredClone(document);
}

/** Неповний слайд: лише короткий текст без зображення, кнопок і фігур. */
export function isSparseBannerDocument(document: BannerDocument): boolean {
  const visible = document.elements.filter((element) => !element.hidden);
  const hasVisual = Boolean(document.background.imageUrl || document.background.mobileImageUrl)
    || visible.some((element) => element.type === 'image' || element.type === 'shape' || element.type === 'button');
  if (hasVisual) return false;
  return visible.filter((element) => element.type === 'text').length <= 2;
}

function box(x: number, y: number, w: number, h: number): BannerBox {
  return { x, y, w, h };
}

function layouts(desktop: BannerBox, mobile: BannerBox): BannerElement['layouts'] {
  return { desktop, laptop: { ...desktop }, tablet: { ...desktop }, mobile, small: { ...mobile } };
}

export function createBannerElement(type: BannerElement['type'], index: number): BannerElement {
  const id = `el-${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 8)}`;
  const base = { id, type, name: type, hidden: false, locked: false, zIndex: index + 1 };
  if (type === 'text') {
    return { ...base, name: 'Текст', text: 'Новий текст', fontFamily: 'Inter', fontSize: 28, fontWeight: 700, color: '#f9f9f9', align: 'left', lineHeight: 1.2, layouts: layouts(box(8, 20, 40, 14), box(8, 24, 84, 16)) };
  }
  if (type === 'button') {
    return { ...base, name: 'Кнопка', text: 'Детальніше', href: '/games', newTab: false, buttonStyle: 'primary', fontFamily: 'Inter', fontSize: 16, fontWeight: 700, color: '#0a0a0a', align: 'center', lineHeight: 1.2, background: '#ffda55', radius: 10, layouts: layouts(box(8, 70, 18, 10), box(8, 78, 84, 10)) };
  }
  if (type === 'image') {
    return { ...base, name: 'Зображення', imageUrl: '', focusX: 0.5, focusY: 0.5, focusScale: 1, opacity: 1, radius: 16, layouts: layouts(box(54, 12, 38, 76), box(10, 8, 80, 28)) };
  }
  return { ...base, name: 'Фігура', shape: 'rect', background: '#ffda55', opacity: 1, radius: 16, borderColor: '#ffda55', borderWidth: 0, layouts: layouts(box(54, 12, 38, 76), box(10, 8, 80, 24)) };
}

/** Початкова мобільна композиція з desktop: елементи складаються в колонку, desktop не змінюється. */
export function deriveMobileLayouts(document: BannerDocument): BannerDocument {
  const next = cloneDocument(document);
  const ordered = [...next.elements].sort((a, b) => a.zIndex - b.zIndex);
  let y = 10;
  for (const element of ordered) {
    const height = element.type === 'text' ? 14 : element.type === 'button' ? 10 : 22;
    const mobile = box(8, Math.min(y, 88), 84, height);
    element.layouts.mobile = mobile;
    element.layouts.small = { ...mobile };
    y += height + 3;
  }
  return next;
}

export function emptyBannerDocument(title = 'Новий банер'): BannerDocument {
  const titleEl = createBannerElement('text', 0);
  titleEl.id = 'title';
  titleEl.name = 'Заголовок';
  titleEl.text = title;
  titleEl.fontSize = 42;
  titleEl.fontWeight = 800;
  return {
    documentVersion: 1,
    canvas: structuredClone(BANNER_CANVAS),
    background: {
      color: '#0a0a0a', imageUrl: null, mobileImageUrl: null, gradientFrom: null, gradientTo: null,
      overlayColor: '#0a0a0a', overlayOpacity: 0, focusX: 0.5, focusY: 0.5, focusScale: 1,
      mobileFocusX: 0.5, mobileFocusY: 0.5, mobileFocusScale: 1,
    },
    elements: [titleEl],
  };
}
