'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { SubjectId } from '@/types/curriculum';
import { getChapterById } from '@/data/curriculum';
import { SUBJECT_MAP } from '@/data/subjects';
import { TopBar } from '@/components/shell/TopBar';
import { CelebrationModal } from '@/components/shell/CelebrationModal';
import { MathEngine, type EngineFinishPayload } from '@/components/engines/MathEngine';
import { ChineseEngine } from '@/components/engines/ChineseEngine';
import { EnglishEngine } from '@/components/engines/EnglishEngine';
import { ArtEngine } from '@/components/engines/ArtEngine';
import { ReadingEngine } from '@/components/engines/ReadingEngine';
import { LessonPlayer } from '@/components/lesson/LessonPlayer';
import { hasStructuredLessons } from '@/lib/engine/curriculumEngine';
import { clearLessonDraft, recordChapterCompletion } from '@/lib/db/dexie';
import { useAppStore } from '@/store/useAppStore';
import { sfx } from '@/lib/audio/sfx';
import { ttsClient } from '@/lib/audio/ttsClient';

export default function ChapterLearnPage() {
  const params = useParams<{ subjectId: string; chapterId: string }>();
  const router = useRouter();
  const { activeProfileId, refreshProfileData, triggerSync } = useAppStore();

  const subjectId = (params?.subjectId ?? 'math') as SubjectId;
  const chapterId = params?.chapterId ?? '';
  const chapter = getChapterById(chapterId);
  const subject = SUBJECT_MAP[subjectId] ?? SUBJECT_MAP.math;

  const [runKey, setRunKey] = useState(0);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [celebration, setCelebration] = useState<{
    open: boolean;
    starsEarned: 1 | 2 | 3;
    crystalsEarned: number;
    newlyUnlockedBadges: string[];
    summaryGoal?: string;
  }>({
    open: false,
    starsEarned: 3,
    crystalsEarned: 30,
    newlyUnlockedBadges: [],
  });

  if (!chapter) {
    return (
      <main className="mx-auto max-w-4xl">
        <TopBar backHref={`/subject/${subject.id}`} backLabel="返回星球" />
        <div className="cosmic-card rounded-3xl p-10 text-center">
          <h1 className="text-2xl font-black text-white">未找到对应章节</h1>
          <p className="mt-2 text-slate-300">请返回星球星图重新选择一个已开放的章节。</p>
        </div>
      </main>
    );
  }

  const handleEngineFinish = async (payload: EngineFinishPayload & { summaryGoal?: string }) => {
    const res = await recordChapterCompletion({
      profileId: activeProfileId,
      subject: chapter.subject,
      stageId: chapter.stageId,
      chapterId: chapter.id,
      totalQuestions: payload.totalQuestions,
      correctQuestions: payload.correctQuestions,
      independentQuestions: payload.independentQuestions,
      durationSeconds: payload.durationSeconds,
    });

    await refreshProfileData();
    void triggerSync();
    sfx.playVictoryFanfare();
    void ttsClient.speakHero(
      `任务大胜利！你在${chapter.title}赢得了 ${res.starsEarned} 颗光之星和 ${res.crystalsEarned} 颗能量晶石！`,
    );

    setCelebration({
      open: true,
      starsEarned: res.starsEarned,
      crystalsEarned: res.crystalsEarned,
      newlyUnlockedBadges: res.newlyUnlockedBadges,
      summaryGoal: payload.summaryGoal,
    });
  };

  const handleReplay = async () => {
    await clearLessonDraft(activeProfileId, chapter.id);
    setCelebration((c) => ({ ...c, open: false }));
    setRunKey((k) => k + 1);
  };

  const useUnifiedLessonPlayer = hasStructuredLessons(chapter);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col pb-10">
      <TopBar
        backHref={`/subject/${chapter.subject}`}
        backLabel={`返回${subject.planetName}`}
        title={`${chapter.emoji} ${chapter.title}`}
      />

      {/* Tablet-friendly safe pause & exit strip */}
      {!celebration.open && (
        <div className="mb-3 flex items-center justify-between px-1">
          <span className="text-xs font-bold text-sky-300/90">
            {useUnifiedLessonPlayer
              ? '✨ V2.0 标准互动课堂 · 进度自动保存'
              : `🌌 ${subject.planetName} · ${subject.heroName}陪你一起学`}
          </span>
          <button
            type="button"
            onClick={() => {
              sfx.playTap();
              setConfirmLeaveOpen(true);
            }}
            data-testid="lesson-safe-exit-btn"
            className="inline-flex items-center gap-1 rounded-full bg-slate-800/80 px-3 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            暂时休息
          </button>
        </div>
      )}

      <div key={runKey}>
        {useUnifiedLessonPlayer && chapter.lessons ? (
          <LessonPlayer
            chapter={chapter}
            lessons={chapter.lessons}
            onFinish={(r) => void handleEngineFinish(r)}
          />
        ) : (
          <>
            {chapter.subject === 'math' && (
              <MathEngine chapter={chapter} onFinish={(r) => void handleEngineFinish(r)} />
            )}
            {chapter.subject === 'chinese' && (
              <ChineseEngine chapter={chapter} onFinish={(r) => void handleEngineFinish(r)} />
            )}
            {chapter.subject === 'english' && (
              <EnglishEngine chapter={chapter} onFinish={(r) => void handleEngineFinish(r)} />
            )}
            {chapter.subject === 'art' && (
              <ArtEngine chapter={chapter} onFinish={(r) => void handleEngineFinish(r)} />
            )}
            {chapter.subject === 'reading' && (
              <ReadingEngine chapter={chapter} onFinish={(r) => void handleEngineFinish(r)} />
            )}
          </>
        )}
      </div>

      {/* Gentle Accidental-Exit Guard Modal */}
      {confirmLeaveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="cosmic-card w-full max-w-md rounded-3xl p-6 text-center">
            <div className="text-4xl">🌙</div>
            <h3 className="mt-2 text-xl font-black text-white">要暂时休息一下吗？</h3>
            <p className="mt-1.5 text-sm text-sky-200">
              别担心，你的学习进度和画作草稿已经自动存好啦，下次回来还能接着玩！
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmLeaveOpen(false)}
                className="kid-btn rounded-2xl bg-gradient-to-r from-amber-300 to-sky-400 py-3 text-base font-black text-slate-950"
              >
                继续探索
              </button>
              <button
                type="button"
                onClick={() => router.push(`/subject/${chapter.subject}`)}
                className="kid-btn rounded-2xl bg-slate-800 py-3 text-base font-bold text-slate-200"
              >
                保存并返回
              </button>
            </div>
          </div>
        </div>
      )}

      <CelebrationModal
        open={celebration.open}
        title={chapter.title}
        heroId={subject.heroId}
        summaryGoal={celebration.summaryGoal}
        starsEarned={celebration.starsEarned}
        crystalsEarned={celebration.crystalsEarned}
        newlyUnlockedBadges={celebration.newlyUnlockedBadges}
        onReplay={() => void handleReplay()}
        onBack={() => router.push(`/subject/${chapter.subject}`)}
      />
    </main>
  );
}
