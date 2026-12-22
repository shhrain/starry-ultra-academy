import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '星海光之学院 · Stories of the Starry Sky',
    short_name: '星海光之学院',
    description: '面向5岁儿童的光之英雄主题交互启蒙与家庭课业辅导系统',
    start_url: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#0B1026',
    theme_color: '#0B1026',
    lang: 'zh-CN',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
