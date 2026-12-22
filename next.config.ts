import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['edge-tts-universal'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
