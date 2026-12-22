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
import { characterVoiceBank } from '@/lib/audio/characterVoiceBank';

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
  voiceEnabled: boolean;
  sfxEnabled: boolean;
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
  setVoiceEnabled: (enabled: boolean) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setSpeechRate: (rate: number) => void;
  tickTimer: () => void;
  extendEyeCareTime: (minutes: number) => void;
  resetTodayTimer: () => void;
  finishRestBreak: () => void;
  triggerSync: () => Promise<void>;
}

function getTodayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

function getTodayStorageKey(profileId: string): string {
  return `starry-timer:${profileId}:${getTodayDateString()}`;
}

function getTodayBonusStorageKey(profileId: string): string {
  return `starry-timer-bonus:${profileId}:${getTodayDateString()}`;
}

function readStoredInt(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(key);
    const val = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function writeStoredInt(key: string, value: number) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(Math.max(0, Math.round(value))));
  } catch {
    // Ignore private-mode quota issues
  }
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
  voiceEnabled: true,
  sfxEnabled: true,
  speechRate: 1.0,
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

      const todaySeconds = readStoredInt(getTodayStorageKey(active.id));
      const bonusMinutesToday = readStoredInt(getTodayBonusStorageKey(active.id));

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

      const voiceEnabled = active.audioPrefs?.voiceEnabled ?? true;
      const sfxEnabled = active.audioPrefs?.sfxEnabled ?? true;
      ttsClient.setMuted(!voiceEnabled);
      characterVoiceBank.setMuted(!voiceEnabled);
      sfx.setMuted(!sfxEnabled);

      set({
        hydrated: true,
        activeProfileId: active.id,
        profile: active,
        profiles: allProfiles,
        selectedHeroId: savedHero,
        voiceMode: ttsClient.getVoiceMode(),
        voiceEnabled,
        sfxEnabled,
        muted: !voiceEnabled && !sfxEnabled,
        todaySeconds,
        bonusMinutesToday,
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
    const todaySeconds = readStoredInt(getTodayStorageKey(target.id));
    const bonusMinutesToday = readStoredInt(getTodayBonusStorageKey(target.id));
    const monsters = await db.wrongMonsters.where('profileId').equals(target.id).toArray();
    set({
      activeProfileId: target.id,
      profile: target,
      todaySeconds,
      bonusMinutesToday,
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
    const nextMuted = !get().muted;
    const nextEnabled = !nextMuted;
    ttsClient.setMuted(nextMuted);
    sfx.setMuted(nextMuted);
    characterVoiceBank.setMuted(nextMuted);
    set({ muted: nextMuted, voiceEnabled: nextEnabled, sfxEnabled: nextEnabled });
  },

  setVoiceEnabled: (enabled: boolean) => {
    ttsClient.setMuted(!enabled);
    characterVoiceBank.setMuted(!enabled);
    set((s) => ({
      voiceEnabled: enabled,
      muted: !enabled && !s.sfxEnabled,
    }));
  },

  setSfxEnabled: (enabled: boolean) => {
    sfx.setMuted(!enabled);
    set((s) => ({
      sfxEnabled: enabled,
      muted: !s.voiceEnabled && !enabled,
    }));
  },

  setSpeechRate: (rate: number) => {
    const clamped = Math.max(0.75, Math.min(1.25, rate));
    ttsClient.setGlobalRate(clamped);
    set({ speechRate: clamped });
  },

  tickTimer: () => {
    const state = get();
    if (!state.audioUnlocked || state.timerState === 'resting') return;
    // Pause eye-care countdown while tab is backgrounded or parent is inside /parent settings
    if (typeof document !== 'undefined' && document.hidden) return;
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/parent')) return;

    const nextSeconds = state.todaySeconds + 1;
    const limitSeconds = (state.profile.dailyLimitMinutes + state.bonusMinutesToday) * 60;
    const remaining = limitSeconds - nextSeconds;

    let nextTimerState: TimerState = 'normal';
    if (remaining <= 0) {
      nextTimerState = 'resting';
      characterVoiceBank.playRealColorTimer();
      void ttsClient.speakHero(
        '嘀咚嘀咚！胸口的光之计时器闪烁啦！光之战士要去看看远处、喝口水补充能量哦！',
      );
    } else if (remaining <= 120) {
      if (state.timerState === 'normal') {
        characterVoiceBank.playRealColorTimer();
      }
      nextTimerState = 'warning';
    }

    if (nextSeconds % 5 === 0 || remaining <= 0) {
      writeStoredInt(getTodayStorageKey(state.activeProfileId), nextSeconds);
    }

    set({ todaySeconds: nextSeconds, timerState: nextTimerState });
  },

  extendEyeCareTime: (minutes: number) => {
    const safeMinutes = Math.max(1, Math.round(minutes));
    set((s) => {
      // Guarantee the new limit is ALWAYS at least (todaySeconds + safeMinutes*60),
      // even if todaySeconds exceeded dailyLimitMinutes before/after reload!
      const currentLimitSec = (s.profile.dailyLimitMinutes + s.bonusMinutesToday) * 60;
      const targetLimitSec = Math.max(currentLimitSec, s.todaySeconds) + safeMinutes * 60;
      const nextBonus = Math.max(
        0,
        Math.ceil(targetLimitSec / 60) - s.profile.dailyLimitMinutes,
      );
      writeStoredInt(getTodayBonusStorageKey(s.activeProfileId), nextBonus);
      writeStoredInt(getTodayStorageKey(s.activeProfileId), s.todaySeconds);
      return {
        bonusMinutesToday: nextBonus,
        timerState: 'normal',
      };
    });
    sfx.playStarCollect();
  },

  resetTodayTimer: () => {
    set((s) => {
      writeStoredInt(getTodayStorageKey(s.activeProfileId), 0);
      writeStoredInt(getTodayBonusStorageKey(s.activeProfileId), 0);
      return {
        todaySeconds: 0,
        bonusMinutesToday: 0,
        timerState: 'normal',
      };
    });
    sfx.playStarCollect();
  },

  finishRestBreak: () => {
    get().extendEyeCareTime(10);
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
