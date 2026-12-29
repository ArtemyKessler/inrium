'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ImageUpload from '@/components/ImageUpload';
import AdminRouteShell from '@/components/admin/AdminRouteShell';
import { apiFetchAuth } from '@/lib/api';
import { formatApiError } from '@/lib/formatApiError';
import {
  DEFAULT_SITE_APPEARANCE,
  SIDE_BACKGROUND_FITS,
  parseSiteAppearance,
  type SideBackgroundFit,
  type SiteAppearance,
} from '@/lib/site-appearance';

const FIT_LABEL: Record<SideBackgroundFit, string> = {
  COVER: 'Заповнити смуги',
  CONTAIN: 'Вмістити цілком',
  REPEAT: 'Повторювати візерунок',
};

function AdminAppearanceContent() {
  const [form, setForm] = useState<SiteAppearance>(DEFAULT_SITE_APPEARANCE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setForm(parseSiteAppearance(await apiFetchAuth<SiteAppearance>('/site-appearance/admin')));
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const next = parseSiteAppearance(
        await apiFetchAuth<SiteAppearance>('/site-appearance/admin', {
          method: 'PATCH',
          body: JSON.stringify({
            sideBackgroundColor: form.sideBackgroundColor,
            sideBackgroundImageUrl: form.sideBackgroundImageUrl ?? '',
            sideBackgroundFit: form.sideBackgroundFit,
          }),
        }),
      );
      setForm(next);
      setSaved(true);
    } catch (e) {
      setError(formatApiError(e, 'Не вдалося зберегти'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Header />
      <main style={{ maxWidth: 760, margin: '0 auto', padding: '32px 24px 80px' }}>
        <div style={{ marginBottom: 24 }}>
          <Link href="/admin" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: 13 }}>← Адмін</Link>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: '8px 0 6px' }}>Оформлення сайту</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>
            Фон бічних смуг навколо центрованого вмісту. На вузьких екранах смуг немає.
          </p>
        </div>

        {error && (
          <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, fontSize: 13, color: 'var(--danger)' }}>
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Завантаження оформлення…</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Колір смуг
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <input
                  type="color"
                  value={form.sideBackgroundColor || '#111111'}
                  onChange={(e) => setForm((prev) => ({ ...prev, sideBackgroundColor: e.target.value }))}
                  aria-label="Колір бічних смуг"
                  style={{ width: 48, height: 40, border: '1px solid var(--border)', borderRadius: 8, background: 'transparent' }}
                />
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setForm((prev) => ({ ...prev, sideBackgroundColor: '' }))}
                >
                  Колір теми
                </button>
              </div>
            </label>

            <ImageUpload
              label="Зображення смуг"
              value={form.sideBackgroundImageUrl ?? ''}
              onChange={(url) => setForm((prev) => ({ ...prev, sideBackgroundImageUrl: url || null }))}
              helperText="JPG, PNG або WebP до 5 MB. Порожнє поле лишає лише колір."
              adjustable={false}
            />

            <label style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Як показувати зображення
              </span>
              <select
                value={form.sideBackgroundFit}
                onChange={(e) => setForm((prev) => ({ ...prev, sideBackgroundFit: e.target.value as SideBackgroundFit }))}
                style={{ minHeight: 44, padding: '0 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--input-bg)', color: 'var(--text)' }}
              >
                {SIDE_BACKGROUND_FITS.map((fit) => (
                  <option key={fit} value={fit}>{FIT_LABEL[fit]}</option>
                ))}
              </select>
            </label>

            <div
              aria-hidden="true"
              style={{
                height: 120,
                borderRadius: 12,
                border: '1px solid var(--border)',
                backgroundColor: form.sideBackgroundColor || 'var(--side-gutter)',
                backgroundImage: form.sideBackgroundImageUrl ? `url("${form.sideBackgroundImageUrl}")` : 'none',
                backgroundSize: form.sideBackgroundFit === 'CONTAIN' ? 'contain' : form.sideBackgroundFit === 'REPEAT' ? 'auto' : 'cover',
                backgroundRepeat: form.sideBackgroundFit === 'REPEAT' ? 'repeat' : 'no-repeat',
                backgroundPosition: 'center',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <div style={{ width: '62%', height: '72%', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)' }} />
            </div>

            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <button type="button" className="btn btn--primary" disabled={saving} onClick={() => void save()}>
                {saving ? 'Збереження…' : 'Зберегти'}
              </button>
              {saved && <span style={{ color: 'var(--success)', fontSize: 14 }}>Збережено. Оновіть сторінку сайту, щоб побачити фон.</span>}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}

export default function AdminAppearancePage() {
  return (
    <AdminRouteShell requirement="ADMIN_OR_EDITOR">
      <AdminAppearanceContent />
    </AdminRouteShell>
  );
}
