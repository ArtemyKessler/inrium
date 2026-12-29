import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';
import { CONTACTS, telegramHref } from '@/lib/site-config';

const FOOTER_LINKS = {
  Платформа: [
    { label: 'Головна', href: '/' },
    { label: 'Ігри', href: '/games' },
    { label: 'Спільноти', href: '/communities' },
    { label: 'Пошук', href: '/search' },
  ],
  Матеріали: [
    { label: 'Новини', href: '/news' },
    { label: 'Статті', href: '/articles' },
    { label: 'Системи', href: '/systems' },
    { label: 'Довідка', href: '/help' },
  ],
  'Про нас': [
    { label: 'Про INRIUM', href: '/about' },
    { label: 'Контакти', href: '/contacts' },
    { label: 'Реклама', href: '/advertise' },
    { label: 'Умови використання', href: '/terms' },
    { label: 'Політика приватності', href: '/privacy' },
  ],
};

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="page-container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <BrandLogo />
            <p>Портал для настільних рольових ігор. Знайди свою пригоду.</p>
            {CONTACTS.telegram && (
              <a href={telegramHref(CONTACTS.telegram)} target="_blank" rel="noopener noreferrer" className="site-footer__link">
                Telegram
              </a>
            )}
          </div>

          {Object.entries(FOOTER_LINKS).map(([section, links]) => (
            <nav key={section} aria-label={section}>
              <h2 className="site-footer__title">{section}</h2>
              <ul>
                {links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="site-footer__link">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="site-footer__bottom">© {new Date().getFullYear()} INRIUM. Усі права захищено.</p>
      </div>
    </footer>
  );
}
