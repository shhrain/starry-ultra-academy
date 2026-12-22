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

export function TopBar({ backHref, backLabel = '返回', title }: TopBarProps) {
  const { profile, muted, toggleMute, escapedMonsterCount, syncState } = useAppStore();

  return (
    <header className="mx-auto mb-3.5 flex w-full max-w-6xl flex-col gap-2 rounded-2xl border border-sky-400/20 bg-slate-950/70 px-3 py-2 backdrop-blur-md sm:mb-5 sm:rounded-3xl sm:px-4 sm:py-2.5">
      {/* Row 1: Primary navigation + Compact Status */}
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {backHref ? (
            <Link
              href={backHref}
              onClick={() => sfx.playTap()}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-slate-800/90 px-2.5 text-xs font-black text-sky-100 hover:bg-slate-700 sm:h-11 sm:rounded-2xl sm:px-4 sm:text-base"
            >
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="sm:hidden">返回</span>
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
          ) : (
            <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-2.5">
              <span className="relative flex h-9 w-9 shrink-0 overflow-hidden rounded-xl ring-1 ring-amber-300/50 shadow-[0_0_16px_rgba(56,189,248,0.45)] transition-transform group-hover:scale-105 sm:h-11 sm:w-11 sm:rounded-2xl">
                <img
                  src="/logo.png"
                  alt="星海光之学院"
                  width={44}
                  height={44}
                  className="h-full w-full object-cover"
                />
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-black leading-tight text-white sm:text-lg">
                  星海光之学院
                </div>
                <div className="truncate text-[11px] font-bold text-sky-300 sm:text-xs">
                  {profile.nickname}
                </div>
              </div>
            </Link>
          )}

          {title && (
            <span className="hidden truncate text-base font-black text-amber-300 md:inline lg:text-lg">
              {title}
            </span>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Crystals */}
          <Link
            href="/base"
            onClick={() => sfx.playTap()}
            className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs font-black text-amber-200 hover:bg-amber-500/25 sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300 sm:h-4 sm:w-4" />
            <span className="tabular-nums">{profile.energyCrystals}</span>
          </Link>

          {/* Desktop/iPad inline shortcuts */}
          <Link
            href="/encyclopedia"
            onClick={() => sfx.playTap()}
            data-testid="topbar-encyclopedia"
            className="hidden items-center gap-1.5 rounded-full border border-sky-400/45 bg-sky-500/20 px-3.5 py-1.5 text-sm font-black text-sky-100 hover:bg-sky-500/35 md:inline-flex"
          >
            <span>📚</span>
            <span>奥特百科</span>
          </Link>

          <Link
            href="/monsters"
            onClick={() => sfx.playTap()}
            className="relative hidden items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/20 px-3.5 py-1.5 text-sm font-black text-purple-100 hover:bg-purple-500/35 md:inline-flex"
          >
            <span>👾</span>
            <span>怪兽捕捉</span>
            {escapedMonsterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-black text-white">
                {escapedMonsterCount}
              </span>
            )}
          </Link>

          <Link
            href="/base"
            onClick={() => sfx.playTap()}
            className="hidden items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-sm font-black text-emerald-100 hover:bg-emerald-500/30 md:inline-flex"
          >
            <Trophy className="h-4 w-4 text-emerald-300" />
            <span>光之基地</span>
          </Link>

          {/* Eye-care Color Timer */}
          <ColorTimerBadge />

          {/* Sync status dot */}
          <span
            title={syncState === 'synced' ? '云端已同步' : '本地离线优先保存'}
            className="hidden h-9 w-9 items-center justify-center rounded-full bg-slate-800/80 text-sky-300 lg:inline-flex"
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-800/90 text-sky-200 hover:bg-slate-700 sm:h-10 sm:w-10"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400 sm:h-5 sm:w-5" /> : <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />}
          </button>

          {/* Parent Portal */}
          <Link
            href="/parent"
            onClick={() => sfx.playTap()}
            className="inline-flex h-9 items-center gap-1 rounded-full border border-slate-600 bg-slate-800/90 px-2.5 text-xs font-bold text-slate-200 hover:border-sky-400 hover:text-white sm:h-10 sm:gap-1.5 sm:px-3.5 sm:text-sm"
          >
            <Shield className="h-4 w-4 text-sky-400" />
            <span className="hidden xs:inline sm:inline">家长</span>
          </Link>
        </div>
      </div>

      {/* Row 2 (Mobile only): Neat 3-pill adventure navigation bar */}
      <div className="grid grid-cols-3 gap-1.5 border-t border-slate-800/80 pt-2 md:hidden">
        <Link
          href="/encyclopedia"
          onClick={() => sfx.playTap()}
          className="flex items-center justify-center gap-1 rounded-xl bg-sky-500/15 py-1.5 text-xs font-black text-sky-100"
        >
          <span>📚</span> 奥特百科
        </Link>
        <Link
          href="/monsters"
          onClick={() => sfx.playTap()}
          className="flex items-center justify-center gap-1 rounded-xl bg-purple-500/15 py-1.5 text-xs font-black text-purple-100"
        >
          <span>👾</span> 怪兽
          {escapedMonsterCount > 0 && (
            <span className="rounded-full bg-red-500 px-1.5 text-[10px] text-white">
              {escapedMonsterCount}
            </span>
          )}
        </Link>
        <Link
          href="/base"
          onClick={() => sfx.playTap()}
          className="flex items-center justify-center gap-1 rounded-xl bg-emerald-500/15 py-1.5 text-xs font-black text-emerald-100"
        >
          <span>🏆</span> 光之基地
        </Link>
      </div>
    </header>
  );
}
