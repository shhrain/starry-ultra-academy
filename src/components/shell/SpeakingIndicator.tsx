'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Square } from 'lucide-react';
import { ttsClient, type TtsSnapshot } from '@/lib/audio/ttsClient';

const LOADING_DOTS = [0, 1, 2];
const SPEAKING_BARS = [
  { delay: 0, peaks: [5, 16, 7, 14, 5], color: 'bg-sky-400' },
  { delay: 0.12, peaks: [8, 18, 6, 15, 8], color: 'bg-cyan-300' },
  { delay: 0.24, peaks: [6, 20, 9, 17, 6], color: 'bg-amber-300' },
  { delay: 0.36, peaks: [9, 16, 6, 14, 9], color: 'bg-emerald-300' },
  { delay: 0.48, peaks: [5, 14, 8, 12, 5], color: 'bg-sky-300' },
];

export function SpeakingIndicator() {
  const [state, setState] = useState<TtsSnapshot>(() => ttsClient.getSnapshot());

  useEffect(() => {
    return ttsClient.subscribe(setState);
  }, []);

  const visible = state.isSpeaking || state.isLoading;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 12 }}
          role="status"
          aria-label={state.isLoading ? '正在准备语音' : '正在朗读语音'}
          className="fixed bottom-3 right-3 z-40 flex items-center gap-2.5 rounded-full border border-sky-400/45 bg-slate-950/90 px-3.5 py-2 shadow-[0_8px_28px_rgba(2,6,23,0.65)] backdrop-blur-md sm:bottom-5 sm:right-5"
        >
          {state.isLoading ? (
            /* Smooth typing-style undulating wave dots while audio prepares */
            <span className="flex h-5 items-center gap-1.5 px-1" aria-hidden="true">
              {LOADING_DOTS.map((idx) => (
                <motion.span
                  key={idx}
                  className="h-2 w-2 rounded-full bg-gradient-to-t from-sky-400 to-amber-300"
                  animate={{ y: [0, -6, 0], opacity: [0.45, 1, 0.45], scale: [0.85, 1.15, 0.85] }}
                  transition={{
                    duration: 0.9,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: idx * 0.16,
                  }}
                />
              ))}
            </span>
          ) : (
            /* Flowing 5-bar soundwave equalizer while speaking */
            <span className="flex h-5 items-center gap-1 px-0.5" aria-hidden="true">
              {SPEAKING_BARS.map((bar, idx) => (
                <motion.span
                  key={idx}
                  className={`w-1 rounded-full ${bar.color}`}
                  animate={{ height: bar.peaks }}
                  transition={{
                    duration: 1.05,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: bar.delay,
                  }}
                />
              ))}
            </span>
          )}

          <button
            type="button"
            onClick={() => ttsClient.stop()}
            aria-label="停止朗读"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-500/25 text-rose-200 transition-colors hover:bg-rose-500/45"
          >
            <Square className="h-3 w-3 fill-current" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
