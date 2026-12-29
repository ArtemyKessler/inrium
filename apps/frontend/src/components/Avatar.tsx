import { resolveMediaUrl } from '@/lib/api';

/** Декоративний аватар поруч з іменем; без фото — перша літера. */
export default function Avatar({ name, src, size = 36 }: { name: string; src?: string | null; size?: number }) {
  const url = resolveMediaUrl(src);
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" />
      ) : (
        name.trim().charAt(0).toUpperCase() || '?'
      )}
    </span>
  );
}
