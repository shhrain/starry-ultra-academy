'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
import { recordChapterCompletion } from '@/lib/db/dexie';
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
  const [celebration, setCelebration] = useState<{
    open: boolean;
    starsEarned: 1 | 2 | 3;
    crystalsEarned: number;
    newlyUnlockedBadges: string[];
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

  const handleEngineFinish = async (payload: EngineFinishPayload) => {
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
    });
  };

  const handleReplay = () => {
    setCelebration((c) => ({ ...c, open: false }));
    setRunKey((k) => k + 1);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col pb-10">
      <TopBar
        backHref={`/subject/${chapter.subject}`}
        backLabel={`返回${subject.planetName}`}
        title={`${chapter.emoji} ${chapter.title}`}
      />

      <div key={runKey}>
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
      </div>

      <CelebrationModal
        open={celebration.open}
        title={chapter.title}
        starsEarned={celebration.starsEarned}
        crystalsEarned={celebration.crystalsEarned}
        newlyUnlockedBadges={celebration.newlyUnlockedBadges}
        onReplay={handleReplay}
        onBack={() => router.push(`/subject/${chapter.subject}`)}
      />
    </main>
  );
}
