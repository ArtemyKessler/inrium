import type { CSSProperties } from 'react';
import Link from 'next/link';
import CoverImage from '@/components/CoverImage';
import Icon from '@/components/Icon';
import EditorialHero, { type HeroMedia } from '@/components/banner/EditorialHero';
import { resolveMediaUrl, type ContentItem, type HomeBannerData } from '@/lib/api';
import { coverFocusFromEntity } from '@/lib/cover-focus';
import { bannerDesign, isSafeLinkUrl, mobileFocusFromBanner } from '@/lib/home-banner';

const BUTTON_CLASS = { PRIMARY: 'btn--primary', SECONDARY: 'btn--secondary', OUTLINE: 'btn--outline' } as const;

function BannerButton({
  text, url, style, newTab, preview,
}: { text: string | null; url: string | null; style: string; newTab: boolean; preview: boolean }) {
  if (!text || !url || !isSafeLinkUrl(url)) return null;
  const className = `btn ${BUTTON_CLASS[style as keyof typeof BUTTON_CLASS] ?? 'btn--primary'} home-banner__button`;
  const content = <>{text} <Icon name="chevronRight" /></>;
  if (preview) return <span className={className}>{content}</span>;
  const external = !url.startsWith('/');
  if (!external) return <Link href={url} className={className}>{content}</Link>;
  return newTab
    ? <a href={url} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
    : <a href={url} rel="noopener noreferrer" className={className}>{content}</a>;
}

/**
 * Банер головної. Той самий компонент — на сайті та в попередньому перегляді адмінки.
 * Адаптив залежить від ширини контейнера. preview вимикає переходи за посиланнями.
 */
export default function HomeBanner({ banner, preview = false }: { banner: HomeBannerData; preview?: boolean }) {
  const design = bannerDesign(banner);
  const desktopSrc = resolveMediaUrl(banner.imageUrl);
  const mobileSrc = resolveMediaUrl(banner.mobileImageUrl) ?? desktopSrc;
  const loading = mobileSrc !== desktopSrc ? 'lazy' : undefined;
  const buttons = [
    { key: 'primary', text: banner.primaryButtonText, url: banner.primaryButtonUrl, style: design.primaryButtonStyle, visible: design.primaryButtonVisible, order: design.primaryButtonOrder, newTab: design.primaryButtonNewTab },
    { key: 'secondary', text: banner.secondaryButtonText, url: banner.secondaryButtonUrl, style: design.secondaryButtonStyle, visible: design.secondaryButtonVisible, order: design.secondaryButtonOrder, newTab: design.secondaryButtonNewTab },
  ].filter((button) => button.visible && button.text && button.url && isSafeLinkUrl(button.url))
    .sort((a, b) => a.order - b.order);

  const style = {
    '--banner-desktop-height': `${design.desktopHeight}px`,
    '--banner-mobile-height': `${design.mobileHeight}px`,
    '--banner-text-width': `${design.textWidth}px`,
    '--banner-overlay-opacity': String(design.overlayEnabled ? design.overlayOpacity / 100 : 0),
  } as CSSProperties;

  return (
    <div className="home-banner-container">
      <section
        className={`home-banner${mobileSrc ? '' : ' home-banner--plain'}`}
        data-layout={design.layout}
        data-align={design.textAlign}
        data-align-mobile={design.mobileTextAlign}
        data-valign={design.verticalAlign}
        data-title={design.titleSize}
        data-title-mobile={design.mobileTitleSize}
        data-color={design.textColor}
        data-gap={design.textGap}
        data-pad={design.contentPadding}
        data-overlay={design.overlayEnabled ? design.overlayDirection : 'OFF'}
        data-overlay-color={design.overlayColor}
        data-bg={design.backgroundColor}
        style={style}
      >
        {desktopSrc && (
          <div className="home-banner__media home-banner__media--desktop">
            <CoverImage src={desktopSrc} alt="" focus={coverFocusFromEntity(banner)} loading={loading} />
          </div>
        )}
        {mobileSrc && (
          <div className="home-banner__media home-banner__media--mobile">
            <CoverImage src={mobileSrc} alt="" focus={mobileFocusFromBanner(banner)} loading={loading} />
          </div>
        )}
        {mobileSrc && design.overlayEnabled && <div className="home-banner__overlay" />}
        <div className="page-container home-banner__content">
          {design.badgeVisible && banner.badge && <div className="home-banner__badge">{banner.badge}</div>}
          <h1 className={`home-banner__title${design.titleVisible ? '' : ' visually-hidden'}`}>{banner.title}</h1>
          {design.descriptionVisible && banner.description && <p className="home-banner__description">{banner.description}</p>}
          {buttons.length > 0 && (
            <div className="home-banner__buttons">
              {buttons.map((button) => (
                <BannerButton key={button.key} text={button.text} url={button.url} style={button.style} newTab={button.newTab} preview={preview} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/** Банер вимкнено, не налаштовано або API недоступний: лише назва сайту, без рекламних текстів. */
export function HomeBannerFallback({ rail = [], media }: { rail?: ContentItem[]; media?: HeroMedia | null }) {
  return (
    <div className="home-banner-fallback">
      <EditorialHero title="INRIUM" text="Платформа для настільних рольових ігор" rail={rail} media={media} />
    </div>
  );
}
