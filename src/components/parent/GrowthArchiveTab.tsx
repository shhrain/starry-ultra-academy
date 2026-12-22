'use client';

import React from 'react';
import { Award, Palette, BookOpenCheck, Download } from 'lucide-react';
import type { ArtworkRecord, ChildProfile, StudySessionLog } from '@/types/learning';
import { HERO_BADGES } from '@/data/badges';
import { getChapterById } from '@/data/curriculum';

interface GrowthArchiveTabProps {
  profile: ChildProfile;
  artworks: ArtworkRecord[];
  sessions: StudySessionLog[];
}

export function GrowthArchiveTab({ profile, artworks, sessions }: GrowthArchiveTabProps) {
  const readingSessions = sessions
    .filter((s) => s.subject === 'reading')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="flex flex-col gap-5" data-testid="parent-archive-tab">
      {/* Badges Collection */}
      <section className="cosmic-card rounded-3xl p-5">
        <h3 className="flex items-center gap-2 text-lg font-black text-white">
          <Award className="h-5 w-5 text-amber-300" />
          光之荣誉徽章墙（已获得 {profile.unlockedBadges.length} / {HERO_BADGES.length}）
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {HERO_BADGES.map((b) => {
            const unlocked = profile.unlockedBadges.includes(b.id);
            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-3.5 text-center ${
                  unlocked
                    ? 'border-amber-300/50 bg-amber-400/10'
                    : 'border-slate-800 bg-slate-900/60 opacity-50'
                }`}
              >
                <div className="text-3xl">{b.emoji}</div>
                <div className="mt-1.5 text-xs font-black text-white">{b.title}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{b.description}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Artworks Gallery */}
      <section className="cosmic-card rounded-3xl p-5">
        <h3 className="flex items-center gap-2 text-lg font-black text-white">
          <Palette className="h-5 w-5 text-pink-300" />
          星空艺术画廊（共 {artworks.length} 幅作品）
        </h3>
        {artworks.length === 0 ? (
          <div className="mt-3 rounded-2xl bg-slate-900/70 p-6 text-center text-sm text-slate-400">
            还没有保存的画作，陪孩子去「彩虹涂鸦星」画第一幅星空画吧！
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {artworks.map((art) => (
              <div key={art.id} className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900">
                {art.dataUrl ? (
                  <img
                    src={art.dataUrl}
                    alt={art.title}
                    className="aspect-[4/3] w-full bg-slate-950 object-contain"
                  />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-slate-950 text-xs text-slate-400">
                    已存云端存储桶
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-black text-white">{art.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(art.createdAt).toLocaleDateString('zh-CN')}
                    </div>
                  </div>
                  {art.dataUrl && (
                    <a
                      href={art.dataUrl}
                      download={`${art.title}.png`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500/20 px-2.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/35"
                    >
                      <Download className="h-3.5 w-3.5" />
                      保存原图
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reading History */}
      <section className="cosmic-card rounded-3xl p-5">
        <h3 className="flex items-center gap-2 text-lg font-black text-white">
          <BookOpenCheck className="h-5 w-5 text-emerald-300" />
          绘本阅读足迹（累计 {readingSessions.length} 次）
        </h3>
        {readingSessions.length === 0 ? (
          <div className="mt-3 rounded-2xl bg-slate-900/70 p-6 text-center text-sm text-slate-400">
            去「星空绘本馆」听完一个有声故事，这里就会记录下来哦！
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {readingSessions.slice(0, 10).map((s) => {
              const ch = getChapterById(s.chapterId);
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-2xl bg-slate-900/80 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="font-black text-white">
                      {ch?.emoji ?? '📖'} {ch?.title ?? s.chapterId}
                    </div>
                    <div className="mt-0.5 text-slate-400">
                      {new Date(s.createdAt).toLocaleString('zh-CN')} · 用时 {Math.max(1, Math.round(s.durationSeconds / 60))} 分钟
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-black text-amber-300">
                    ⭐ {s.starsEarned}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
