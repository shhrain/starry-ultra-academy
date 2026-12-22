'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ArrowRight, Volume2, RotateCcw, Sparkles, CheckCircle2 } from 'lucide-react';
import type { AnyChapter, LessonActivity, StructuredLesson } from '@/types/curriculum';
import type { EngineFinishPayload } from '@/components/engines/MathEngine';
import type { HeroPose } from '@/components/characters/LightHeroSvg';
import type { LessonDraftRecord } from '@/types/learning';
import { MENTORS } from '@/data/mentors';
import { SUBJECT_MAP } from '@/data/subjects';
import { UltraCharacterImage } from '@/components/characters/UltraCharacterImage';
import { StarCompanionSvg } from '@/components/characters/StarCompanionSvg';
import {
  buildConcreteRemediationActivity,
  getPhaseIndex,
  LESSON_FLOW_STEPS,
  type LessonPhaseStep,
} from '@/lib/engine/learningEngine';
import {
  clearLessonDraft,
  getLessonDraft,
  markDailyPlanTaskStatus,
  recordQuestionOutcome,
  saveLessonDraft,
} from '@/lib/db/dexie';
import { ActivityRenderer, type ActivityCompletionEvent } from './ActivityRenderer';
import { useAppStore } from '@/store/useAppStore';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

interface LessonPlayerProps {
  chapter: AnyChapter;
  lessons: StructuredLesson[];
  onFinish: (result: EngineFinishPayload & { summaryGoal?: string }) => void;
}

/**
 * V2.0 Unified 6-Step Standard Lesson Player:
 * Intro -> Teach -> Practice -> Independent Challenge -> Immediate Feedback -> Summary & Persistence.
 * Supports mid-lesson auto-save resume drafts and dynamic concrete remediation.
 */
