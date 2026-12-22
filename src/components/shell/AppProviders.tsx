'use client';

import React, { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { StarryBackground } from '@/components/shell/StarryBackground';
import { ColorTimerRestModal } from '@/components/shell/ColorTimerGuard';
import { AudioUnlockOverlay } from '@/components/shell/AudioUnlockOverlay';
import { SpeakingIndicator } from '@/components/shell/SpeakingIndicator';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const { hydrate, tickTimer, triggerSync } = useAppStore();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Unlock on real click gestures (not passive scroll touchstart) so iOS/mobile audio always sticks
  useEffect(() => {
    const unlockOnClick = () => {
      sfx.unlock();
      ttsClient.unlockFromUserGesture();
    };
    window.addEventListener('click', unlockOnClick, { capture: true });
    return () => {
      window.removeEventListener('click', unlockOnClick, true);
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
      <SpeakingIndicator />
      <div className="safe-pad relative z-10 min-h-dvh">{children}</div>
    </>
  );
}
