'use client';

import { create } from 'zustand';
import type { ChildProfile, SyncConnectionState } from '@/types/learning';
import {
  createDefaultProfile,
  db,
  DEFAULT_PROFILE_ID,
  ensureDefaultProfile,
} from '@/lib/db/dexie';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { syncWithSupabase } from '@/lib/supabase/sync';
import { ttsClient, type VoiceMode } from '@/lib/audio/ttsClient';
import { sfx } from '@/lib/audio/sfx';

export type TimerState = 'normal' | 'warning' | 'resting';

interface AppState {
  hydrated: boolean;
  activeProfileId: string;
  profile: ChildProfile;
  profiles: ChildProfile[];
  selectedHeroId: string;
  voiceMode: VoiceMode;
  audioUnlocked: boolean;
  muted: boolean;
  speechRate: number;
  todaySeconds: number;
  bonusMinutesToday: number;
  timerState: TimerState;
  syncState: SyncConnectionState;
  syncMessage: string;
  escapedMonsterCount: number;

  hydrate: () => Promise<void>;
  refreshProfileData: () => Promise<void>;
  switchProfile: (profileId: string) => Promise<void>;
  createNewProfile: (nickname: string, ageMonths?: number) => Promise<ChildProfile>;
  setSelectedHeroId: (heroId: string) => void;
  setVoiceMode: (mode: VoiceMode) => void;
  unlockAudio: () => void;
  toggleMute: () => void;
  setSpeechRate: (rate: number) => void;
  tickTimer: () => void;
  extendEyeCareTime: (minutes: number) => void;
  finishRestBreak: () => void;
  triggerSync: () => Promise<void>;
}

