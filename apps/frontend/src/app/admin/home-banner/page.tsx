'use client';

import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BannerBuilder from '@/components/banner/BannerBuilder';
import AdminRouteShell from '@/components/admin/AdminRouteShell';

function AdminHomeBannerContent() {
  return (
    <>
      <Header />
      <main style={{ maxWidth: 1600, margin: '0 auto', padding: '24px 16px 64px' }}>
        <Link href="/admin/home-blocks" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: 13 }}>← Головна сторінка</Link>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: '8px 0 6px' }}>Конструктор банерів</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '0 0 16px' }}>
          Чернетка не з’являється на сайті, доки її не опубліковано. Полотно спільне для редактора й головної.
        </p>
        <BannerBuilder />
      </main>
      <Footer />
    </>
  );
}

export default function AdminHomeBannerPage() {
  return (
    <AdminRouteShell requirement="ADMIN_OR_EDITOR">
      <AdminHomeBannerContent />
    </AdminRouteShell>
  );
}
