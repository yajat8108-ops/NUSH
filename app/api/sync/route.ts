import { NextRequest, NextResponse } from 'next/server';
import { readGithubJson, writeGithubJson, requireSyncAuth } from '@/lib/server/githubStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const FILE_MAP: Record<string, string> = {
  journal: 'sync/journal.json',
  vault: 'sync/vault.json',
  voice: 'sync/voice.json',
  streak: 'sync/streak.json',
  photos: 'sync/photos.json',
};

const memoryCache: Record<string, { data: any; timestamp: number }> = {};
const CACHE_TTL_MS = 2000;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

async function fetchCached(fileKey: string): Promise<any> {
  const filePath = FILE_MAP[fileKey];
  if (!filePath) return [];

  const now = Date.now();
  if (memoryCache[fileKey] && now - memoryCache[fileKey].timestamp < CACHE_TTL_MS) {
    return memoryCache[fileKey].data;
  }

  const res = await readGithubJson<any>(filePath, 'Nush-Sync-Route');
  if (res.ok && res.data !== null) {
    memoryCache[fileKey] = { data: res.data, timestamp: now };
    return res.data;
  }

  return memoryCache[fileKey]?.data || [];
}

async function persist(fileKey: string, data: any): Promise<boolean> {
  const filePath = FILE_MAP[fileKey];
  if (!filePath) return false;
  memoryCache[fileKey] = { data, timestamp: Date.now() };
  const result = await writeGithubJson(
    filePath,
    data,
    `sync: update ${fileKey} [skip ci]`,
    'Nush-Sync-Route'
  );
  return result.ok;
}

export async function GET(req: NextRequest) {
  const authError = requireSyncAuth(req);
  if (authError) return authError;

  const { searchParams } = new URL(req.url);
  const key = searchParams.get('key') || 'all';

  if (key === 'all') {
    const [journal, vault, voice, streak, photos] = await Promise.all([
      fetchCached('journal'),
      fetchCached('vault'),
      fetchCached('voice'),
      fetchCached('streak'),
      fetchCached('photos'),
    ]);

    return NextResponse.json(
      {
        journal,
        vault,
        voice,
        streak: streak || { streakCount: 7, lastVisitDate: '2026-09-23' },
        photos: photos || [],
      },
      { headers: NO_CACHE_HEADERS }
    );
  }

  if (FILE_MAP[key]) {
    const data = await fetchCached(key);
    return NextResponse.json(data, { headers: NO_CACHE_HEADERS });
  }

  return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const authError = requireSyncAuth(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { type, action, item, id, date } = body;

    if (!type || !FILE_MAP[type]) {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    if (type === 'streak') {
      const currentStreakObj = await fetchCached('streak');
      const current =
        currentStreakObj && typeof currentStreakObj.streakCount === 'number'
          ? { ...currentStreakObj }
          : { streakCount: 7, lastVisitDate: null };

      const today = date || new Date().toISOString().slice(0, 10);

      if (!current.lastVisitDate) {
        current.lastVisitDate = today;
        current.streakCount = Math.max(current.streakCount || 1, 1);
      } else if (current.lastVisitDate !== today) {
        const [y1, m1, d1] = current.lastVisitDate.split('-').map(Number);
        const [y2, m2, d2] = today.split('-').map(Number);
        const diff = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);

        if (diff === 1) {
          current.streakCount += 1;
          current.lastVisitDate = today;
        } else if (diff > 1) {
          if (diff <= 2) {
            current.lastVisitDate = today;
          } else {
            current.streakCount = 1;
            current.lastVisitDate = today;
          }
        }
      }

      await persist('streak', current);
      return NextResponse.json({ success: true, data: current });
    }

    const currentList = await fetchCached(type);
    let updatedList = Array.isArray(currentList) ? [...currentList] : [];

    if (action === 'add') {
      if (!item || !item.id) {
        return NextResponse.json({ error: 'Item with ID required' }, { status: 400 });
      }
      updatedList = [item, ...updatedList.filter((x: any) => x.id !== item.id)];
    } else if (action === 'delete') {
      if (!id) {
        return NextResponse.json({ error: 'ID required to delete' }, { status: 400 });
      }
      updatedList = updatedList.filter((x: any) => x.id !== id);
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    await persist(type, updatedList);
    return NextResponse.json({ success: true, data: updatedList });
  } catch (error: any) {
    console.error('Error in sync POST:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