function getTodayStorageKey(profileId: string): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
  return `starry-timer:${profileId}:${ymd}`;
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  activeProfileId: DEFAULT_PROFILE_ID,
  profile: createDefaultProfile(DEFAULT_PROFILE_ID, '小小光之战士'),
  profiles: [],
  selectedHeroId: 'tiga',
  voiceMode: 'auto',
  audioUnlocked: false,
  muted: false,
  speechRate: 0.95,
  todaySeconds: 0,
  bonusMinutesToday: 0,
  timerState: 'normal',
  syncState: isSupabaseConfigured() ? 'idle' : 'local_only',
  syncMessage: isSupabaseConfigured() ? '已配置云端同步' : '本地离线优先模式',
  escapedMonsterCount: 0,

  hydrate: async () => {
    try {
      await ensureDefaultProfile();
      const allProfiles = await db.profiles.toArray();
      const savedId =
        typeof window !== 'undefined'
          ? window.localStorage.getItem('starry-active-profile') || DEFAULT_PROFILE_ID
          : DEFAULT_PROFILE_ID;
      const active =
        allProfiles.find((p) => p.id === savedId) ?? allProfiles[0] ?? (await ensureDefaultProfile());

      let todaySeconds = 0;
      if (typeof window !== 'undefined') {
        const raw = window.localStorage.getItem(getTodayStorageKey(active.id));
        todaySeconds = raw ? Number.parseInt(raw, 10) || 0 : 0;
      }

      const escapedMonsterCount = await db.wrongMonsters
        .where('[profileId+status]')
        .equals([active.id, 'escaped'])
        .count()
        .catch(async () => {
          const all = await db.wrongMonsters.where('profileId').equals(active.id).toArray();
          return all.filter((m) => m.status === 'escaped').length;
        });

      const savedHero =
        typeof window !== 'undefined'
          ? window.localStorage.getItem('starry-selected-hero') || 'tiga'
          : 'tiga';

      set({
        hydrated: true,
        activeProfileId: active.id,
        profile: active,
        profiles: allProfiles,
        selectedHeroId: savedHero,
        voiceMode: ttsClient.getVoiceMode(),
        todaySeconds,
        escapedMonsterCount,
        syncState: isSupabaseConfigured() ? 'idle' : 'local_only',
      });
    } catch {
      set({ hydrated: true });
    }
  },

  refreshProfileData: async () => {
    const { activeProfileId } = get();
    const [allProfiles, active, monsters] = await Promise.all([
      db.profiles.toArray(),
      db.profiles.get(activeProfileId),
      db.wrongMonsters.where('profileId').equals(activeProfileId).toArray(),
    ]);
    const escapedMonsterCount = monsters.filter((m) => m.status === 'escaped').length;
    set({
      profiles: allProfiles,
      profile: active ?? get().profile,
      escapedMonsterCount,
    });
  },

  switchProfile: async (profileId: string) => {
    const target = await db.profiles.get(profileId);
    if (!target) return;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('starry-active-profile', target.id);
    }
    const raw =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(getTodayStorageKey(target.id))
        : null;
    const todaySeconds = raw ? Number.parseInt(raw, 10) || 0 : 0;
    const monsters = await db.wrongMonsters.where('profileId').equals(target.id).toArray();
    set({
      activeProfileId: target.id,
      profile: target,
      todaySeconds,
      bonusMinutesToday: 0,
      timerState: 'normal',
      escapedMonsterCount: monsters.filter((m) => m.status === 'escaped').length,
    });
  },

  createNewProfile: async (nickname: string, ageMonths: number = 60) => {
    const cleanName = nickname.trim().slice(0, 16) || '小星际学员';
    const id = `student-${String(Date.now()).slice(-6)}`;
    const profile = createDefaultProfile(id, cleanName);
    profile.ageMonths = ageMonths;
    await db.profiles.put(profile);
    const allProfiles = await db.profiles.toArray();
    set({ profiles: allProfiles });
    await get().switchProfile(profile.id);
    return profile;
  },

  setSelectedHeroId: (heroId: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('starry-selected-hero', heroId);
    }
    set({ selectedHeroId: heroId });
  },

  setVoiceMode: (mode: VoiceMode) => {
    ttsClient.setVoiceMode(mode);
    set({ voiceMode: mode });
  },

  unlockAudio: () => {
    sfx.unlock();
    set({ audioUnlocked: true });
  },

  toggleMute: () => {
    const next = !get().muted;
    ttsClient.setMuted(next);
    sfx.setMuted(next);
    set({ muted: next });
  },

  setSpeechRate: (rate: number) => {
    const clamped = Math.max(0.75, Math.min(1.25, rate));
    ttsClient.setGlobalRate(clamped);
    set({ speechRate: clamped });
  },

  tickTimer: () => {
    const state = get();
    if (!state.audioUnlocked || state.timerState === 'resting') return;
    const nextSeconds = state.todaySeconds + 1;
    const limitSeconds = (state.profile.dailyLimitMinutes + state.bonusMinutesToday) * 60;
    const remaining = limitSeconds - nextSeconds;

    let nextTimerState: TimerState = 'normal';
    if (remaining <= 0) {
      nextTimerState = 'resting';
      sfx.playTimerBlink();
      void ttsClient.speakHero(
        '嘀咚嘀咚！胸口的光之计时器闪烁啦！光之战士要去看看远处、喝口水补充能量哦！',
      );
    } else if (remaining <= 120) {
      if (state.timerState === 'normal') {
        sfx.playTimerBlink();
      }
      nextTimerState = 'warning';
    }

    if (typeof window !== 'undefined' && nextSeconds % 5 === 0) {
      window.localStorage.setItem(getTodayStorageKey(state.activeProfileId), String(nextSeconds));
    }

    set({ todaySeconds: nextSeconds, timerState: nextTimerState });
  },

  extendEyeCareTime: (minutes: number) => {
    set((s) => ({
      bonusMinutesToday: s.bonusMinutesToday + minutes,
      timerState: 'normal',
    }));
    sfx.playStarCollect();
  },

  finishRestBreak: () => {
    set((s) => ({
      bonusMinutesToday: s.bonusMinutesToday + 10,
      timerState: 'normal',
    }));
    sfx.playStarCollect();
    void ttsClient.speakHero('能量补充完毕！我们继续星际探险吧！');
  },

  triggerSync: async () => {
    if (!isSupabaseConfigured()) {
      set({ syncState: 'local_only', syncMessage: '本地离线优先模式' });
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      set({ syncState: 'offline', syncMessage: '当前离线，记录已安全存在本地' });
      return;
    }
    set({ syncState: 'syncing', syncMessage: '正在同步星海云端档案...' });
    const res = await syncWithSupabase();
    if (res.status === 'synced') {
      set({ syncState: 'synced', syncMessage: res.message });
      await get().refreshProfileData();
    } else if (res.status === 'local_only') {
      set({ syncState: 'local_only', syncMessage: res.message });
    } else if (res.status === 'unauthenticated') {
      set({ syncState: 'idle', syncMessage: res.message });
    } else {
      set({ syncState: 'error', syncMessage: res.message });
    }
  },
}));
