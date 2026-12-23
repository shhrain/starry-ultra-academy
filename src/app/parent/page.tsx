'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  BookOpen,
  Layers,
  CalendarCheck,
  Award,
  Settings,
  Download,
  Upload,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Volume2,
  Music,
} from 'lucide-react';
import { TopBar } from '@/components/shell/TopBar';
import { OverviewAndReportTab } from '@/components/parent/OverviewAndReportTab';
import { CourseManagerTab } from '@/components/parent/CourseManagerTab';
import { KnowledgeReviewTab } from '@/components/parent/KnowledgeReviewTab';
import { StudyPlanTab } from '@/components/parent/StudyPlanTab';
import { GrowthArchiveTab } from '@/components/parent/GrowthArchiveTab';
import {
  addOfflineParentMonster,
  db,
  enqueueSync,
  getAllBackupData,
  getOrBuildTodayPlan,
  markMonsterAsMisTap,
  resetDailyPlanToAuto,
  resetProfileProgressData,
  restoreFromBackupBundle,
  saveCustomDailyPlan,
} from '@/lib/db/dexie';
import {
  exportBackupJson,
  exportMistakesCsv,
  exportSessionsCsv,
  parseBackupJson,
  triggerBrowserDownload,
} from '@/lib/backup/exporter';
import { buildWeeklyGrowthReport } from '@/lib/engine/reportEngine';
import { SUBJECT_MAP } from '@/data/subjects';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { signOutAndClearCloudCache } from '@/lib/supabase/sync';
import type { SubjectId, VoiceRole } from '@/types/curriculum';
import {
  DEFAULT_ROLE_VOICES,
  getRoleVoicePresets,
  getVoiceLabel,
  type CatalogProvider,
} from '@/lib/audio/voiceCatalog';
import type {
  AnswerRecord,
  ArtworkRecord,
  ChapterProgress,
  DailyPlanRecord,
  KnowledgeMastery,
  StudySessionLog,
  WrongMonsterRecord,
} from '@/types/learning';
import { useAppStore } from '@/store/useAppStore';
import { ttsClient } from '@/lib/audio/ttsClient';
import { sfx } from '@/lib/audio/sfx';
import { ULTRAMAN_ENCYCLOPEDIA } from '@/data/ultramanEncyclopedia';
import { CHARACTER_AUDIO_SPECS, characterVoiceBank } from '@/lib/audio/characterVoiceBank';
import { getMoveTheme } from '@/components/fx/moveThemes';

type ParentTab = 'overview' | 'courses' | 'knowledge' | 'plan' | 'archive' | 'settings';

interface CapabilitiesPayload {
  tts: { provider: string; label: string; configured: boolean; fallbackAvailable: boolean };
  supabase: { configured: boolean; mode: string };
  hanziStrokeData: { localReady: boolean };
}

