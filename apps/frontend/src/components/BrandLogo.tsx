import Link from 'next/link';

/** Герб і напис «ІНРІУМ» з макета Figma. Колір береться з currentColor шапки чи футера. */
export default function BrandLogo({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="site-logo" aria-label="ІНРІУМ">
      <span className="site-logo__crest" aria-hidden="true" />
      <span className="site-logo__wordmark" aria-hidden="true" />
    </Link>
  );
}
