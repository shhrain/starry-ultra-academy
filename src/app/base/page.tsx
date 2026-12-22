'use client';

import React, { useEffect, useState } from 'react';
import { Download, Sparkles, Star, Palette } from 'lucide-react';
import { TopBar } from '@/components/shell/TopBar';
import { LightHeroSvg } from '@/components/characters/LightHeroSvg';
import { HERO_BADGES } from '@/data/badges';
import { db } from '@/lib/db/dexie';
import type { ArtworkRecord, ChapterProgress } from '@/types/learning';
import { useAppStore } from '@/store/useAppStore';

export default function HeroBasePage() {
  const { activeProfileId, profile, hydrated } = useAppStore();
  const [artworks, setArtworks] = useState<ArtworkRecord[]>([]);
  const [totalStars, setTotalStars] = useState(0);

  useEffect(() => {
    if (!hydrated) return;
    void (async () => {
      const [arts, progs] = await Promise.all([
        db.artworks.where('profileId').equals(activeProfileId).reverse().sortBy('createdAt'),
        db.chapterProgress.where('profileId').equals(activeProfileId).toArray(),
      ]);
      setArtworks(arts.reverse());
      setTotalStars(progs.reduce((acc, p) => acc + p.bestStars, 0));
    })();
  }, [activeProfileId, hydrated]);

  const rankTitle =
    profile.energyCrystals >= 150
      ? '银河传说光之指挥官'
      : profile.energyCrystals >= 60
        ? '星际守护光之队长'
        : '星辉见习小战士';

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-10">
      <TopBar backHref="/" backLabel="返回星海大厅" title="🏆 我的光之基地" />

      {/* Hero Profile Banner */}
      <section className="cosmic-card flex flex-wrap items-center justify-between gap-6 rounded-[2rem] p-6">
        <div className="flex items-center gap-5">
          <LightHeroSvg pose="cheer" customAvatar={profile.customHeroAvatar} size={130} />
          <div>
            <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-black text-amber-200">
              {rankTitle}
            </span>
            <h1 className="mt-1.5 text-3xl font-black text-white">{profile.nickname}</h1>
            <div className="mt-3 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500/20 px-4 py-2 text-base font-black text-sky-200">
                <Sparkles className="h-5 w-5 text-amber-300" />
                光之晶石：{profile.energyCrystals}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500/20 px-4 py-2 text-base font-black text-amber-200">
                <Star className="h-5 w-5 fill-amber-300 text-amber-300" />
                光之星总计：{totalStars}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Hero Badge Wall */}
      <section className="cosmic-card rounded-[2rem] p-6">
        <h2 className="mb-4 text-xl font-black text-amber-300">
          ⚡ 英雄徽章收集墙 ({profile.unlockedBadges.length} / {HERO_BADGES.length})
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {HERO_BADGES.map((badge) => {
            const unlocked = profile.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`flex flex-col items-center rounded-2xl border p-4 text-center transition-all ${
                  unlocked
                    ? 'border-amber-300/60 bg-gradient-to-b from-amber-400/20 to-slate-900/90 shadow-lg'
                    : 'border-slate-700/60 bg-slate-900/50 opacity-50 grayscale'
                }`}
              >
                <span className="text-4xl">{badge.emoji}</span>
                <div className="mt-2 text-sm font-black text-white">{badge.title}</div>
                <p className="mt-1 text-xs leading-snug text-slate-300">{badge.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Starry Artwork Gallery */}
      <section className="cosmic-card rounded-[2rem] p-6">
        <div className="mb-4 flex items-center gap-2">
          <Palette className="h-6 w-6 text-pink-300" />
          <h2 className="text-xl font-black text-white">我的星空画廊 ({artworks.length} 幅作品)</h2>
        </div>

        {artworks.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/70 p-8 text-center text-slate-300">
            还没有保存的画作哦！快去「彩虹涂鸦星」画一幅超酷的宇宙画收藏到这里吧！
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {artworks.map((art) => (
              <div
                key={art.id}
                className="overflow-hidden rounded-2xl border border-sky-400/25 bg-slate-900/90"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={art.dataUrl}
                  alt={art.title}
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex items-center justify-between p-3">
                  <div>
                    <div className="text-sm font-black text-white">{art.title}</div>
                    <div className="text-xs text-slate-400">
                      {new Date(art.createdAt).toLocaleString('zh-CN')}
                    </div>
                  </div>
                  <a
                    href={art.dataUrl}
                    download={`${art.title}.png`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-200 hover:bg-sky-500/40"
                    title="下载作品留念"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