export default function ParentPortalPage() {
  const {
    activeProfileId,
    profile,
    profiles,
    hydrated,
    switchProfile,
    createNewProfile,
    refreshProfileData,
    speechRate,
    setSpeechRate,
    voiceMode,
    setVoiceMode,
    voiceEnabled,
    sfxEnabled,
    setVoiceEnabled,
    setSfxEnabled,
    todaySeconds,
    bonusMinutesToday,
    extendEyeCareTime,
    resetTodayTimer,
    syncState,
    syncMessage,
    triggerSync,
  } = useAppStore();

  // Parent Lock Gate (multiplication or custom 4-digit PIN)
  const [unlocked, setUnlocked] = useState(false);
  const [gateInput, setGateInput] = useState('');
  const [gateError, setGateError] = useState('');

  const [tab, setTab] = useState<ParentTab>('overview');
  const [progresses, setProgresses] = useState<ChapterProgress[]>([]);
  const [masteries, setMasteries] = useState<KnowledgeMastery[]>([]);
  const [monsters, setMonsters] = useState<WrongMonsterRecord[]>([]);
  const [sessions, setSessions] = useState<StudySessionLog[]>([]);
  const [answerRecords, setAnswerRecords] = useState<AnswerRecord[]>([]);
  const [artworks, setArtworks] = useState<ArtworkRecord[]>([]);
  const [todayPlan, setTodayPlan] = useState<DailyPlanRecord | null>(null);
  const [capabilities, setCapabilities] = useState<CapabilitiesPayload | null>(null);
  const [isSecureCtx, setIsSecureCtx] = useState(false);

  // Forms
  const [newChildName, setNewChildName] = useState('');
  const [editNickname, setEditNickname] = useState('');
  const [newPin, setNewPin] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Supabase Auth form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [roleVoices, setRoleVoices] = useState<Record<VoiceRole, string>>(() => ({
    ...DEFAULT_ROLE_VOICES,
  }));
  const [selectedAudioHeroId, setSelectedAudioHeroId] = useState<string>('tiga');
  const [customAudioIds, setCustomAudioIds] = useState<string[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    const [p, m, w, s, a, arts, plan] = await Promise.all([
      db.chapterProgress.where('profileId').equals(activeProfileId).toArray(),
      db.knowledgeMastery.where('profileId').equals(activeProfileId).toArray(),
      db.wrongMonsters.where('profileId').equals(activeProfileId).toArray(),
      db.studySessions.where('profileId').equals(activeProfileId).toArray(),
      db.answerRecords.where('profileId').equals(activeProfileId).toArray(),
      db.artworks.where('profileId').equals(activeProfileId).toArray(),
      getOrBuildTodayPlan(activeProfileId),
    ]);
    setProgresses(p);
    setMasteries(m);
    setMonsters(w);
    setSessions(s);
    setAnswerRecords(a);
    setArtworks(arts.sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime()));
    setTodayPlan(plan);
  };

  useEffect(() => {
    setIsSecureCtx(typeof window !== 'undefined' && Boolean(window.isSecureContext));
    setRoleVoices(ttsClient.getRoleVoices());
    void characterVoiceBank.listCustomAudioIds().then(setCustomAudioIds);
    void fetch('/api/capabilities')
      .then((r) => r.json())
      .then((data: { capabilities?: CapabilitiesPayload }) => {
        if (data.capabilities) {
          setCapabilities(data.capabilities);
          const srvProvider: CatalogProvider =
            data.capabilities.tts.provider === 'gemini'
              ? 'gemini'
              : data.capabilities.tts.provider === 'azure'
                ? 'azure'
                : 'dashscope';
          ttsClient.setActiveProvider(srvProvider);
          setRoleVoices(ttsClient.getRoleVoices());
        }
      })
      .catch(() => {});

    const supa = getSupabaseClient();
    if (supa) {
      void supa.auth.getUser().then(({ data }) => {
        setCloudUserEmail(data.user?.email ?? null);
      });
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    setEditNickname(profile.nickname);
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfileId, hydrated, profile.nickname]);

  const expectedGateAnswer = profile.parentPin ? profile.parentPin : '42';

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (gateInput.trim() === expectedGateAnswer) {
      setUnlocked(true);
      setGateError('');
    } else {
      setGateError(profile.parentPin ? 'PIN 码不正确，请重试' : '答案不对哦，6 × 7 = 42');
    }
  };

  const weeklyReport = useMemo(
    () =>
      buildWeeklyGrowthReport({
        sessions,
        answerRecords,
        masteries,
        progresses,
        artworks,
        monsters,
      }),
    [sessions, answerRecords, masteries, progresses, artworks, monsters],
  );

  const totalMinutesAllTime = useMemo(
    () => Math.round(sessions.reduce((sum, s) => sum + s.durationSeconds, 0) / 60),
    [sessions],
  );

  const updateProfilePatch = async (patch: Partial<typeof profile>) => {
    const updated = {
      ...profile,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await db.profiles.put(updated);
    await enqueueSync('child_profiles', updated.id, updated as unknown as Record<string, unknown>);
    await refreshProfileData();
    await loadData();
    showToast('设置已保存！');
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void updateProfilePatch({ customHeroAvatar: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportMistakes = () => {
    const csv = exportMistakesCsv(monsters);
    triggerBrowserDownload(`starry-mistakes-${activeProfileId}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('错题 CSV 报表已下载（已启用防公式注入安全转义）');
  };

  const handleExportSessions = () => {
    const csv = exportSessionsCsv(sessions);
    triggerBrowserDownload(`starry-sessions-${activeProfileId}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('学习记录 CSV 报表已下载');
  };

  const handleExportJson = async () => {
    const all = await getAllBackupData();
    const json = exportBackupJson(all);
    triggerBrowserDownload(
      `starry-academy-backup-${new Date().toISOString().slice(0, 10)}.json`,
      json,
      'application/json;charset=utf-8',
    );
    showToast('全量 JSON 备份包已导出（不含任何密钥凭据）');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const bundle = parseBackupJson(text);
      await restoreFromBackupBundle(bundle);
      await refreshProfileData();
      await loadData();
      showToast(`已成功恢复备份（${bundle.profiles.length} 个档案）！`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '导入失败，请检查文件格式');
    }
  };

  const handleCloudAuth = async (mode: 'signin' | 'signup') => {
    const supa = getSupabaseClient();
    if (!supa || !email.trim() || !password.trim()) return;
    const res =
      mode === 'signup'
        ? await supa.auth.signUp({ email: email.trim(), password })
        : await supa.auth.signInWithPassword({ email: email.trim(), password });
    if (res.error) {
      showToast(`登录失败：${res.error.message}`);
      return;
    }
    setCloudUserEmail(res.data.user?.email ?? email.trim());
    showToast(mode === 'signup' ? '家庭账号已注册！' : '云端账号登录成功，开始双向同步...');
    await triggerSync();
    await loadData();
  };

  if (!unlocked) {
    return (
      <main className="mx-auto max-w-4xl">
        <TopBar backHref="/" backLabel="返回光之基地" title="🛡️ 家长管理中心" />
        <div className="cosmic-card mx-auto mt-10 max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
            <Lock className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-black text-white">家长验证入口</h1>
          <p className="mt-2 text-sm text-slate-300">
            {profile.parentPin
              ? '请输入您设置的 4 位家长 PIN 码'
              : '为防止小朋友误操作，请回答简单乘法题：6 × 7 = ?'}
          </p>
          <form onSubmit={handleUnlock} className="mt-5 flex flex-col gap-3">
            <input
              type="password"
              inputMode="numeric"
              value={gateInput}
              onChange={(e) => setGateInput(e.target.value)}
              data-testid="parent-gate-input"
              placeholder={profile.parentPin ? '输入 4 位 PIN' : '请输入 42'}
              className="rounded-2xl border border-sky-400/40 bg-slate-900 px-4 py-3 text-center text-xl font-bold text-white"
            />
            {gateError && <div className="text-xs font-bold text-rose-400">{gateError}</div>}
            <button
              type="submit"
              data-testid="parent-gate-submit"
              className="kid-btn rounded-2xl bg-gradient-to-r from-sky-400 to-indigo-500 py-3 text-lg font-black text-slate-950"
            >
              进入家长管理中心
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-12">
      <TopBar backHref="/" backLabel="返回儿童端" title="🛡️ 家长管理与成长控制中心 (V2.0)" />

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl border border-emerald-400/50 bg-slate-900/95 px-5 py-3 text-sm font-bold text-emerald-200 shadow-2xl">
          ✅ {toast}
        </div>
      )}

      {/* 6-Module Control Center Tabs */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        {(
          [
            { id: 'overview', label: '概览 & 本周报告', icon: Users },
            { id: 'courses', label: '课程管理', icon: Layers },
            { id: 'knowledge', label: '知识点 & 错题', icon: BookOpen },
            { id: 'plan', label: '每日学习计划', icon: CalendarCheck },
            { id: 'archive', label: '成长档案', icon: Award },
            { id: 'settings', label: '护眼、语音 & 云同步', icon: Settings },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              data-testid={`parent-tab-${t.id}`}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 py-2.5 text-xs font-black transition-all sm:gap-2 sm:px-4 sm:text-sm ${
                tab === t.id
                  ? 'bg-sky-400 text-slate-950 shadow-md'
                  : 'bg-slate-800/85 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: OVERVIEW & WEEKLY REPORT ================= */}
      {tab === 'overview' && (
        <OverviewAndReportTab
          profile={profile}
          profiles={profiles}
          activeProfileId={activeProfileId}
          report={weeklyReport}
          totalMinutesAllTime={totalMinutesAllTime}
          totalSessionsAllTime={sessions.length}
          newChildName={newChildName}
          onChangeNewChildName={setNewChildName}
          onSwitchProfile={switchProfile}
          onCreateProfile={async (name) => {
            await createNewProfile(name);
            setNewChildName('');
            showToast('已创建并切换到新学员档案');
          }}
        />
      )}

      {/* ================= TAB 2: COURSE MANAGEMENT ================= */}
      {tab === 'courses' && (
        <CourseManagerTab profile={profile} onUpdateProfile={updateProfilePatch} />
      )}

      {/* ================= TAB 3: 5-STATE KNOWLEDGE & MISTAKES ================= */}
      {tab === 'knowledge' && (
        <KnowledgeReviewTab
          masteries={masteries}
          monsters={monsters}
          onAddOfflineMonster={async (input) => {
            const subjInfo = SUBJECT_MAP[input.subject];
            await addOfflineParentMonster({
              profileId: activeProfileId,
              subject: input.subject,
              knowledgePointId: input.knowledgePointId,
              promptSnapshot: input.promptSnapshot,
              studentAnswer: input.studentAnswer,
              correctAnswer: input.correctAnswer,
              monsterType: subjInfo.monsterType,
            });
            await loadData();
            await refreshProfileData();
            showToast('已生成一只新的线下错题小怪兽！');
          }}
          onMarkMisTap={async (monsterId) => {
            await markMonsterAsMisTap(monsterId);
            await loadData();
            await refreshProfileData();
            showToast('已标记为平板误触，不再计入薄弱项！');
          }}
          onExportMistakes={handleExportMistakes}
        />
      )}

      {/* ================= TAB 4: DAILY STUDY PLAN CUSTOMIZER ================= */}
      {tab === 'plan' && (
        <StudyPlanTab
          profile={profile}
          todayPlan={todayPlan}
          onSaveCustomPlan={async (chapterIds) => {
            const updated = await saveCustomDailyPlan(activeProfileId, chapterIds);
            setTodayPlan(updated);
            showToast(`已保存今日 ${updated.tasks.length} 项定制任务，儿童首页已实时更新！`);
          }}
          onResetAutoPlan={async () => {
            const fresh = await resetDailyPlanToAuto(activeProfileId);
            setTodayPlan(fresh);
            showToast('已恢复为系统智能推荐任务！');
          }}
        />
      )}

      {/* ================= TAB 5: GROWTH ARCHIVE ================= */}
      {tab === 'archive' && (
        <GrowthArchiveTab profile={profile} artworks={artworks} sessions={sessions} />
      )}

      {/* ================= TAB 6: SETTINGS, VOICE STUDIO & CLOUD SYNC ================= */}
      {tab === 'settings' && (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="cosmic-card flex flex-col gap-4 rounded-3xl p-5">
              <h3 className="text-lg font-black text-white">⚙️ 护眼、语音与英雄个性化</h3>

              <div>
                <div className="mb-1.5 text-xs font-bold text-sky-300">孩子小名</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editNickname}
                    onChange={(e) => setEditNickname(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void updateProfilePatch({ nickname: editNickname.trim() || '小小光之战士' })
                    }
                    className="rounded-xl bg-sky-400 px-4 py-2 text-sm font-black text-slate-950"
                  >
                    保存
                  </button>
                </div>
              </div>

              {/* Independent Voice vs SFX Controls (PRD Section 7) */}
              <div>
                <div className="mb-1.5 text-xs font-bold text-sky-300">
                  声音通道独立开关（可单独关闭音效或语音）
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="toggle-voice-channel"
                    onClick={() => {
                      const next = !voiceEnabled;
                      setVoiceEnabled(next);
                      void updateProfilePatch({
                        audioPrefs: { voiceEnabled: next, sfxEnabled },
                      });
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black ${
                      voiceEnabled
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                    语音播报：{voiceEnabled ? '已开启' : '已关闭'}
                  </button>
                  <button
                    type="button"
                    data-testid="toggle-sfx-channel"
                    onClick={() => {
                      const next = !sfxEnabled;
                      setSfxEnabled(next);
                      void updateProfilePatch({
                        audioPrefs: { voiceEnabled, sfxEnabled: next },
                      });
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black ${
                      sfxEnabled
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    <Music className="h-4 w-4" />
                    互动音效：{sfxEnabled ? '已开启' : '已关闭'}
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-sky-300">
                  每日护眼提醒时长（胸口光之计时器上限）
                </div>
                <div className="flex gap-2">
                  {[10, 15, 20, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => void updateProfilePatch({ dailyLimitMinutes: m })}
                      className={`flex-1 rounded-xl py-2.5 text-sm font-black ${
                        profile.dailyLimitMinutes === m
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {m} 分钟
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/80 px-3 py-2 text-xs">
                  <span className="text-slate-300">
                    今日已学 <strong className="text-amber-300">{Math.round(todaySeconds / 60)}</strong> /{' '}
                    <strong className="text-sky-300">
                      {profile.dailyLimitMinutes + bonusMinutesToday}
                    </strong>{' '}
                    分钟
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        extendEyeCareTime(15);
                        showToast('已为今日护眼计时续时 +15 分钟（刷新不丢失）！');
                      }}
                      className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-bold text-emerald-200 hover:bg-emerald-500/35"
                    >
                      +15分钟续时
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetTodayTimer();
                        showToast('已重置今日护眼计时器为 0 分钟！');
                      }}
                      className="rounded-lg bg-slate-800 px-2.5 py-1 font-bold text-sky-200 hover:bg-slate-700"
                    >
                      重置今日计时
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-sky-300">
                  语音播报引擎模式（推荐「⚡ 智能混合」优先云端神经网络真人语音）
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'auto', label: '⚡ 智能混合' },
                      { id: 'cloud', label: '☁️ 仅云端AI' },
                      { id: 'native', label: '📱 本机离线' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setVoiceMode(m.id);
                        sfx.playTap();
                        void ttsClient.speakHero('已切换语音模式，现在听起来自然清晰吗？');
                      }}
                      className={`rounded-xl py-2 text-xs font-black ${
                        voiceMode === m.id
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Provider-Aware Neural Voice Studio (Gemini / Azure / DashScope) */}
              {(() => {
                const activeProvider: CatalogProvider =
                  capabilities?.tts.provider === 'gemini'
                    ? 'gemini'
                    : capabilities?.tts.provider === 'azure'
                      ? 'azure'
                      : 'dashscope';
                const activePresets = getRoleVoicePresets(activeProvider);
                const totalVoiceCount =
                  activePresets.hero.length +
                  activePresets.guide.length +
                  activePresets.english.length;
                return (
                  <div className="rounded-2xl border border-sky-400/30 bg-slate-900/75 p-3.5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-black text-amber-300">
                          {activeProvider === 'gemini'
                            ? `🎙️ Google Gemini TTS 角色音色工坊（${totalVoiceCount} 种原生情感声线，现场试听）`
                            : activeProvider === 'azure'
                              ? `🎙️ 微软 Azure Neural 角色音色工坊（${totalVoiceCount} 种官方情感人声，现场试听）`
                              : `🎙️ 百炼 AI 角色音色工坊（${totalVoiceCount} 种分组人声，现场切换即试听）`}
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            ttsClient.resetRoleVoices();
                            setRoleVoices(ttsClient.getRoleVoices());
                            sfx.playTap();
                            showToast(
                              activeProvider === 'gemini'
                                ? '已恢复推荐 Gemini 音色（Puck / Aoede / Kore）'
                                : activeProvider === 'azure'
                                  ? '已恢复推荐 Azure 音色（云希 / 晓伊 / Ana）'
                                  : '已恢复推荐高自然度音色（凯 / 乖小妹 / 詹妮弗）',
                            );
                          }}
                          className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-sky-200 hover:bg-slate-700"
                        >
                          恢复推荐
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const cleared = await ttsClient.clearAudioCache();
                            sfx.playTap();
                            showToast(`已清空 ${cleared} 条本地语音缓存！`);
                          }}
                          className="rounded-lg bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/35"
                        >
                          清空缓存
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      {(
                        [
                          { role: 'hero', label: `🦸 奥特曼英雄 (${activePresets.hero.length}种)` },
                          { role: 'guide', label: `✨ 星宝与绘本朗读 (${activePresets.guide.length}种)` },
                          { role: 'english', label: `🔤 英语自然拼读 (${activePresets.english.length}种)` },
                        ] as const
                      ).map(({ role, label }) => {
                        const presets = activePresets[role];
                        const selectedId = roleVoices[role];
                        const activePreset = presets.find((p) => p.id === selectedId) ?? presets[0];
                        const groups = Array.from(new Set(presets.map((p) => p.group)));
                        return (
                          <div key={role} className="rounded-xl bg-slate-950/70 p-2.5">
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-white">{label}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  sfx.unlock();
                                  ttsClient.unlockFromUserGesture();
                                  void ttsClient.speak(activePreset.sampleText, {
                                    voiceRole: role,
                                    voiceOverride: activePreset.id,
                                  });
                                }}
                                className="rounded-lg bg-amber-400/20 px-2.5 py-1 text-[11px] font-black text-amber-200 hover:bg-amber-400/35"
                              >
                                🔊 试听
                              </button>
                            </div>
                            <select
                              value={activePreset.id}
                              onChange={(e) => {
                                const nextVoice = e.target.value;
                                ttsClient.setRoleVoice(role, nextVoice);
                                setRoleVoices(ttsClient.getRoleVoices());
                                const chosen = presets.find((p) => p.id === nextVoice);
                                if (chosen) {
                                  void ttsClient.speak(chosen.sampleText, {
                                    voiceRole: role,
                                    voiceOverride: chosen.id,
                                  });
                                }
                              }}
                              data-testid={`voice-select-${role}`}
                              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-sky-100"
                            >
                              {groups.map((grp) => (
                                <optgroup key={grp} label={grp}>
                                  {presets
                                    .filter((p) => p.group === grp)
                                    .map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.name}
                                      </option>
                                    ))}
                                </optgroup>
                              ))}
                            </select>
                            <div className="mt-1 text-[11px] text-slate-400">{activePreset.tagline}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div>
                <div className="mb-1.5 text-xs font-bold text-sky-300">
                  AI 语音朗读语速：{speechRate.toFixed(2)}x
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.15}
                  step={0.05}
                  value={speechRate}
                  onChange={(e) => setSpeechRate(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 text-xs font-bold text-sky-300">自定义英雄头像</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="cursor-pointer rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-slate-700">
                      上传图片
                      <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                    </label>
                    {profile.customHeroAvatar && (
                      <button
                        type="button"
                        onClick={() => void updateProfilePatch({ customHeroAvatar: undefined })}
                        className="rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-300"
                      >
                        恢复默认
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-xs font-bold text-sky-300">自定义 4 位 PIN</div>
                  <div className="flex gap-1.5">
                    <input
                      type="password"
                      maxLength={4}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="4位数字"
                      className="w-24 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void updateProfilePatch({ parentPin: newPin.length === 4 ? newPin : undefined });
                        setNewPin('');
                      }}
                      className="rounded-xl bg-slate-700 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      保存
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Capabilities Self-Check + 16 Ultimate Audio Overrides */}
            <div className="cosmic-card flex flex-col gap-3 rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-black text-white">🩺 系统能力实时自检</h3>
                <button
                  type="button"
                  onClick={async () => {
                    sfx.unlock();
                    ttsClient.unlockFromUserGesture();
                    sfx.playStarCollect();
                    await ttsClient.speakHero('你好呀！我是迪迦奥特曼，现在的神经网络真人语音听起来自然清晰吗？');
                    const snap = ttsClient.getSnapshot();
                    showToast(
                      snap.lastProvider.includes('gemini')
                        ? `✅ Google Gemini TTS 正常：${getVoiceLabel(snap.lastVoice)} (${snap.lastVoice})`
                        : snap.lastProvider.includes('azure')
                          ? `✅ Azure 官方 Neural 正常：${getVoiceLabel(snap.lastVoice)} (${snap.lastVoice})`
                          : snap.lastProvider.includes('dashscope')
                            ? `✅ 百炼原声正常：${getVoiceLabel(snap.lastVoice)} (${snap.lastVoice})`
                            : '已触发语音自检播报',
                    );
                  }}
                  className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow"
                >
                  🔊 一键测试语音
                </button>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between rounded-2xl bg-slate-900/80 p-3">
                  <div>
                    <div className="font-bold text-white">在线 AI 语音引擎</div>
                    <div className="text-xs text-slate-400">
                      {capabilities?.tts.label ?? '检测中...'}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {capabilities?.tts.configured ? '就绪' : '浏览器兜底'}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-slate-900/80 p-3">
                  <div>
                    <div className="font-bold text-white">本地离线汉字笔顺库</div>
                    <div className="text-xs text-slate-400">43 字离线笔顺打包免外网依赖</div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {capabilities?.hanziStrokeData.localReady ? '已就绪' : '待检'}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-slate-900/80 p-3">
                  <div>
                    <div className="font-bold text-white">英文跟读麦克风安全上下文</div>
                    <div className="text-xs text-slate-400">
                      {isSecureCtx ? 'HTTPS 安全上下文，支持录音回放' : '局域网 HTTP 节拍模式'}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                      isSecureCtx
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {isSecureCtx ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    {isSecureCtx ? '可用' : '节拍模式'}
                  </span>
                </div>
              </div>

              {/* 16 Character Ultimate Audio Bank */}
              <div className="rounded-2xl border border-amber-400/30 bg-slate-900/80 p-3.5">
                <div className="text-xs font-black text-amber-300">
                  ⚡ 16 位奥特曼/怪兽必杀技热血内置原声库
                </div>
                <div className="mt-2 flex flex-col gap-2">
                  <select
                    value={selectedAudioHeroId}
                    onChange={(e) => setSelectedAudioHeroId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white"
                  >
                    {ULTRAMAN_ENCYCLOPEDIA.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}（{u.signatureMove}）
                        {customAudioIds.includes(u.id) ? ' · 已自定义' : ''}
                      </option>
                    ))}
                  </select>
                  <div className="rounded-xl bg-slate-950/75 px-3 py-2 text-[11px] text-sky-200">
                    台词：“{CHARACTER_AUDIO_SPECS[selectedAudioHeroId]?.battleLine}”
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const entry = ULTRAMAN_ENCYCLOPEDIA.find((u) => u.id === selectedAudioHeroId);
                        if (!entry) return;
                        sfx.unlock();
                        void characterVoiceBank.playUltimate(entry.id, getMoveTheme(entry).sfxStyle);
                      }}
                      className="rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-black text-slate-950"
                    >
                      🔊 试听必杀原声
                    </button>
                    <label className="cursor-pointer rounded-xl bg-sky-500/20 px-3.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/35">
                      📂 导入自定义 MP3
                      <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          await characterVoiceBank.saveCustomAudio(selectedAudioHeroId, file);
                          setCustomAudioIds(await characterVoiceBank.listCustomAudioIds());
                          showToast(`已绑定自定义原声（${file.name}）！`);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {customAudioIds.includes(selectedAudioHeroId) && (
                      <button
                        type="button"
                        onClick={async () => {
                          await characterVoiceBank.clearCustomAudio(selectedAudioHeroId);
                          setCustomAudioIds(await characterVoiceBank.listCustomAudioIds());
                          showToast('已恢复内置原声');
                        }}
                        className="rounded-xl bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-200"
                      >
                        恢复内置
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Cloud Sync (Supabase + Storage artworks) & Local Data Backup */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="cosmic-card flex flex-col gap-4 rounded-3xl p-5">
              <h3 className="text-lg font-black text-white">☁️ Supabase 云端同步（含画作 Storage 私有桶）</h3>
              <div className="rounded-2xl bg-slate-900/80 p-3.5 text-sm text-sky-200">
                当前状态：<strong>{syncState}</strong> — {syncMessage}
              </div>

              {isSupabaseConfigured() ? (
                cloudUserEmail ? (
                  <div className="space-y-3">
                    <div className="text-sm text-emerald-300">已登录家庭云账号：{cloudUserEmail}</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void triggerSync()}
                        className="kid-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-400 px-5 py-2.5 text-sm font-black text-slate-950"
                      >
                        <RefreshCw className="h-4 w-4" />
                        立即双向同步
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await signOutAndClearCloudCache();
                          setCloudUserEmail(null);
                          showToast('已安全退出云端账号并清理本地同步缓存！');
                        }}
                        className="rounded-2xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-300"
                      >
                        安全退出登录
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="家长邮箱"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                    />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="密码（至少6位）"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCloudAuth('signin')}
                        className="flex-1 rounded-xl bg-sky-400 py-2.5 text-sm font-black text-slate-950"
                      >
                        登录同步
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCloudAuth('signup')}
                        className="flex-1 rounded-xl bg-slate-800 py-2.5 text-sm font-bold text-white"
                      >
                        注册家庭账号
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <div className="rounded-2xl border border-sky-400/30 bg-slate-900/75 p-4 text-xs text-slate-300">
                  当前未配置 Supabase 环境变量，全部记录已安全保存在本机 IndexedDB 中。
                </div>
              )}
            </div>

            <div className="cosmic-card flex flex-col gap-4 rounded-3xl p-5">
              <h3 className="text-lg font-black text-white">💾 本地数据主权 · 导出、恢复与隐私</h3>
              <p className="text-xs text-slate-300">
                本系统仅供家庭专属使用，不设公开排行榜与陌生人社交；导出文件严格脱敏、不含 API Key。
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void handleExportJson()}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-sm font-black text-slate-950"
                >
                  <Download className="h-4 w-4" />
                  导出全量 JSON 备份
                </button>
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-sky-500/25 py-3 text-sm font-black text-sky-100 hover:bg-sky-500/40">
                  <Upload className="h-4 w-4" />
                  从 JSON 备份恢复
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleImportJson(e)}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleExportMistakes}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-800 py-3 text-sm font-bold text-slate-100"
                >
                  <Download className="h-4 w-4" />
                  导出错题 CSV
                </button>
                <button
                  type="button"
                  onClick={handleExportSessions}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-800 py-3 text-sm font-bold text-slate-100"
                >
                  <Download className="h-4 w-4" />
                  导出学习日志 CSV
                </button>
              </div>

              <div className="rounded-2xl border border-rose-500/35 bg-rose-950/30 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-black text-rose-300">重置当前档案进度</div>
                    <div className="text-xs text-rose-200/75">
                      清空试玩测试记录，从全新的星海开启正式陪伴。
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm('确认清空当前学员的所有测试进度、错题和画作吗？')) return;
                      await resetProfileProgressData(activeProfileId);
                      await refreshProfileData();
                      await loadData();
                      showToast('当前学员档案已重置！');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-black text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                    重置档案
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
