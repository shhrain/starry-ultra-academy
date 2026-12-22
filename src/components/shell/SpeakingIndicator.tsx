'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, Square, Loader2 } from 'lucide-react';
import { ttsClient, type TtsSnapshot } from '@/lib/audio/ttsClient';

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
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-3 left-1/2 z-40 flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-full border border-sky-400/50 bg-slate-950/92 px-4 py-2 text-xs font-bold text-sky-100 shadow-[0_8px_32px_rgba(2,6,23,0.65)] backdrop-blur-md sm:bottom-5 sm:text-sm"
        >
          {state.isLoading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-300" />
          ) : (
            <span className="flex items-end gap-0.5">
              <span className="h-3 w-1 animate-bounce rounded-full bg-sky-400" style={{ animationDelay: '0ms' }} />
              <span className="h-4 w-1 animate-bounce rounded-full bg-amber-300" style={{ animationDelay: '120ms' }} />
              <span className="h-2.5 w-1 animate-bounce rounded-full bg-emerald-400" style={{ animationDelay: '240ms' }} />
            </span>
          )}

          <Volume2 className="hidden h-4 w-4 shrink-0 text-sky-300 sm:inline" />
          <span className="max-w-[200px] truncate sm:max-w-[340px]">
            {state.isLoading ? '正在连线光之国语音…' : state.currentText}
          </span>

          <button
            type="button"
            onClick={() => ttsClient.stop()}
            aria-label="停止朗读"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-500/25 text-rose-200 hover:bg-rose-500/45"
          >
            <Square className="h-3 w-3 fill-current" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
