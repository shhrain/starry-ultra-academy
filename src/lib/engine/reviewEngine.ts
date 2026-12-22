import type { KnowledgeMastery, WrongMonsterRecord } from '@/types/learning';
import { deriveMasteryStatus } from './masteryEngine';

export interface WeakKnowledgeInsight {
  knowledgePointId: string;
  subject: KnowledgeMastery['subject'];
  masteryScore: number;
  status: ReturnType<typeof deriveMasteryStatus>;
  escapedMonsterCount: number;
  misTapCount: number;
  needsConcreteDemo: boolean;
}

/**
 * Identify knowledge points that genuinely need gentle review (excluding pure mis-taps).
 */
export function getWeakKnowledgeInsights(
  masteries: KnowledgeMastery[],
  monsters: WrongMonsterRecord[],
  now: Date = new Date(),
): WeakKnowledgeInsight[] {
  const byKp = new Map<string, WrongMonsterRecord[]>();
  for (const m of monsters) {
    const arr = byKp.get(m.knowledgePointId) ?? [];
    arr.push(m);
    byKp.set(m.knowledgePointId, arr);
  }

  const insights: WeakKnowledgeInsight[] = [];
  for (const mastery of masteries) {
    const status = deriveMasteryStatus(mastery, now);
    const kpMonsters = byKp.get(mastery.knowledgePointId) ?? [];
    const escapedReal = kpMonsters.filter(
      (m) => m.status === 'escaped' && m.errorType !== 'mis_tap' && !m.suspectedMisTap,
    );
    const misTaps = kpMonsters.filter((m) => m.errorType === 'mis_tap' || m.suspectedMisTap);

    if (status === 'review' || mastery.masteryScore < 60 || escapedReal.length > 0) {
      insights.push({
        knowledgePointId: mastery.knowledgePointId,
        subject: mastery.subject,
        masteryScore: mastery.masteryScore,
        status,
        escapedMonsterCount: escapedReal.length,
        misTapCount: misTaps.length,
        needsConcreteDemo:
          mastery.subject === 'math' && (mastery.masteryScore < 65 || escapedReal.length >= 1),
      });
    }
  }

  return insights.sort((a, b) => a.masteryScore - b.masteryScore);
}

export function getDueReviewMonsters(
  monsters: WrongMonsterRecord[],
  now: Date = new Date(),
): WrongMonsterRecord[] {
  return monsters
    .filter(
      (m) =>
        m.status === 'escaped' &&
        m.errorType !== 'mis_tap' &&
        !m.suspectedMisTap &&
        (new Date(m.nextReviewAt).getTime() <= now.getTime() || m.wrongCount > 0),
    )
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());
}
