'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Shield,
  Users,
  BookOpen,
  Bug,
  Settings,
  Cloud,
  Download,
  Upload,
  RefreshCw,
  Trash2,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { TopBar } from '@/components/shell/TopBar';
import {
  addOfflineParentMonster,
  db,
  enqueueSync,
  getAllBackupData,
  resetProfileProgressData,
  restoreFromBackupBundle,
} from '@/lib/db/dexie';
import {
  exportBackupJson,
  exportMistakesCsv,
  exportSessionsCsv,
  parseBackupJson,
  triggerBrowserDownload,
} from '@/lib/backup/exporter';
import { ERROR_TYPE_LABELS } from '@/lib/learning/mastery';
import { KNOWLEDGE_POINTS, KNOWLEDGE_MAP } from '@/data/knowledgeGraph';
import { SUBJECTS, SUBJECT_MAP } from '@/data/subjects';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { SubjectId, VoiceRole } from '@/types/curriculum';
import {
  DEFAULT_ROLE_VOICES,
  getVoiceLabel,
  ROLE_VOICE_PRESETS,
} from '@/lib/audio/voiceCatalog';
import type {
  ChapterProgress,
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

type ParentTab = 'overview' | 'knowledge' | 'mistakes' | 'settings' | 'sync';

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
  const [capabilities, setCapabilities] = useState<CapabilitiesPayload | null>(null);
  const [isSecureCtx, setIsSecureCtx] = useState(false);

  // Forms
  const [newChildName, setNewChildName] = useState('');
  const [editNickname, setEditNickname] = useState('');
  const [newPin, setNewPin] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');

  // Offline paper mistake form
  const [offlineSubject, setOfflineSubject] = useState<SubjectId>('math');
  const [offlineKpId, setOfflineKpId] = useState('math.add_sub_5');
  const [offlinePrompt, setOfflinePrompt] = useState('');
  const [offlineStudentAns, setOfflineStudentAns] = useState('');
  const [offlineCorrectAns, setOfflineCorrectAns] = useState('');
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
    const [p, m, w, s] = await Promise.all([
      db.chapterProgress.where('profileId').equals(activeProfileId).toArray(),
      db.knowledgeMastery.where('profileId').equals(activeProfileId).toArray(),
      db.wrongMonsters.where('profileId').equals(activeProfileId).toArray(),
      db.studySessions.where('profileId').equals(activeProfileId).toArray(),
    ]);
    setProgresses(p);
    setMasteries(m);
    setMonsters(w);
    setSessions(s);
  };

  useEffect(() => {
    setIsSecureCtx(typeof window !== 'undefined' && Boolean(window.isSecureContext));
    setRoleVoices(ttsClient.getRoleVoices());
    void characterVoiceBank.listCustomAudioIds().then(setCustomAudioIds);
    void fetch('/api/capabilities')
      .then((r) => r.json())
      .then((data: { capabilities?: CapabilitiesPayload }) => {
        if (data.capabilities) setCapabilities(data.capabilities);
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

  const stats = useMemo(() => {
    const totalSeconds = sessions.reduce((sum, s) => sum + s.durationSeconds, 0);
    const totalQ = sessions.reduce((sum, s) => sum + s.totalQuestions, 0);
    const independentQ = sessions.reduce((sum, s) => sum + s.independentQuestions, 0);
    const independentRate = totalQ > 0 ? Math.round((independentQ / totalQ) * 100) : 100;
    const escapedCount = monsters.filter((m) => m.status === 'escaped').length;
    const capturedCount = monsters.filter((m) => m.status === 'captured').length;
    return {
      totalMinutes: Math.max(0, Math.round(totalSeconds / 60)),
      sessionCount: sessions.length,
      independentRate,
      escapedCount,
      capturedCount,
    };
  }, [sessions, monsters]);

  const updateProfilePatch = async (patch: Partial<typeof profile>) => {
    const updated = {
      ...profile,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await db.profiles.put(updated);
    await enqueueSync('child_profiles', updated.id, updated as unknown as Record<string, unknown>);
    await refreshProfileData();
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

  const handleAddOfflineMonster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offlinePrompt.trim() || !offlineCorrectAns.trim()) return;
    const subjInfo = SUBJECT_MAP[offlineSubject];
    await addOfflineParentMonster({
      profileId: activeProfileId,
      subject: offlineSubject,
      knowledgePointId: offlineKpId,
      promptSnapshot: offlinePrompt.trim(),
      studentAnswer: offlineStudentAns.trim() || '纸质练习错题',
      correctAnswer: offlineCorrectAns.trim(),
      monsterType: subjInfo.monsterType,
    });
    setOfflinePrompt('');
    setOfflineStudentAns('');
    setOfflineCorrectAns('');
    await loadData();
    await refreshProfileData();
    showToast('已生成一只新的线下错题小怪兽！孩子可在「怪兽捕捉录」中复习它。');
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
    showToast(mode === 'signup' ? '家庭账号已注册！' : '云端账号登录成功，开始同步...');
    await triggerSync();
  };

  if (!unlocked) {
    return (
      <main className="mx-auto max-w-4xl">
        <TopBar backHref="/" backLabel="返回星海大厅" title="🛡️ 家长专属中心" />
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
              进入家长看板
            </button>
          </form>
        </div>
      </main>
    );
  }

  const kpOptionsForOffline = KNOWLEDGE_POINTS.filter((kp) => kp.subject === offlineSubject);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-12">
      <TopBar backHref="/" backLabel="返回儿童端" title="🛡️ 家长课业辅导与规划看板" />

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-2xl border border-emerald-400/50 bg-slate-900/95 px-5 py-3 text-sm font-bold text-emerald-200 shadow-2xl">
          ✅ {toast}
        </div>
      )}

      {/* Navigation Tabs (horizontal swipe on mobile) */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        {(
          [
            { id: 'overview', label: '成长概览 & 档案', icon: Users },
            { id: 'knowledge', label: '知识点 & 幼小衔接', icon: BookOpen },
            { id: 'mistakes', label: '错题 & 线下录入', icon: Bug },
            { id: 'settings', label: '护眼、语音 & 自检', icon: Settings },
            { id: 'sync', label: '云端同步 & 备份', icon: Cloud },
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

      {/* ================= TAB 1: OVERVIEW ================= */}
      {tab === 'overview' && (
        <div className="flex flex-col gap-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="cosmic-card rounded-3xl p-5">
              <div className="text-xs font-bold text-sky-300">累计学习时长 / 次数</div>
              <div className="mt-2 text-3xl font-black text-white">
                {stats.totalMinutes} 分钟
              </div>
              <div className="mt-1 text-xs text-slate-400">共完成 {stats.sessionCount} 次探索</div>
            </div>
            <div className="cosmic-card rounded-3xl p-5">
              <div className="text-xs font-bold text-emerald-300">首次独立完成率</div>
              <div className="mt-2 text-3xl font-black text-emerald-300">
                {stats.independentRate}%
              </div>
              <div className="mt-1 text-xs text-slate-400">区分独立做对 vs 支架提示完成</div>
            </div>
            <div className="cosmic-card rounded-3xl p-5">
              <div className="text-xs font-bold text-purple-300">错题小怪兽状态</div>
              <div className="mt-2 text-3xl font-black text-white">
                待收服 {stats.escapedCount} / 已收服 {stats.capturedCount}
              </div>
              <div className="mt-1 text-xs text-slate-400">按 1/3/7/14 天间隔巩固</div>
            </div>
            <div className="cosmic-card rounded-3xl p-5">
              <div className="text-xs font-bold text-amber-300">当前成就能量</div>
              <div className="mt-2 text-3xl font-black text-amber-300">
                {profile.energyCrystals} 晶石
              </div>
              <div className="mt-1 text-xs text-slate-400">
                已解锁 {profile.unlockedBadges.length} 枚英雄徽章
              </div>
            </div>
          </div>

          {/* Learning Profile Summary (Strengths / Weak Points / Error Patterns) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="cosmic-card rounded-3xl p-5">
              <h3 className="text-base font-black text-emerald-300">🌟 优势掌握项 (Strengths)</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.learningProfile.strengths.length > 0 ? (
                  profile.learningProfile.strengths.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">完成更多章节后自动生成优势画像</span>
                )}
              </div>
            </div>

            <div className="cosmic-card rounded-3xl p-5">
              <h3 className="text-base font-black text-amber-300">🎯 建议强化项 (Weak Points)</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.learningProfile.weakPoints.length > 0 ? (
                  profile.learningProfile.weakPoints.map((w) => (
                    <span
                      key={w}
                      className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200"
                    >
                      {w}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">目前暂无薄弱知识点，状态很棒！</span>
                )}
              </div>
            </div>

            <div className="cosmic-card rounded-3xl p-5">
              <h3 className="text-base font-black text-rose-300">🔍 高频错误模式 (Error Patterns)</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.learningProfile.errorPatterns.length > 0 ? (
                  profile.learningProfile.errorPatterns.map((ep) => (
                    <span
                      key={ep}
                      className="rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-200"
                    >
                      {ep}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">暂无明显重复错因模式</span>
                )}
              </div>
            </div>
          </div>

          {/* Multi-Child Profile Manager */}
          <div className="cosmic-card rounded-3xl p-5">
            <h3 className="mb-3 text-base font-black text-white">
              👨‍👦 多孩子学习档案切换（仅用小名保护隐私）
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              {profiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void switchProfile(p.id)}
                  className={`rounded-2xl border px-4 py-2 text-sm font-bold ${
                    p.id === activeProfileId
                      ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {p.nickname} ({p.id})
                </button>
              ))}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newChildName}
                  onChange={(e) => setNewChildName(e.target.value)}
                  placeholder="新建学员小名..."
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newChildName.trim()) return;
                    await createNewProfile(newChildName.trim());
                    setNewChildName('');
                    showToast('已创建并切换到新学员档案');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-4 py-2 text-sm font-black text-slate-950"
                >
                  <Plus className="h-4 w-4" />
                  新建档案
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: KNOWLEDGE GRAPH & STAGE 2 ================= */}
      {tab === 'knowledge' && (
        <div className="flex flex-col gap-4">
          <div className="cosmic-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
            <div>
              <h3 className="text-lg font-black text-white">🚀 阶段二「幼小衔接」总开关</h3>
              <p className="mt-1 text-sm text-slate-300">
                开启后，孩子可在五大学科星图解锁 20 以内凑十法、一年级高频字、CVC 自然拼读等进阶章节。
              </p>
            </div>
            <button
              type="button"
              data-testid="toggle-stage2-btn"
              onClick={() => void updateProfilePatch({ stage2Unlocked: !profile.stage2Unlocked })}
              className={`rounded-2xl px-6 py-3 text-base font-black transition-all ${
                profile.stage2Unlocked
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-slate-700 text-slate-200'
              }`}
            >
              {profile.stage2Unlocked ? '✅ 已开启幼小衔接' : '🔒 当前关闭（点击开启）'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                subjectFilter === 'all' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              全部学科
            </button>
            {SUBJECTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubjectFilter(s.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                  subjectFilter === s.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {s.emoji} {s.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {KNOWLEDGE_POINTS.filter(
              (kp) => subjectFilter === 'all' || kp.subject === subjectFilter,
            ).map((kp) => {
              const m = masteries.find((x) => x.knowledgePointId === kp.id);
              const score = m?.masteryScore ?? 0;
              return (
                <div key={kp.id} className="cosmic-card rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-300">
                      {SUBJECT_MAP[kp.subject].emoji} {kp.category} ·{' '}
                      {kp.stageId === 'stage-1-middle' ? '中班阶段一' : '幼小衔接阶段二'}
                    </span>
                    <span className="text-sm font-black text-amber-300">
                      {m ? `掌握度 ${score}%` : '未开始'}
                    </span>
                  </div>
                  <div className="mt-1 text-base font-black text-white">{kp.title}</div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    💡 家长陪伴建议：{kp.parentTip}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 3: MISTAKES & OFFLINE ENTRY ================= */}
      {tab === 'mistakes' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Add Offline Paper Mistake Monster */}
          <form
            onSubmit={(e) => void handleAddOfflineMonster(e)}
            className="cosmic-card flex flex-col gap-3 rounded-3xl p-5 lg:col-span-5"
          >
            <h3 className="text-lg font-black text-amber-300">📝 添加线下纸质错题小怪兽</h3>
            <p className="text-xs text-slate-300">
              把线下口算卡、绘本或描红本里孩子常错的题目填进来，它会立刻变成一只小怪兽出现在孩子的「怪兽捕捉录」中！
            </p>

            <label className="text-xs font-bold text-sky-200">
              学科
              <select
                value={offlineSubject}
                onChange={(e) => {
                  const s = e.target.value as SubjectId;
                  setOfflineSubject(s);
                  const firstKp = KNOWLEDGE_POINTS.find((k) => k.subject === s);
                  if (firstKp) setOfflineKpId(firstKp.id);
                }}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-bold text-sky-200">
              关联知识点
              <select
                value={offlineKpId}
                onChange={(e) => setOfflineKpId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                {kpOptionsForOffline.map((kp) => (
                  <option key={kp.id} value={kp.id}>
                    {kp.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-bold text-sky-200">
              题目描述（不要填孩子真实姓名等隐私）
              <input
                type="text"
                required
                value={offlinePrompt}
                onChange={(e) => setOfflinePrompt(e.target.value)}
                data-testid="offline-mistake-prompt"
                placeholder="例如：8 可以分成 3 和几？"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold text-sky-200">
                孩子当时答成
                <input
                  type="text"
                  value={offlineStudentAns}
                  onChange={(e) => setOfflineStudentAns(e.target.value)}
                  placeholder="例如：4"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="text-xs font-bold text-sky-200">
                正确答案
                <input
                  type="text"
                  required
                  value={offlineCorrectAns}
                  onChange={(e) => setOfflineCorrectAns(e.target.value)}
                  data-testid="offline-mistake-answer"
                  placeholder="例如：5"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>

            <button
              type="submit"
              data-testid="offline-mistake-submit"
              className="kid-btn mt-2 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 py-3 text-base font-black text-slate-950"
            >
              👾 生成错题小怪兽
            </button>
          </form>

          {/* Mistake List */}
          <div className="cosmic-card flex flex-col gap-3 rounded-3xl p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">全部错题记录 ({monsters.length})</h3>
              <button
                type="button"
                onClick={handleExportMistakes}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/20 px-3.5 py-2 text-xs font-bold text-sky-200"
              >
                <Download className="h-4 w-4" />
                导出错题 CSV
              </button>
            </div>

            {monsters.length === 0 ? (
              <div className="rounded-2xl bg-slate-900/70 p-8 text-center text-sm text-slate-400">
                目前还没有错题记录，学习过程中答错或手动录入后都会在这里归档。
              </div>
            ) : (
              <div className="flex max-h-[460px] flex-col gap-2.5 overflow-y-auto pr-1">
                {monsters.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-3.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-white">
                        {SUBJECT_MAP[m.subject].emoji} {m.monsterName} ·{' '}
                        {KNOWLEDGE_MAP[m.knowledgePointId]?.title ?? m.knowledgePointId}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          m.status === 'captured'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {m.status === 'captured' ? '已收服' : `待复习 (${m.consecutiveCorrect}/2)`}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-200">{m.promptSnapshot}</p>
                    <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-slate-400">
                      <span>孩子作答：{m.studentAnswer}</span>
                      <span className="text-emerald-300">正确答案：{m.correctAnswer}</span>
                      <span>错因：{ERROR_TYPE_LABELS[m.errorType]}</span>
                      <span>下次复习：{new Date(m.nextReviewAt).toLocaleDateString('zh-CN')}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 4: SETTINGS & CAPABILITIES ================= */}
      {tab === 'settings' && (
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
                  onClick={() => void updateProfilePatch({ nickname: editNickname.trim() || '小小光之战士' })}
                  className="rounded-xl bg-sky-400 px-4 py-2 text-sm font-black text-slate-950"
                >
                  保存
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
                  <strong className="text-sky-300">{profile.dailyLimitMinutes + bonusMinutesToday}</strong> 分钟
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
                语音播报引擎模式（推荐「⚡ 智能混合」优先阿里云百炼真人语音）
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

            {/* Interactive DashScope Voice Studio */}
            <div className="rounded-2xl border border-sky-400/30 bg-slate-900/75 p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-amber-300">
                    🎙️ 百炼 AI 角色音色工坊（可现场切换并试听）
                  </div>
                  <div className="text-[11px] text-slate-400">
                    已去除 0.96x 变速失真并自动清理旧缓存，选好后所有课程即时生效
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      ttsClient.resetRoleVoices();
                      setRoleVoices(ttsClient.getRoleVoices());
                      sfx.playTap();
                      showToast('已恢复推荐高自然度音色（凯 / 乖小妹 / 詹妮弗）');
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
                      showToast(`已清空 ${cleared} 条本地语音缓存，下次将重新获取最新百炼原声！`);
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
                    { role: 'hero', label: `🦸 奥特曼英雄 (${ROLE_VOICE_PRESETS.hero.length}种)` },
                    { role: 'guide', label: `✨ 星宝与绘本朗读 (${ROLE_VOICE_PRESETS.guide.length}种)` },
                    { role: 'english', label: `🔤 英语自然拼读 (${ROLE_VOICE_PRESETS.english.length}种)` },
                  ] as const
                ).map(({ role, label }) => {
                  const presets = ROLE_VOICE_PRESETS[role];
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
                        value={selectedId}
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

            <div>
              <div className="mb-1.5 text-xs font-bold text-sky-300">
                AI 语音朗读语速：{speechRate.toFixed(2)}x{' '}
                <span className="font-normal text-slate-400">（建议 1.00x 原声最自然）</span>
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

            <div>
              <div className="mb-1.5 text-xs font-bold text-sky-300">
                家长自定义光之英雄头像（仅存在本地设备，家庭自用彩蛋）
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-sky-200 hover:bg-slate-700">
                  上传图片替换英雄头像
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                </label>
                {profile.customHeroAvatar && (
                  <button
                    type="button"
                    onClick={() => void updateProfilePatch({ customHeroAvatar: undefined })}
                    className="rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-300"
                  >
                    恢复原创星辉战士
                  </button>
                )}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-bold text-sky-300">
                自定义 4 位家长 PIN（留空则使用默认乘法锁 6×7）
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="4位数字"
                  className="w-32 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    void updateProfilePatch({ parentPin: newPin.length === 4 ? newPin : undefined });
                    setNewPin('');
                  }}
                  className="rounded-xl bg-slate-700 px-4 py-2 text-xs font-bold text-white"
                >
                  更新/清除 PIN
                </button>
              </div>
            </div>
          </div>

          {/* System Capabilities Self-Check */}
          <div className="cosmic-card flex flex-col gap-3 rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black text-white">🩺 系统能力实时自检</h3>
              <button
                type="button"
                onClick={async () => {
                  sfx.unlock();
                  ttsClient.unlockFromUserGesture();
                  sfx.playStarCollect();
                  await ttsClient.speakHero('你好呀！我是迪迦奥特曼，现在的百炼原声听起来自然清晰吗？');
                  const snap = ttsClient.getSnapshot();
                  showToast(
                    snap.lastProvider.includes('dashscope')
                      ? `✅ 百炼原声正常：${getVoiceLabel(snap.lastVoice)} (${snap.lastVoice})`
                      : snap.lastEngine === 'online-mp3'
                        ? `⚠️ 当前触发了云端兜底语音 (${snap.lastProvider})，请检查百炼额度或网络`
                        : snap.lastEngine === 'browser-speech'
                          ? '📱 当前使用设备内置系统语音（如需百炼原声请切换到「智能混合」模式）'
                          : '已触发播报，请确认手机未静音并调大媒体音量。',
                  );
                }}
                className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 shadow"
              >
                🔊 一键测试语音与音效
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between rounded-2xl bg-slate-900/80 p-3.5">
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

              <div className="flex items-center justify-between rounded-2xl bg-slate-900/80 p-3.5">
                <div>
                  <div className="font-bold text-white">本地离线汉字笔顺库</div>
                  <div className="text-xs text-slate-400">hanzi-writer-data 本地接口免外网依赖</div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {capabilities?.hanziStrokeData.localReady ? '已就绪' : '待检'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-slate-900/80 p-3.5">
                <div>
                  <div className="font-bold text-white">英文跟读麦克风安全上下文</div>
                  <div className="text-xs text-slate-400">
                    {isSecureCtx
                      ? '当前处于安全上下文 (HTTPS / localhost)，支持录音回放'
                      : '当前为局域网 HTTP，已自动切换星光节拍跟读；部署到免费 HTTPS (如 Vercel) 后可开启录音'}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                    isSecureCtx
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {isSecureCtx ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                  {isSecureCtx ? '可用' : '节拍模式'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-slate-900/80 p-3.5">
                <div>
                  <div className="font-bold text-white">Supabase 云端同步</div>
                  <div className="text-xs text-slate-400">{syncMessage}</div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    capabilities?.supabase.configured
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-sky-500/20 text-sky-200'
                  }`}
                >
                  {capabilities?.supabase.configured ? '云端已配置' : '本地优先模式'}
                </span>
              </div>
            </div>

            {/* Built-in 16 Character Ultimate Audio Library & Custom MP3 Override */}
            <div className="mt-2 rounded-2xl border border-amber-400/30 bg-slate-900/80 p-3.5">
              <div className="text-xs font-black text-amber-300">
                ⚡ 16 位奥特曼/怪兽必杀技内置原声库（0延迟、不耗 AI 额度）
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                已内置 10 段特摄原版战吼/怪兽咆哮音效 + 16 套角色专属静态台词语音；您也可随时导入电视原声 MP3 替换任意角色！
              </p>

              <div className="mt-2.5 flex flex-col gap-2">
                <select
                  value={selectedAudioHeroId}
                  onChange={(e) => setSelectedAudioHeroId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white"
                >
                  {ULTRAMAN_ENCYCLOPEDIA.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}（{u.signatureMove}）
                      {customAudioIds.includes(u.id) ? ' · 已自定义原声' : ''}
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
                      void characterVoiceBank.playUltimate(
                        entry.id,
                        getMoveTheme(entry).sfxStyle,
                      );
                    }}
                    className="rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-black text-slate-950"
                  >
                    🔊 试听当前必杀原声
                  </button>

                  <label className="cursor-pointer rounded-xl bg-sky-500/20 px-3.5 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/35">
                    📂 导入自定义原声 MP3/WAV
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        await characterVoiceBank.saveCustomAudio(selectedAudioHeroId, file);
                        const ids = await characterVoiceBank.listCustomAudioIds();
                        setCustomAudioIds(ids);
                        showToast(`已为该角色绑定自定义原声音频（${file.name}）！`);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  {customAudioIds.includes(selectedAudioHeroId) && (
                    <button
                      type="button"
                      onClick={async () => {
                        await characterVoiceBank.clearCustomAudio(selectedAudioHeroId);
                        const ids = await characterVoiceBank.listCustomAudioIds();
                        setCustomAudioIds(ids);
                        showToast('已恢复为系统内置原声');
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
      )}

      {/* ================= TAB 5: CLOUD SYNC & BACKUP ================= */}
      {tab === 'sync' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Supabase Cloud Sync */}
          <div className="cosmic-card flex flex-col gap-4 rounded-3xl p-5">
            <h3 className="text-lg font-black text-white">☁️ Supabase 云端多设备同步</h3>
            <div className="rounded-2xl bg-slate-900/80 p-3.5 text-sm text-sky-200">
              当前状态：<strong>{syncState}</strong> — {syncMessage}
            </div>

            {isSupabaseConfigured() ? (
              cloudUserEmail ? (
                <div className="space-y-3">
                  <div className="text-sm text-emerald-300">已登录家庭云账号：{cloudUserEmail}</div>
                  <div className="flex gap-2">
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
                        await getSupabaseClient()?.auth.signOut();
                        setCloudUserEmail(null);
                        showToast('已退出云端账号，本地数据完好保留');
                      }}
                      className="rounded-2xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-300"
                    >
                      退出登录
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
              <div className="rounded-2xl border border-sky-400/30 bg-slate-900/75 p-4 text-xs leading-relaxed text-slate-300">
                <div className="mb-1.5 font-bold text-sky-200">
                  3 步免费开通云端同步（当前已完整保存于本地 IndexedDB）：
                </div>
                <ol className="list-inside list-decimal space-y-1">
                  <li>在 Supabase 免费创建项目，打开 SQL Editor 执行本项目中的 <code>supabase/migrations/0001_init.sql</code>。</li>
                  <li>复制 <code>.env.example</code> 为 <code>.env.local</code>，填入 <code>NEXT_PUBLIC_SUPABASE_URL</code> 与 <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>。</li>
                  <li>重启服务后回到本页面用家长邮箱登录，即可自动跨 iPad / 电脑双向同步！</li>
                </ol>
              </div>
            )}
          </div>

          {/* Local Backup, Safe CSV Export & Reset */}
          <div className="cosmic-card flex flex-col gap-4 rounded-3xl p-5">
            <h3 className="text-lg font-black text-white">💾 本地数据主权 · 导出与恢复</h3>
            <p className="text-xs text-slate-300">
              所有导出文件均严格脱敏、不含 API Key，且 CSV 报表已做防 Excel 公式注入转义。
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
                导出错题记录 CSV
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

            <div className="mt-2 rounded-2xl border border-rose-500/35 bg-rose-950/30 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-black text-rose-300">清理测试数据 / 重置当前档案</div>
                  <div className="text-xs text-rose-200/75">
                    家长试玩验收完成后可一键清零，让孩子从全新的星海开启正式记录。
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('确认清空当前学员的所有测试进度、错题和画作吗？')) return;
                    await resetProfileProgressData(activeProfileId);
                    await refreshProfileData();
                    await loadData();
                    showToast('当前学员档案已重置为全新状态！');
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
      )}
    </main>
  );
}
