import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '星海光之学院 · Stories of the Starry Sky',
    short_name: '星海光之学院',
    description: '面向5岁儿童的光之英雄主题交互启蒙与家庭课业辅导系统',
    start_url: '/',
    display: 'standalone',
    orientation: 'landscape',
    background_color: '#0B1026',
    theme_color: '#0B1026',
    lang: 'zh-CN',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icon.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
