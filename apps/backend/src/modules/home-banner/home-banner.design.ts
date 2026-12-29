/** Фіксовані списки оформлення банера. Довільний CSS і HTML сюди не потрапляють. */

export const BANNER_LAYOUTS = ['LEFT', 'CENTER', 'RIGHT', 'COMPACT', 'CINEMATIC'] as const;
export const BANNER_ALIGNS = ['LEFT', 'CENTER', 'RIGHT'] as const;
export const BANNER_VALIGNS = ['TOP', 'CENTER', 'BOTTOM'] as const;
export const BANNER_TITLE_SIZES = ['SM', 'MD', 'LG'] as const;
export const BANNER_TEXT_COLORS = ['LIGHT', 'DARK', 'ACCENT'] as const;
export const BANNER_GAPS = ['SM', 'MD', 'LG'] as const;
export const BANNER_PADDINGS = ['SM', 'MD', 'LG'] as const;
export const BANNER_OVERLAY_DIRECTIONS = ['LEFT', 'RIGHT', 'BOTTOM', 'EVEN'] as const;
export const BANNER_OVERLAY_COLORS = ['DARK', 'BLACK', 'ACCENT'] as const;
export const BANNER_BACKGROUNDS = ['DARK', 'BLACK', 'ACCENT', 'LIGHT'] as const;
export const BANNER_BUTTON_STYLES = ['PRIMARY', 'SECONDARY', 'OUTLINE'] as const;

export const BANNER_DESIGN_DEFAULTS = {
  layout: 'LEFT',
  textAlign: 'LEFT',
  mobileTextAlign: 'CENTER',
  verticalAlign: 'CENTER',
  textWidth: 620,
  titleSize: 'MD',
  mobileTitleSize: 'MD',
  textColor: 'LIGHT',
  textGap: 'MD',
  contentPadding: 'MD',
  desktopHeight: 620,
  mobileHeight: 600,
  badgeVisible: true,
  titleVisible: true,
  descriptionVisible: true,
  overlayEnabled: true,
  overlayOpacity: 76,
  overlayDirection: 'LEFT',
  overlayColor: 'DARK',
  backgroundColor: 'DARK',
  primaryButtonVisible: true,
  secondaryButtonVisible: true,
  primaryButtonStyle: 'PRIMARY',
  secondaryButtonStyle: 'OUTLINE',
  primaryButtonOrder: 0,
  secondaryButtonOrder: 1,
  primaryButtonNewTab: true,
  secondaryButtonNewTab: true,
} as const;

export const BANNER_DESIGN_LIMITS = {
  textWidth: { min: 280, max: 900 },
  desktopHeight: { min: 360, max: 900 },
  mobileHeight: { min: 360, max: 860 },
  overlayOpacity: { min: 0, max: 90 },
  buttonOrder: { min: 0, max: 1 },
} as const;

export type BannerDesign = { [K in keyof typeof BANNER_DESIGN_DEFAULTS]: (typeof BANNER_DESIGN_DEFAULTS)[K] extends boolean ? boolean : (typeof BANNER_DESIGN_DEFAULTS)[K] extends number ? number : string };

export const BANNER_DESIGN_SELECT = Object.fromEntries(
  Object.keys(BANNER_DESIGN_DEFAULTS).map((key) => [key, true]),
) as { [K in keyof typeof BANNER_DESIGN_DEFAULTS]: true };
