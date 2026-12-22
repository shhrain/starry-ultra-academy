import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProviders } from '@/components/shell/AppProviders';

export const metadata: Metadata = {
  title: '星海光之学院 · Stories of the Starry Sky',
  description: '专为5岁小朋友设计的光之英雄主题交互启蒙与家庭课业辅导系统',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: '星海光之学院',
  },
  icons: {
    icon: [
      { url: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png?v=2', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#0B1026',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-dvh overflow-x-hidden bg-[#0B1026] text-slate-50 antialiased selection:bg-sky-400/30">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
