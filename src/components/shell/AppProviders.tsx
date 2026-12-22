'use client';

import React, { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { StarryBackground } from '@/components/shell/StarryBackground';
import { ColorTimerRestModal } from '@/components/shell/ColorTimerGuard';
import { AudioUnlockOverlay } from '@/components/shell/AudioUnlockOverlay';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const { hydrate, tickTimer, triggerSync } = useAppStore();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Global first-gesture unlock safety net for iOS Safari / Android Chrome
  useEffect(() => {
    const unlockOnce = () => {
      sfx.unlock();
      ttsClient.unlockFromUserGesture();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true, capture: true });
    window.addEventListener('touchstart', unlockOnce, { once: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce, true);
      window.removeEventListener('touchstart', unlockOnce, true);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      tickTimer();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tickTimer]);

  useEffect(() => {
    const onOnline = () => {
      void triggerSync();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [triggerSync]);

  return (
    <>
      <StarryBackground />
      <AudioUnlockOverlay />
      <ColorTimerRestModal />
      <div className="safe-pad relative z-10 min-h-dvh">{children}</div>
    </>
  );
}
