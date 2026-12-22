'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Shield,
  Trophy,
  Sparkles,
  Cloud,
  CloudOff,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { ColorTimerBadge } from '@/components/shell/ColorTimerGuard';
import { sfx } from '@/lib/audio/sfx';

interface TopBarProps {
  backHref?: string;
  backLabel?: string;
  title?: string;
}

export function TopBar({ backHref, backLabel = '返回星海', title }: TopBarProps) {
  const { profile, muted, toggleMute, escapedMonsterCount, syncState } = useAppStore();

  return (
    <header className="mx-auto mb-5 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-3xl border border-sky-400/20 bg-slate-950/65 px-4 py-2.5 backdrop-blur-md">
      <div className="flex items-center gap-3">
        {backHref ? (
          <Link
            href={backHref}
            onClick={() => sfx.playTap()}
            className="kid-btn inline-flex items-center gap-1.5 rounded-2xl bg-slate-800/90 px-4 py-2 text-base font-black text-sky-100 hover:bg-slate-700"
          >
            <ArrowLeft className="h-5 w-5" />
            {backLabel}
          </Link>
        ) : (
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 text-2xl shadow-lg">
              ⚡
            </span>
            <div>
              <div className="text-lg font-black leading-tight text-white">星海光之学院</div>
              <div className="text-xs font-bold text-sky-300">
                光之学员：{profile.nickname}
              </div>
            </div>
          </Link>
        )}

        {title && (
          <span className="hidden text-lg font-black text-amber-300 sm:inline">{title}</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Crystals */}
        <Link
          href="/base"
          onClick={() => sfx.playTap()}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-1.5 text-sm font-black text-amber-200 hover:bg-amber-500/25"
        >
          <Sparkles className="h-4 w-4 text-amber-300" />
          <span className="tabular-nums">{profile.energyCrystals}</span>
        </Link>

        {/* Ultraman Encyclopedia shortcut */}
        <Link
          href="/encyclopedia"
          onClick={() => sfx.playTap()}
          data-testid="topbar-encyclopedia"
          className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/45 bg-sky-500/20 px-3.5 py-1.5 text-sm font-black text-sky-100 hover:bg-sky-500/35"
        >
          <span>📚</span>
          <span className="hidden sm:inline">奥特百科</span>
        </Link>

        {/* Monster Arena shortcut */}
        <Link
          href="/monsters"
          onClick={() => sfx.playTap()}
          className="relative inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/20 px-3.5 py-1.5 text-sm font-black text-purple-100 hover:bg-purple-500/35"
        >
          <span>👾</span>
          <span className="hidden sm:inline">怪兽捕捉</span>
          {escapedMonsterCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-black text-white">
              {escapedMonsterCount}
            </span>
          )}
        </Link>

        {/* Hero Base shortcut */}
        <Link
          href="/base"
          onClick={() => sfx.playTap()}
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-sm font-black text-emerald-100 hover:bg-emerald-500/30"
        >
          <Trophy className="h-4 w-4 text-emerald-300" />
          <span className="hidden md:inline">光之基地</span>
        </Link>

        {/* Eye-care Color Timer */}
        <ColorTimerBadge />

        {/* Sync indicator */}
        <span
          title={syncState === 'synced' ? '云端已同步' : '本地离线优先保存'}
          className="hidden h-9 w-9 items-center justify-center rounded-full bg-slate-800/80 text-sky-300 md:inline-flex"
        >
          {syncState === 'synced' ? (
            <Cloud className="h-4 w-4 text-emerald-400" />
          ) : (
            <CloudOff className="h-4 w-4 text-slate-400" />
          )}
        </span>

        {/* Sound Mute Toggle */}
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? '开启语音' : '静音'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-800/90 text-sky-200 hover:bg-slate-700"
        >
          {muted ? <VolumeX className="h-5 w-5 text-rose-400" /> : <Volume2 className="h-5 w-5" />}
        </button>

        {/* Parent Portal */}
        <Link
          href="/parent"
          onClick={() => sfx.playTap()}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-600 bg-slate-800/90 px-3.5 py-1.5 text-sm font-bold text-slate-200 hover:border-sky-400 hover:text-white"
        >
          <Shield className="h-4 w-4 text-sky-400" />
          家长
        </Link>
      </div>
    </header>
  );
}
