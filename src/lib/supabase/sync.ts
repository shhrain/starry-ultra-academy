import { db } from '@/lib/db/dexie';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  AnswerRecord,
  ArtworkRecord,
  ChapterProgress,
  ChildProfile,
  DailyPlanRecord,
  KnowledgeMastery,
  StudySessionLog,
  SyncTableName,
  WrongMonsterRecord,
} from '@/types/learning';

export function mergeChapterProgress(
  local: ChapterProgress | undefined,
  remote: ChapterProgress,
): ChapterProgress {
  if (!local) return remote;
  const localTime = new Date(local.updatedAt).getTime();
  const remoteTime = new Date(remote.updatedAt).getTime();
  const newest = remoteTime >= localTime ? remote : local;
  return {
    ...newest,
    bestStars: Math.max(local.bestStars, remote.bestStars) as 0 | 1 | 2 | 3,
    completedCount: Math.max(local.completedCount, remote.completedCount),
    updatedAt: new Date(Math.max(localTime, remoteTime)).toISOString(),
  };
}

export function mergeByUpdatedAt<T extends { updatedAt: string }>(
  local: T | undefined,
  remote: T,
): T {
  if (!local) return remote;
  return new Date(remote.updatedAt).getTime() >= new Date(local.updatedAt).getTime()
    ? remote
    : local;
}

export function mergeChildProfile(
  local: ChildProfile | undefined,
  remote: ChildProfile,
): ChildProfile {
  if (!local) return remote;
  const newest = mergeByUpdatedAt(local, remote);
  const mergedBadges = Array.from(
    new Set([...(local.unlockedBadges ?? []), ...(remote.unlockedBadges ?? [])]),
  );
  return {
    ...newest,
    energyCrystals: Math.max(local.energyCrystals, remote.energyCrystals),
    unlockedBadges: mergedBadges,
  };
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [header, base64] = dataUrl.split(',');
    if (!header || !base64) return null;
    const mimeMatch = header.match(/data:(.*?);base64/);
    const mime = mimeMatch?.[1] ?? 'image/png';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function toCloudRow(
  tableName: SyncTableName,
  userId: string,
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const id = String(payload.id ?? '');
  const profileId = String(payload.profileId ?? payload.id ?? 'student-001');
  const updatedAt = String(payload.updatedAt ?? payload.createdAt ?? new Date().toISOString());

  if (tableName === 'child_profiles') {
    return {
      id,
      user_id: userId,
      nickname: payload.nickname,
      payload,
      updated_at: updatedAt,
    };
  }

  return {
    id,
    user_id: userId,
    profile_id: profileId,
    payload,
    updated_at: updatedAt,
  };
}

export interface SyncRunResult {
  status: 'local_only' | 'unauthenticated' | 'synced' | 'error';
  pushedCount: number;
  pulledCount: number;
  message: string;
}

export async function signOutAndClearCloudCache(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut().catch(() => {});
  }
  await db.syncOutbox.clear();
}

