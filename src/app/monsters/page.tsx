'use client';

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, CheckCircle2, Volume2, Sparkles, X } from 'lucide-react';
import { TopBar } from '@/components/shell/TopBar';
import type { HeroPose } from '@/components/characters/LightHeroSvg';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { db, enqueueSync, refreshLearningProfileSummary } from '@/lib/db/dexie';
import { applyMonsterAttempt, ERROR_TYPE_LABELS } from '@/lib/learning/mastery';
import { SUBJECT_MAP } from '@/data/subjects';
import type { WrongMonsterRecord } from '@/types/learning';
import { useAppStore } from '@/store/useAppStore';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export default function MonsterArenaPage() {
  const { activeProfileId, profile, hydrated, refreshProfileData, triggerSync } = useAppStore();
  const [tab, setTab] = useState<'escaped' | 'captured'>('escaped');
  const [monsters, setMonsters] = useState<WrongMonsterRecord[]>([]);
  const [activeBattle, setActiveBattle] = useState<WrongMonsterRecord | null>(null);
  const [heroPose, setHeroPose] = useState<HeroPose>('idle');
  const [battleFeedback, setBattleFeedback] = useState<string | null>(null);
  const [showAnswerReveal, setShowAnswerReveal] = useState(false);

  const loadMonsters = async () => {
    const list = await db.wrongMonsters.where('profileId').equals(activeProfileId).toArray();
    list.sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());
    setMonsters(list);
  };

  useEffect(() => {
    if (!hydrated) return;
    void loadMonsters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfileId, hydrated]);

  const escaped = monsters.filter((m) => m.status === 'escaped');
  const captured = monsters.filter((m) => m.status === 'captured');

  const startBattle = (monster: WrongMonsterRecord) => {
    setActiveBattle(monster);
    setHeroPose('idle');
    setBattleFeedback(null);
    setShowAnswerReveal(false);
    sfx.playTap();
    void ttsClient.speakHero(
      `发现淘气怪兽${monster.monsterName}！题目是：${monster.promptSnapshot}。想一想正确的答案是什么吧！`,
    );
  };

  const resolveBattle = async (success: boolean) => {
    if (!activeBattle) return;
    const updated = applyMonsterAttempt(activeBattle, {
      profileId: activeProfileId,
      subject: activeBattle.subject,
      chapterId: activeBattle.chapterId,
      knowledgePointId: activeBattle.knowledgePointId,
      questionKey: activeBattle.questionKey,
      monsterType: activeBattle.monsterType,
      promptSnapshot: activeBattle.promptSnapshot,
      studentAnswer: success ? activeBattle.correctAnswer : '复习再练',
      correctAnswer: activeBattle.correctAnswer,
      errorType: activeBattle.errorType,
      source: activeBattle.source,
      payload: activeBattle.payload,
      isCorrectReview: success,
    });

    await db.wrongMonsters.put(updated);
    await enqueueSync('wrong_monsters', updated.id, updated as unknown as Record<string, unknown>);

    if (success) {
      setHeroPose('beam');
      sfx.playBeamShot();

      const currentProfile = await db.profiles.get(activeProfileId);
      if (currentProfile) {
        const badges = new Set(currentProfile.unlockedBadges);
        if (updated.status === 'captured') badges.add('badge-monster-tamer');
        const nextProfile = {
          ...currentProfile,
          energyCrystals: currentProfile.energyCrystals + (updated.status === 'captured' ? 15 : 8),
          unlockedBadges: Array.from(badges),
          updatedAt: new Date().toISOString(),
        };
        await db.profiles.put(nextProfile);
        await enqueueSync('child_profiles', nextProfile.id, nextProfile as unknown as Record<string, unknown>);
      }

      if (updated.status === 'captured') {
        try {
          void confetti({ particleCount: 90, spread: 78, origin: { y: 0.6 } });
        } catch {
          // Ignore headless canvas
        }
        setBattleFeedback(`太棒啦！${updated.monsterName}已被彻底收服进怪兽图鉴！获得 +15 晶石！`);
        void ttsClient.speakHero(`光线命中！你成功收服了${updated.monsterName}！`);
      } else {
        setBattleFeedback(`击中怪兽（进度 1/2）！再答对 1 次就能彻底收服它啦！获得 +8 晶石！`);
        void ttsClient.speakHero(`打中啦！再答对一次就能彻底收服${updated.monsterName}！`);
      }
    } else {
      sfx.playMonsterEscape();
      setBattleFeedback(`记住正确答案是「${activeBattle.correctAnswer}」哦，小怪兽明天再等你挑战！`);
      void ttsClient.speakGuide(`没关系，正确答案是${activeBattle.correctAnswer}，明天我们再来收服它！`);
    }

    await refreshLearningProfileSummary(activeProfileId);
    await refreshProfileData();
    await loadMonsters();
    void triggerSync();

    window.setTimeout(() => {
      setActiveBattle(null);
    }, 1800);
  };

  // Extract quick interactive choices if payload contains them
  const extractChoices = (m: WrongMonsterRecord): string[] => {
    const q = m.payload?.question as { options?: number[] } | undefined;
    if (q?.options && Array.isArray(q.options)) return q.options.map(String);
    const ch = m.payload?.charItem as { char?: string; distractors?: string[] } | undefined;
    if (ch?.char && Array.isArray(ch.distractors)) {
      return [ch.char, ...ch.distractors.slice(0, 2)].sort();
    }
    const en = m.payload?.englishItem as
      | { word?: string; distractorWords?: { word: string }[] }
      | undefined;
    if (en?.word && Array.isArray(en.distractorWords)) {
      return [en.word, ...en.distractorWords.slice(0, 2).map((d) => d.word)].sort();
    }
    return [];
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col pb-10">
      <TopBar backHref="/" backLabel="返回星海大厅" title="👾 淘气怪兽捕捉录（错题复习）" />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setTab('escaped')}
            className={`kid-btn rounded-2xl px-6 py-3 text-base font-black ${
              tab === 'escaped'
                ? 'bg-gradient-to-r from-purple-400 to-pink-400 text-slate-950'
                : 'bg-slate-800/90 text-slate-300'
            }`}
          >
            ⚡ 待收服小怪兽 ({escaped.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('captured')}
            className={`kid-btn rounded-2xl px-6 py-3 text-base font-black ${
              tab === 'captured'
                ? 'bg-gradient-to-r from-emerald-400 to-sky-400 text-slate-950'
                : 'bg-slate-800/90 text-slate-300'
            }`}
          >
            🛡️ 已收服图鉴 ({captured.length})
          </button>
        </div>
        <span className="text-xs font-bold text-purple-200/80">
          艾宾浩斯间隔复习（1/3/7/14天）· 连续答对 2 次即彻底收服
        </span>
      </div>

      {tab === 'escaped' && escaped.length === 0 && (
        <div className="cosmic-card rounded-3xl p-10 text-center">
          <div className="text-6xl">🎉</div>
          <h2 className="mt-3 text-2xl font-black text-amber-300">宇宙非常和平！没有逃跑的小怪兽</h2>
          <p className="mt-2 text-slate-300">
            去各个星球闯关探险吧！如果遇到难题，淘气小怪兽会自动出现在这里等你收服，家长也可以在家长端录入线下纸质错题。
          </p>
        </div>
      )}

      {tab === 'captured' && captured.length === 0 && (
        <div className="cosmic-card rounded-3xl p-10 text-center">
          <div className="text-6xl">🛡️</div>
          <h2 className="mt-3 text-2xl font-black text-sky-200">还没有收服的小怪兽</h2>
          <p className="mt-2 text-slate-300">
            在「待收服小怪兽」中复习错题，连续答对 2 次就能把怪兽收入图鉴啦！
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(tab === 'escaped' ? escaped : captured).map((m) => {
          const subj = SUBJECT_MAP[m.subject];
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="cosmic-card flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-slate-900/90 px-3 py-1 text-xs font-bold text-sky-200">
                    {subj?.emoji} {subj?.name}
                    {m.source === 'parent_offline' ? ' · 家长录入' : ''}
                  </span>
                  <span className="text-xs font-bold text-amber-300">
                    {m.status === 'captured' ? '⭐ 已收服' : `进度 ${m.consecutiveCorrect}/2`}
                  </span>
                </div>

                <div className="my-3 flex items-center gap-3">
                  <UltraCharacterImage
                    characterId={subj?.kaijuId ?? 'baltan'}
                    fallbackMonsterType={m.monsterType}
                    monsterMood={m.status === 'captured' ? 'captured' : 'playful'}
                    size={90}
                  />
                  <div>
                    <h3 className="text-lg font-black text-white">{m.monsterName}</h3>
                    <div className="text-xs text-purple-200">
                      错因：{ERROR_TYPE_LABELS[m.errorType]}
                    </div>
                  </div>
                </div>

                <p className="rounded-2xl bg-slate-900/80 p-3 text-sm leading-relaxed text-slate-100">
                  {m.promptSnapshot}
                </p>
              </div>

              {m.status === 'escaped' ? (
                <button
                  type="button"
                  onClick={() => startBattle(m)}
                  data-testid={`battle-monster-${m.id}`}
                  className="kid-btn mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 py-3 text-base font-black text-slate-950"
                >
                  <Zap className="h-5 w-5" />
                  出击收服它！
                </button>
              ) : (
                <div className="mt-4 flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-500/20 py-2.5 text-sm font-black text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  已成为我的光之好朋友
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Monster Battle Modal */}
      <AnimatePresence>
        {activeBattle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="cosmic-card relative w-full max-w-2xl rounded-[2rem] p-6"
            >
              <button
                type="button"
                onClick={() => setActiveBattle(null)}
                className="absolute right-4 top-4 rounded-full bg-slate-800 p-2 text-slate-300 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center justify-center gap-6">
                <UltraCharacterImage
                  characterId={SUBJECT_MAP[activeBattle.subject]?.heroId ?? 'zero'}
                  pose={heroPose}
                  customAvatar={profile.customHeroAvatar}
                  size={140}
                  showNameTag
                />
                <UltraCharacterImage
                  characterId={SUBJECT_MAP[activeBattle.subject]?.kaijuId ?? 'baltan'}
                  fallbackMonsterType={activeBattle.monsterType}
                  monsterMood={heroPose === 'beam' ? 'dizzy' : 'playful'}
                  size={126}
                  showNameTag
                />
              </div>

              <div className="mt-3 text-center">
                <span className="rounded-full bg-purple-500/25 px-3 py-1 text-xs font-bold text-purple-200">
                  怪兽捕捉战 · {activeBattle.monsterName}
                </span>
                <h3 className="mt-2 text-2xl font-black text-white">
                  {activeBattle.promptSnapshot}
                </h3>
                <button
                  type="button"
                  onClick={() => void ttsClient.speakHero(activeBattle.promptSnapshot)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sky-500/25 px-4 py-1.5 text-sm font-bold text-sky-200"
                >
                  <Volume2 className="h-4 w-4" />
                  再听一遍题目
                </button>
              </div>

              {battleFeedback ? (
                <div className="mt-5 rounded-2xl bg-amber-400/20 p-4 text-center text-lg font-black text-amber-200">
                  <Sparkles className="mr-1.5 inline h-5 w-5" />
                  {battleFeedback}
                </div>
              ) : (
                <div className="mt-6">
                  {extractChoices(activeBattle).length > 0 ? (
                    <div className="grid grid-cols-3 gap-3">
                      {extractChoices(activeBattle).map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          onClick={() =>
                            void resolveBattle(choice === activeBattle.correctAnswer)
                          }
                          className="kid-btn rounded-2xl border-3 border-sky-300 bg-white py-5 text-3xl font-black text-slate-900 hover:border-amber-400"
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-4 rounded-2xl bg-slate-900/80 p-5">
                      <button
                        type="button"
                        onClick={() => setShowAnswerReveal((v) => !v)}
                        className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-bold text-amber-300"
                      >
                        {showAnswerReveal
                          ? `参考答案：${activeBattle.correctAnswer}`
                          : '点击查看参考答案（供家长核对）'}
                      </button>
                      <div className="grid w-full grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => void resolveBattle(true)}
                          className="kid-btn rounded-2xl bg-gradient-to-r from-emerald-400 to-sky-400 py-3.5 text-lg font-black text-slate-950"
                        >
                          ⚡ 孩子答对啦！发射光束
                        </button>
                        <button
                          type="button"
                          onClick={() => void resolveBattle(false)}
                          className="kid-btn rounded-2xl bg-slate-700 py-3.5 text-base font-bold text-slate-200"
                        >
                          下次再挑战
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
