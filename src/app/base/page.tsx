'use client';

import React, { useEffect, useState } from 'react';
import { Download, Sparkles, Star, Palette, Volume2 } from 'lucide-react';
import { TopBar } from '@/components/shell/TopBar';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { HERO_BADGES } from '@/data/badges';
import { db } from '@/lib/db/dexie';
import type { ArtworkRecord } from '@/types/learning';
import { useAppStore } from '@/store/useAppStore';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export default function HeroBasePage() {
  const { activeProfileId, profile, hydrated, selectedHeroId } = useAppStore();
  const [artworks, setArtworks] = useState<ArtworkRecord[]>([]);
  const [totalStars, setTotalStars] = useState(0);
  const [heroPose, setHeroPose] = useState<'idle' | 'cheer' | 'beam'>('cheer');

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

  const crystals = profile.energyCrystals;
  const rankInfo =
    crystals >= 300
      ? { title: '光之国永恒传奇大师', nextTarget: 300, pct: 100 }
      : crystals >= 150
        ? { title: '银河传说光之指挥官', nextTarget: 300, pct: Math.round(((crystals - 150) / 150) * 100) }
        : crystals >= 60
          ? { title: '星际守护光之队长', nextTarget: 150, pct: Math.round(((crystals - 60) / 90) * 100) }
          : { title: '星辉见习小战士', nextTarget: 60, pct: Math.round((crystals / 60) * 100) };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-10">
      <TopBar backHref="/" backLabel="返回星海大厅" title="🏆 我的光之基地" />

      {/* Hero Profile Banner with Real Chosen Ultraman */}
      <section className="cosmic-card flex flex-wrap items-center justify-between gap-6 rounded-[2rem] p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <button
            type="button"
            onClick={() => {
              setHeroPose('beam');
              sfx.playStarCollect();
              void ttsClient.speakHero(
                `${profile.nickname}已经收集了${crystals}颗光之晶石和${totalStars}颗星星，真是超级棒的${rankInfo.title}！`,
              );
              window.setTimeout(() => setHeroPose('cheer'), 1200);
            }}
            className="focus:outline-none"
          >
            <UltraCharacterImage
              characterId={selectedHeroId}
              pose={heroPose}
              customAvatar={profile.customHeroAvatar}
              size={130}
              showNameTag
            />
          </button>
          <div className="min-w-[220px] flex-1">
            <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-black text-amber-200">
              🏅 {rankInfo.title}
            </span>
            <h1 className="mt-1.5 text-2xl font-black text-white sm:text-3xl">
              {profile.nickname}
            </h1>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-2xl bg-sky-500/20 px-3.5 py-2 text-sm font-black text-sky-200 sm:text-base">
                <Sparkles className="h-4 w-4 text-amber-300 sm:h-5 sm:w-5" />
                光之晶石：{crystals}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500/20 px-3.5 py-2 text-sm font-black text-amber-200 sm:text-base">
                <Star className="h-4 w-4 fill-amber-300 text-amber-300 sm:h-5 sm:w-5" />
                光之星总计：{totalStars}
              </span>
            </div>

            {/* Hero Rank Upgrade Progress Bar */}
            <div className="mt-3 max-w-sm">
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-sky-200/85">
                <span>军衔升级进度</span>
                <span>
                  {rankInfo.pct >= 100
                    ? '已达最高传说军衔！'
                    : `距下一军衔还差 ${Math.max(0, rankInfo.nextTarget - crystals)} 晶石`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 via-sky-400 to-emerald-400 transition-all"
                  style={{ width: `${Math.max(6, rankInfo.pct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Voiced Hero Badge Wall */}
      <section className="cosmic-card rounded-[2rem] p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-amber-300 sm:text-xl">
            ⚡ 英雄徽章收集墙 ({profile.unlockedBadges.length} / {HERO_BADGES.length})
          </h2>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-300">
            <Volume2 className="h-3.5 w-3.5" />
            点徽章可听奥特曼语音点评
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {HERO_BADGES.map((badge) => {
            const unlocked = profile.unlockedBadges.includes(badge.id);
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => {
                  sfx.playStarCollect();
                  void ttsClient.speakHero(
                    unlocked
                      ? `恭喜你已经解锁了${badge.title}徽章！${badge.description}`
                      : `${badge.title}徽章正在等你解锁！加油：${badge.description}`,
                  );
                }}
                className={`kid-btn flex flex-col items-center rounded-2xl border p-4 text-center transition-all ${
                  unlocked
                    ? 'border-amber-300/60 bg-gradient-to-b from-amber-400/20 to-slate-900/90 shadow-lg hover:scale-[1.03]'
                    : 'border-slate-700/60 bg-slate-900/50 opacity-55 grayscale hover:opacity-80'
                }`}
              >
                <span className="text-4xl">{badge.emoji}</span>
                <div className="mt-2 text-sm font-black text-white">{badge.title}</div>
                <p className="mt-1 text-xs leading-snug text-slate-300">{badge.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Starry Artwork Gallery */}
      <section className="cosmic-card rounded-[2rem] p-5 sm:p-6">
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
