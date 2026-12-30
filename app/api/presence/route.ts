import { NextRequest, NextResponse } from 'next/server';
import { readGithubJson, writeGithubJson, requireSyncAuth } from '@/lib/server/githubStore';
import { fetchPushTokens, pruneInvalidTokens } from '@/lib/pushTokenStore';
import { getFirebaseAdmin } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const FILE_PATH = 'sync/presence.json';

interface UserPresence {
  role: 'nush' | 'yajat';
  status: string;
  heartbeat: boolean;
  timestamp: number;
}

const lastPushSentAt: Record<'nush' | 'yajat', number> = { nush: 0, yajat: 0 };
const PUSH_RATE_LIMIT_MS = 8000;

async function sendHeartbeatPush(fromRole: 'nush' | 'yajat') {
  try {
    const adminApp = getFirebaseAdmin();
    if (!adminApp) return;

    const targetRole: 'nush' | 'yajat' = fromRole === 'nush' ? 'yajat' : 'nush';
    const tokensRegistry = await fetchPushTokens();
    const targetTokens = tokensRegistry[targetRole]?.map((t) => t.token) || [];
    if (targetTokens.length === 0) return;

    const badTokens: string[] = [];
    for (const token of targetTokens) {
      try {
        await adminApp.messaging().send({
          token,
          notification: {
            title: 'Calculator',
            body: 'Calculator is yearning for you 🩷',
          },
          android: {
            priority: 'high',
            directBootOk: true,
            notification: {
              channelId: 'heartbeat',
              sound: 'default',
              icon: 'ic_notification_calculator',
              color: '#FF5C8E',
              clickAction: 'OPEN_HEARTBEAT',
              priority: 'max',
              defaultVibrateTimings: true,
            },
          },
          data: {
            type: 'heartbeat',
            senderRole: fromRole,
            title: 'Calculator',
            body: 'Calculator is yearning for you 🩷',
            timestamp: String(Date.now()),
            deepLink: 'nush://heartbeat',
          },
        });
      } catch (err: any) {
        const code = err.code || err.errorInfo?.code;
        if (
          code === 'messaging/registration-token-not-registered' ||
          code === 'messaging/invalid-argument'
        ) {
          badTokens.push(token);
        }
      }
    }

    if (badTokens.length > 0) {
      await pruneInvalidTokens(targetRole, badTokens);
    }
  } catch (error) {
    console.error('Error dispatching heartbeat push notification:', error);
  }
}

const inMemoryPresence: { nush: UserPresence; yajat: UserPresence } = {
  nush: {
    role: 'nush',
    status: 'Curled in blanket missing you 🥺',
    heartbeat: false,
    timestamp: 0,
  },
  yajat: {
    role: 'yajat',
    status: 'Coding in room 💻',
    heartbeat: false,
    timestamp: 0,
  },
};

let lastFetchTime = 0;
let pendingWriteTimeout: NodeJS.Timeout | null = null;

async function syncPresenceFromStore(): Promise<void> {
  const res = await readGithubJson<{ nush?: UserPresence; yajat?: UserPresence }>(
    FILE_PATH,
    'Nush-Presence-Route'
  );
  if (res.ok && res.data) {
    if (res.data.nush && res.data.nush.timestamp > inMemoryPresence.nush.timestamp) {
      inMemoryPresence.nush = res.data.nush;
    }
    if (res.data.yajat && res.data.yajat.timestamp > inMemoryPresence.yajat.timestamp) {
      inMemoryPresence.yajat = res.data.yajat;
    }
    lastFetchTime = Date.now();
  }
}

export async function GET(req: NextRequest) {
  const authError = requireSyncAuth(req);
  if (authError) return authError;

  if (Date.now() - lastFetchTime > 3000) {
    await syncPresenceFromStore();
  }
  return NextResponse.json(inMemoryPresence, {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache',
    },
  });
}

export async function POST(req: NextRequest) {
  const authError = requireSyncAuth(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { role, status, heartbeat } = body;

    if (role === 'nush' || role === 'yajat') {
      const userRole = role as 'nush' | 'yajat';
      inMemoryPresence[userRole] = {
        role: userRole,
        status: typeof status === 'string' ? status.slice(0, 100) : inMemoryPresence[userRole].status,
        heartbeat: Boolean(heartbeat),
        timestamp: Date.now(),
      };

      if (Boolean(heartbeat)) {
        const now = Date.now();
        if (now - lastPushSentAt[userRole] >= PUSH_RATE_LIMIT_MS) {
          lastPushSentAt[userRole] = now;
          await sendHeartbeatPush(userRole);
        }
      }

      if (pendingWriteTimeout) clearTimeout(pendingWriteTimeout);
      pendingWriteTimeout = setTimeout(() => {
        writeGithubJson(
          FILE_PATH,
          inMemoryPresence,
          'sync: update presence telemetry [skip ci]',
          'Nush-Presence-Route'
        );
      }, 1500);
    }

    return NextResponse.json(inMemoryPresence, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        Pragma: 'no-cache',
      },
    });
  } catch {
    return NextResponse.json(inMemoryPresence, { status: 200 });
  }
}