export function LessonPlayer({ chapter, lessons, onFinish }: LessonPlayerProps) {
  const { activeProfileId, profile } = useAppStore();
  const mentor = MENTORS[chapter.subject];
  const subjectInfo = SUBJECT_MAP[chapter.subject];

  const [lessonIndex, setLessonIndex] = useState(0);
  const [step, setStep] = useState<LessonPhaseStep>('intro');
  const [teachIndex, setTeachIndex] = useState(0);
  const [activityIndex, setActivityIndex] = useState(0);
  const [extraRemedies, setExtraRemedies] = useState<LessonActivity[]>([]);
  const [heroPose, setHeroPose] = useState<HeroPose>('idle');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [resumePromptDraft, setResumePromptDraft] = useState<LessonDraftRecord | null>(null);

  const sessionIdRef = useRef(`sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const startedAtRef = useRef(Date.now());
  const statsRef = useRef({
    total: 0,
    correct: 0,
    independent: 0,
    elapsedBeforeResume: 0,
  });

  const activeLesson = lessons[lessonIndex] ?? lessons[0];

  const activityQueue = useMemo(() => {
    const base = activeLesson?.activities ?? [];
    if (extraRemedies.length === 0) return base;
    const practice = base.filter((a) => a.phase === 'practice');
    const challenge = base.filter((a) => a.phase === 'challenge');
    return [...practice, ...extraRemedies, ...challenge];
  }, [activeLesson, extraRemedies]);

  const currentActivity = activityQueue[activityIndex];
  const activeStep: LessonPhaseStep =
    step === 'practice' && currentActivity?.phase === 'challenge' ? 'challenge' : step;

  // Check for saved mid-lesson resume draft on mount
  useEffect(() => {
    let active = true;
    void (async () => {
      const draft = await getLessonDraft(activeProfileId, chapter.id);
      if (active && draft && draft.step !== 'intro' && draft.step !== 'summary') {
        setResumePromptDraft(draft);
      }
      await markDailyPlanTaskStatus(activeProfileId, chapter.id, 'in_progress');
    })();
    return () => {
      active = false;
    };
  }, [activeProfileId, chapter.id]);

  // Auto-save draft whenever child progresses inside a lesson
  useEffect(() => {
    if (step === 'intro' || step === 'summary') return;
    const elapsedSeconds =
      statsRef.current.elapsedBeforeResume +
      Math.round((Date.now() - startedAtRef.current) / 1000);
    void saveLessonDraft({
      id: `${activeProfileId}:${chapter.id}`,
      profileId: activeProfileId,
      chapterId: chapter.id,
      subject: chapter.subject,
      step: activeStep,
      lessonIndex,
      teachIndex,
      activityIndex,
      correctCount: statsRef.current.correct,
      independentCount: statsRef.current.independent,
      totalCompleted: statsRef.current.total,
      elapsedSeconds,
      updatedAt: new Date().toISOString(),
    });
  }, [activeProfileId, chapter.id, chapter.subject, step, activeStep, lessonIndex, teachIndex, activityIndex]);

  // Speak mentor intro or teach card when entering those steps
  useEffect(() => {
    if (!activeLesson) return;
    if (step === 'intro') {
      setHeroPose('cheer');
      void ttsClient.speakHero(activeLesson.introLine || mentor.introGreeting(activeLesson.title));
    } else if (step === 'teach') {
      const card = activeLesson.teachCards[teachIndex];
      if (card) {
        setHeroPose('idle');
        void ttsClient.speakGuide(card.mentorLine);
      }
    }
  }, [step, teachIndex, activeLesson, mentor]);

  const handleResumeDraft = () => {
    if (!resumePromptDraft) return;
    sfx.playStarCollect();
    setLessonIndex(Math.min(lessons.length - 1, resumePromptDraft.lessonIndex));
    setTeachIndex(resumePromptDraft.teachIndex);
    setActivityIndex(resumePromptDraft.activityIndex);
    setStep(
      resumePromptDraft.step === 'teach' ||
        resumePromptDraft.step === 'practice' ||
        resumePromptDraft.step === 'challenge'
        ? (resumePromptDraft.step as LessonPhaseStep)
        : 'practice',
    );
    statsRef.current = {
      total: resumePromptDraft.totalCompleted,
      correct: resumePromptDraft.correctCount,
      independent: resumePromptDraft.independentCount,
      elapsedBeforeResume: resumePromptDraft.elapsedSeconds,
    };
    setResumePromptDraft(null);
  };

  const handleStartFresh = async () => {
    await clearLessonDraft(activeProfileId, chapter.id);
    setResumePromptDraft(null);
    setStep('teach');
    setTeachIndex(0);
    setActivityIndex(0);
    sfx.playStarCollect();
  };

  const handleLogMisTap = async (ev: ActivityCompletionEvent) => {
    await recordQuestionOutcome({
      profileId: activeProfileId,
      sessionId: sessionIdRef.current,
      subject: chapter.subject,
      stageId: chapter.stageId,
      chapterId: chapter.id,
      lessonId: activeLesson.id,
      activityId: ev.activity.id,
      activityType: ev.activity.kind,
      phase: ev.activity.phase,
      knowledgePointId: ev.activity.knowledgePointId,
      questionKey: `${chapter.id}:${ev.activity.id}`,
      monsterType: subjectInfo.monsterType,
      promptSnapshot: ev.activity.prompt,
      studentAnswer: ev.studentAnswer,
      correctAnswer: ev.correctAnswer,
      errorType: 'mis_tap',
      isCorrect: false,
      isIndependent: false,
      attemptIndex: ev.attemptIndex,
      durationMs: ev.durationMs,
      hintCount: ev.hintCount,
      replayAudioCount: ev.replayAudioCount,
      suspectedMisTap: true,
    });
  };

  const handleActivityComplete = async (ev: ActivityCompletionEvent) => {
    statsRef.current.total += 1;
    if (ev.isCorrect) statsRef.current.correct += 1;
    if (ev.isCorrect && ev.isIndependent) statsRef.current.independent += 1;

    await recordQuestionOutcome({
      profileId: activeProfileId,
      sessionId: sessionIdRef.current,
      subject: chapter.subject,
      stageId: chapter.stageId,
      chapterId: chapter.id,
      lessonId: activeLesson.id,
      activityId: ev.activity.id,
      activityType: ev.activity.kind,
      phase: ev.activity.phase,
      knowledgePointId: ev.activity.knowledgePointId,
      questionKey: `${chapter.id}:${ev.activity.id}`,
      monsterType: subjectInfo.monsterType,
      promptSnapshot: ev.activity.prompt,
      studentAnswer: ev.studentAnswer,
      correctAnswer: ev.correctAnswer,
      errorType: ev.errorType,
      isCorrect: ev.isCorrect,
      isIndependent: ev.isIndependent,
      attemptIndex: ev.attemptIndex,
      durationMs: ev.durationMs,
      hintCount: ev.hintCount,
      replayAudioCount: ev.replayAudioCount,
      suspectedMisTap: false,
    });

    // Dynamic concrete remediation when child missed a practice activity (max 1 extra per lesson)
    let nextQueueLen = activityQueue.length;
    if (!ev.isCorrect && extraRemedies.length < 1) {
      const remedy = buildConcreteRemediationActivity(ev.activity, String(extraRemedies.length + 1));
      if (remedy) {
        setExtraRemedies((prev) => [...prev, remedy]);
        nextQueueLen += 1;
      }
    }

    if (ev.isCorrect) {
      setHeroPose('beam');
      const pool = ev.isIndependent ? mentor.praiseIndependent : mentor.praiseAssisted;
      const line = pool[statsRef.current.total % pool.length];
      void ttsClient.speakHero(line);
    }

    window.setTimeout(() => {
      setHeroPose('idle');
      setFeedbackBanner(null);

      if (activityIndex + 1 < nextQueueLen) {
        const nextAct = activityQueue[activityIndex + 1];
        if (currentActivity?.phase === 'practice' && nextAct?.phase === 'challenge') {
          setFeedbackBanner(`⚡ ${mentor.challengeStartLine}`);
          void ttsClient.speakHero(mentor.challengeStartLine);
        }
        setActivityIndex((i) => i + 1);
      } else if (lessonIndex + 1 < lessons.length) {
        setLessonIndex((l) => l + 1);
        setExtraRemedies([]);
        setTeachIndex(0);
        setActivityIndex(0);
        setStep('intro');
      } else {
        setStep('summary');
        const durationSeconds = Math.max(
          5,
          statsRef.current.elapsedBeforeResume +
            Math.round((Date.now() - startedAtRef.current) / 1000),
        );
        onFinish({
          totalQuestions: Math.max(1, statsRef.current.total),
          correctQuestions: statsRef.current.correct,
          independentQuestions: statsRef.current.independent,
          durationSeconds,
          summaryGoal: activeLesson.summaryGoal,
        });
      }
    }, ev.isCorrect ? 1350 : 2000);
  };

  if (!activeLesson) return null;

  const activeStepIdx = getPhaseIndex(activeStep);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4" data-testid="v2-lesson-player">
      {/* Unified 5-Phase Progress Stepper */}
      <div className="cosmic-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {LESSON_FLOW_STEPS.map((st, idx) => {
            const done = idx < activeStepIdx;
            const current = idx === activeStepIdx;
            return (
              <span
                key={st.id}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-black transition-all sm:px-3 ${
                  current
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_14px_rgba(250,204,21,0.6)]'
                    : done
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : 'bg-slate-800/80 text-slate-400'
                }`}
              >
                <span>{done ? '✓' : st.emoji}</span>
                <span>{st.label}</span>
              </span>
            );
          })}
        </div>
        <span className="text-xs font-bold text-sky-200">
          课时 {lessonIndex + 1}/{lessons.length} · 约 {activeLesson.estimatedMinutes} 分钟
        </span>
      </div>

      {/* Saved Progress Resume Banner */}
      {resumePromptDraft && step === 'intro' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/50 bg-emerald-950/70 px-4 py-3">
          <div className="text-sm font-bold text-emerald-100">
            ✨ 发现你上次玩到一半的进度，要直接继续吗？
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleResumeDraft}
              data-testid="resume-lesson-btn"
              className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-slate-950"
            >
              继续上次进度
            </button>
            <button
              type="button"
              onClick={() => void handleStartFresh()}
              className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200"
            >
              重新开始
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 1: INTRO ================= */}
      {step === 'intro' && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="cosmic-card grid grid-cols-1 items-center gap-6 rounded-3xl p-6 text-center md:grid-cols-12 md:text-left"
        >
          <div className="flex justify-center md:col-span-5">
            <UltraCharacterImage
              characterId={mentor.heroId}
              pose="cheer"
              customAvatar={profile.customHeroAvatar}
              size={168}
              showNameTag
            />
          </div>
          <div className="flex flex-col gap-3 md:col-span-7">
            <span className="inline-flex w-fit items-center gap-1.5 self-center rounded-full bg-amber-400/20 px-3.5 py-1 text-xs font-black text-amber-200 md:self-start">
              <Sparkles className="h-3.5 w-3.5" />
              {mentor.heroName} · {mentor.roleTitle}
            </span>
            <h2 className="text-2xl font-black text-white sm:text-3xl">{activeLesson.title}</h2>
            <p className="rounded-2xl bg-slate-900/80 p-4 text-base font-bold leading-relaxed text-sky-100">
              “{activeLesson.introLine}”
            </p>
            <div className="text-xs font-bold text-emerald-300">
              🎯 本课成长小目标：{activeLesson.summaryGoal}
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-3 md:justify-start">
              <button
                type="button"
                data-testid="lesson-start-teach-btn"
                onClick={() => {
                  sfx.playStarCollect();
                  setStep(activeLesson.teachCards.length > 0 ? 'teach' : 'practice');
                  setTeachIndex(0);
                }}
                className="kid-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 px-8 py-3.5 text-lg font-black text-slate-950 shadow-xl"
              >
                <Play className="h-5 w-5" />
                接收任务，开始学习！
              </button>
              <button
                type="button"
                onClick={() => void ttsClient.speakHero(activeLesson.introLine)}
                className="kid-btn inline-flex items-center gap-1.5 rounded-2xl bg-sky-500/20 px-4 py-3 text-sm font-bold text-sky-100"
              >
                <Volume2 className="h-4 w-4" />
                再听一遍
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* ================= STEP 2: MICRO-TEACH ================= */}
      {step === 'teach' && activeLesson.teachCards[teachIndex] && (() => {
        const card = activeLesson.teachCards[teachIndex];
        return (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            <div className="cosmic-card flex flex-col items-center justify-center gap-3 rounded-3xl p-5 text-center lg:col-span-4">
              <UltraCharacterImage
                characterId={mentor.heroId}
                pose="idle"
                customAvatar={profile.customHeroAvatar}
                size={128}
                showNameTag
              />
              <p className="rounded-2xl bg-slate-900/80 p-3.5 text-sm font-bold leading-relaxed text-sky-100">
                {card.mentorLine}
              </p>
              <button
                type="button"
                onClick={() => void ttsClient.speakGuide(card.mentorLine)}
                className="inline-flex items-center gap-1 rounded-full bg-sky-500/25 px-3.5 py-1.5 text-xs font-bold text-sky-100"
              >
                <Volume2 className="h-3.5 w-3.5" />
                重听讲解
              </button>
            </div>

            <div className="eye-care-paper flex flex-col items-center justify-between gap-4 rounded-3xl p-6 text-center lg:col-span-8">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-black text-amber-800">
                💡 知识小课堂 ({teachIndex + 1}/{activeLesson.teachCards.length})
              </div>
              <h3 className="text-2xl font-black text-slate-900">{card.title}</h3>

              {/* Interactive visual demo area */}
              {card.interactiveDemo?.kind === 'count_demo' && (() => {
                const countDemo = card.interactiveDemo;
                return (
                  <div className="flex flex-wrap items-center justify-center gap-3 py-2">
                    {Array.from({ length: countDemo.target }).map((_, i) => (
                      <div
                        key={i}
                        className="flex flex-col items-center gap-1 rounded-2xl border-2 border-amber-300 bg-white px-4 py-3 shadow"
                      >
                        <span className="text-4xl">{countDemo.itemEmoji}</span>
                        <span className="text-lg font-black text-sky-700">{i + 1}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {card.interactiveDemo?.kind === 'decompose_demo' && (
                <div className="flex flex-col items-center gap-3">
                  <div className="rounded-2xl bg-amber-100 px-5 py-2 text-2xl font-black text-amber-900">
                    一共 {card.interactiveDemo.total} 颗 {card.interactiveDemo.itemEmoji}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-2xl border-2 border-sky-300 bg-sky-50 px-5 py-3">
                      <div className="text-xs font-bold text-sky-700">左边分 {card.interactiveDemo.leftPart} 颗</div>
                      <div className="mt-1 text-2xl">
                        {card.interactiveDemo.itemEmoji.repeat(card.interactiveDemo.leftPart)}
                      </div>
                    </div>
                    <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-5 py-3">
                      <div className="text-xs font-bold text-emerald-700">右边分 {card.interactiveDemo.rightPart} 颗</div>
                      <div className="mt-1 text-2xl">
                        {card.interactiveDemo.itemEmoji.repeat(card.interactiveDemo.rightPart)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {card.interactiveDemo?.kind === 'pictograph_demo' && (
                <div className="flex flex-wrap items-center justify-center gap-5 py-2">
                  <div className="flex h-32 w-32 flex-col items-center justify-center rounded-3xl border-2 border-amber-300 bg-amber-50">
                    <span className="text-6xl">{card.interactiveDemo.emoji}</span>
                    <span className="mt-1 text-xs font-bold text-amber-800">自然样子</span>
                  </div>
                  <span className="text-3xl font-black text-sky-500">➜</span>
                  <div className="flex h-32 w-32 flex-col items-center justify-center rounded-3xl border-2 border-rose-300 bg-white shadow">
                    <span className="text-xs font-bold text-rose-500">{card.interactiveDemo.pinyin}</span>
                    <span className="text-6xl font-black text-slate-900">{card.interactiveDemo.char}</span>
                  </div>
                </div>
              )}

              {!card.interactiveDemo && (
                <div className="text-6xl">{card.visualEmoji}</div>
              )}

              <p className="max-w-lg rounded-2xl bg-sky-50 px-4 py-2.5 text-base font-bold text-slate-700">
                {card.visualSummary}
              </p>

              <button
                type="button"
                data-testid="lesson-teach-next-btn"
                onClick={() => {
                  sfx.playStarCollect();
                  if (teachIndex + 1 < activeLesson.teachCards.length) {
                    setTeachIndex((t) => t + 1);
                  } else {
                    setStep('practice');
                    setActivityIndex(0);
                  }
                }}
                className="kid-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 px-8 py-3.5 text-lg font-black text-slate-950 shadow-lg"
              >
                {teachIndex + 1 < activeLesson.teachCards.length
                  ? '听懂啦，看下一个！'
                  : '明白啦，进入互动练习！'}
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </motion.div>
        );
      })()}

      {/* ================= STEP 3 & 4: PRACTICE & INDEPENDENT CHALLENGE ================= */}
      {(step === 'practice' || step === 'challenge') && currentActivity && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left Mentor Companion Strip */}
          <div className="cosmic-card flex flex-col items-center justify-between gap-3 rounded-3xl p-4 lg:col-span-4">
            <div className="flex w-full items-center justify-between gap-2 lg:flex-col">
              <UltraCharacterImage
                characterId={mentor.heroId}
                pose={heroPose}
                customAvatar={profile.customHeroAvatar}
                size={112}
                showNameTag
              />
              <div className="flex-1 text-left lg:text-center">
                <div className="text-xs font-black text-amber-300">
                  {currentActivity.phase === 'challenge'
                    ? '⚡ 独立小挑战（少提示检验）'
                    : '🎮 互动练习（动手试一试）'}
                </div>
                <div className="mt-1 text-sm font-bold text-sky-100">
                  第 {activityIndex + 1} / {activityQueue.length} 步
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-sky-400 transition-all"
                    style={{
                      width: `${Math.round(((activityIndex + 1) / Math.max(1, activityQueue.length)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <AnimatePresence>
              {feedbackBanner && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex w-full items-center gap-2.5 rounded-2xl border border-amber-300/40 bg-amber-400/15 p-3 text-sm font-bold text-amber-100"
                >
                  <StarCompanionSvg size={42} mood={heroPose === 'beam' ? 'celebrate' : 'happy'} />
                  <span>{feedbackBanner}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => {
                setStep('teach');
                setTeachIndex(0);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-slate-800/80 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              再看一遍小课堂讲解
            </button>
          </div>

          {/* Right Unified Activity Workspace */}
          <div className="lg:col-span-8">
            <ActivityRenderer
              key={currentActivity.id}
              subject={chapter.subject}
              activity={currentActivity}
              mentorMisTapComfort={mentor.misTapComfort}
              onAttemptFeedback={(fb) => {
                setFeedbackBanner(fb.message);
                if (fb.mood === 'praise') setHeroPose('beam');
                else if (fb.mood === 'retry' || fb.mood === 'mis_tap') setHeroPose('encourage');
              }}
              onLogMisTap={handleLogMisTap}
              onComplete={handleActivityComplete}
            />
          </div>
        </div>
      )}

      {/* ================= STEP 5: SUMMARY PLACEHOLDER (CelebrationModal opens over this) ================= */}
      {step === 'summary' && (
        <div className="cosmic-card flex flex-col items-center gap-3 rounded-3xl p-8 text-center">
          <CheckCircle2 className="h-14 w-14 text-emerald-400" />
          <h3 className="text-2xl font-black text-white">今日光之成长达成！</h3>
          <p className="text-sm font-bold text-sky-200">{activeLesson.summaryGoal}</p>
        </div>
      )}
    </div>
  );
}