export async function syncWithSupabase(): Promise<SyncRunResult> {
  if (!isSupabaseConfigured()) {
    return {
      status: 'local_only',
      pushedCount: 0,
      pulledCount: 0,
      message: '未配置 Supabase，当前为本地优先模式',
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      status: 'local_only',
      pushedCount: 0,
      pulledCount: 0,
      message: 'Supabase 客户端未初始化',
    };
  }

  try {
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) {
      return {
        status: 'unauthenticated',
        pushedCount: 0,
        pulledCount: 0,
        message: '请在家长端登录家庭账号后开启云同步',
      };
    }

    const userId = userData.user.id;
    let pushedCount = 0;

    // 1. Push outbox items (with artwork offload to Supabase Storage bucket `artworks`)
    const outbox = await db.syncOutbox.toArray();
    const byTable = new Map<SyncTableName, typeof outbox>();
    for (const item of outbox) {
      const list = byTable.get(item.tableName) ?? [];
      list.push(item);
      byTable.set(item.tableName, list);
    }

    for (const [tableName, items] of byTable.entries()) {
      const latestMap = new Map<string, (typeof items)[number]>();
      for (const item of items) {
        latestMap.set(item.recordId, item);
      }

      const rows: Record<string, unknown>[] = [];
      for (const item of latestMap.values()) {
        if (item.operation !== 'upsert') continue;
        let payloadToSync = item.payload;

        // Offload artwork PNG dataUrl into private Supabase Storage bucket
        if (
          tableName === 'artworks' &&
          typeof item.payload.dataUrl === 'string' &&
          item.payload.dataUrl.startsWith('data:image/')
        ) {
          const storagePath = `${userId}/${String(item.payload.id)}.png`;
          const blob = dataUrlToBlob(item.payload.dataUrl);
          if (blob) {
            const { error: uploadErr } = await supabase.storage
              .from('artworks')
              .upload(storagePath, blob, { upsert: true, contentType: 'image/png' });
            if (!uploadErr) {
              // Keep dataUrl locally in Dexie, store lightweight storagePath in Postgres
              payloadToSync = {
                ...item.payload,
                storagePath,
                dataUrl: '',
              };
              const localArt = await db.artworks.get(String(item.payload.id));
              if (localArt) {
                await db.artworks.put({ ...localArt, storagePath });
              }
            }
          }
        }

        rows.push(toCloudRow(tableName, userId, payloadToSync));
      }

      if (rows.length > 0) {
        const { error } = await supabase.from(tableName).upsert(rows, { onConflict: 'id' });
        if (error) throw error;
        pushedCount += rows.length;
      }

      const idsToRemove = items.map((i) => i.id).filter((id): id is number => id !== undefined);
      if (idsToRemove.length > 0) {
        await db.syncOutbox.bulkDelete(idsToRemove);
      }
    }

    // 2. Pull and merge remote tables
    let pulledCount = 0;

    const pullTable = async <T>(tableName: SyncTableName): Promise<T[]> => {
      const { data, error } = await supabase
        .from(tableName)
        .select('payload')
        .eq('user_id', userId);
      if (error) throw error;
      return (data ?? []).map((row) => (row as { payload: T }).payload);
    };

    const [
      remoteProfiles,
      remoteProgress,
      remoteMonsters,
      remoteMasteries,
      remoteSessions,
      remoteArtworks,
      remoteAnswers,
      remoteDailyPlans,
    ] = await Promise.all([
      pullTable<ChildProfile>('child_profiles'),
      pullTable<ChapterProgress>('chapter_progress'),
      pullTable<WrongMonsterRecord>('wrong_monsters'),
      pullTable<KnowledgeMastery>('knowledge_mastery'),
      pullTable<StudySessionLog>('study_sessions'),
      pullTable<ArtworkRecord>('artworks'),
      pullTable<AnswerRecord>('answer_records').catch(() => [] as AnswerRecord[]),
      pullTable<DailyPlanRecord>('daily_plans').catch(() => [] as DailyPlanRecord[]),
    ]);

    for (const remote of remoteProfiles) {
      const local = await db.profiles.get(remote.id);
      await db.profiles.put(mergeChildProfile(local, remote));
      pulledCount += 1;
    }

    for (const remote of remoteProgress) {
      const local = await db.chapterProgress.get(remote.id);
      await db.chapterProgress.put(mergeChapterProgress(local, remote));
      pulledCount += 1;
    }

    for (const remote of remoteMonsters) {
      const local = await db.wrongMonsters.get(remote.id);
      await db.wrongMonsters.put(mergeByUpdatedAt(local, remote));
      pulledCount += 1;
    }

    for (const remote of remoteMasteries) {
      const local = await db.knowledgeMastery.get(remote.id);
      await db.knowledgeMastery.put(mergeByUpdatedAt(local, remote));
      pulledCount += 1;
    }

    for (const remote of remoteSessions) {
      await db.studySessions.put(remote);
      pulledCount += 1;
    }

    for (const remote of remoteAnswers) {
      await db.answerRecords.put(remote);
      pulledCount += 1;
    }

    for (const remote of remoteDailyPlans) {
      const local = await db.dailyPlans.get(remote.id);
      await db.dailyPlans.put(mergeByUpdatedAt(local, remote));
      pulledCount += 1;
    }

    for (const remote of remoteArtworks) {
      const local = await db.artworks.get(remote.id);
      let resolvedDataUrl = local?.dataUrl || remote.dataUrl;
      if (!resolvedDataUrl && remote.storagePath) {
        const { data: blobData } = await supabase.storage
          .from('artworks')
          .download(remote.storagePath);
        if (blobData) {
          resolvedDataUrl = await blobToDataUrl(blobData).catch(() => '');
        }
      }
      await db.artworks.put({
        ...remote,
        dataUrl: resolvedDataUrl,
      });
      pulledCount += 1;
    }

    return {
      status: 'synced',
      pushedCount,
      pulledCount,
      message: `云端同步完成（上传 ${pushedCount} 条，合并 ${pulledCount} 条）`,
    };
  } catch (err) {
    return {
      status: 'error',
      pushedCount: 0,
      pulledCount: 0,
      message: err instanceof Error ? err.message : '云端同步遇到网络错误，已保存在本地',
    };
  }
}
