import { readGithubJson, writeGithubJson } from '@/lib/server/githubStore';

export interface PushTokenRecord {
  token: string;
  updatedAt: number;
}

export interface PushTokenRegistry {
  nush: PushTokenRecord[];
  yajat: PushTokenRecord[];
}

const FILE_PATH = 'sync/push_tokens.json';

let inMemoryTokens: PushTokenRegistry = {
  nush: [],
  yajat: [],
};

let lastFetchTime = 0;
let writeDebounceTimer: NodeJS.Timeout | null = null;

export async function fetchPushTokens(): Promise<PushTokenRegistry> {
  const now = Date.now();
  if (now - lastFetchTime < 10000 && (inMemoryTokens.nush.length > 0 || inMemoryTokens.yajat.length > 0)) {
    return inMemoryTokens;
  }

  const res = await readGithubJson<PushTokenRegistry>(FILE_PATH, 'Nush-Push-Registry');
  if (res.ok && res.data && typeof res.data === 'object') {
    inMemoryTokens = {
      nush: Array.isArray(res.data.nush) ? res.data.nush : [],
      yajat: Array.isArray(res.data.yajat) ? res.data.yajat : [],
    };
    lastFetchTime = now;
  }

  return inMemoryTokens;
}

export async function registerPushToken(role: 'nush' | 'yajat', token: string): Promise<void> {
  await fetchPushTokens();
  const filtered = (inMemoryTokens[role] || []).filter((t) => t.token !== token);
  inMemoryTokens[role] = [{ token, updatedAt: Date.now() }, ...filtered];

  await writeGithubJson(
    FILE_PATH,
    inMemoryTokens,
    'sync: update fcm push tokens [skip ci]',
    'Nush-Push-Registry'
  );
}

export async function pruneInvalidTokens(role: 'nush' | 'yajat', badTokens: string[]): Promise<void> {
  if (badTokens.length === 0) return;
  inMemoryTokens[role] = (inMemoryTokens[role] || []).filter((t) => !badTokens.includes(t.token));

  if (writeDebounceTimer) clearTimeout(writeDebounceTimer);
  writeDebounceTimer = setTimeout(() => {
    writeGithubJson(
      FILE_PATH,
      inMemoryTokens,
      'sync: update fcm push tokens [skip ci]',
      'Nush-Push-Registry'
    );
  }, 1200);
}
