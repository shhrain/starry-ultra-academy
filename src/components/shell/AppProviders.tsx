'use client';

import React, { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { StarryBackground } from '@/components/shell/StarryBackground';
import { ColorTimerRestModal } from '@/components/shell/ColorTimerGuard';
import { AudioUnlockOverlay } from '@/components/shell/AudioUnlockOverlay';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const { hydrate, tickTimer, triggerSync } = useAppStore();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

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
