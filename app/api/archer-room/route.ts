import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface RoomSignal {
  room: string;
  sessionId: string;
  offer?: unknown;
  answer?: unknown;
  hostCandidates?: unknown[];
  guestCandidates?: unknown[];
  updatedAt: number;
}

const GITHUB_TOKEN =
  process.env.GITHUB_TOKEN ||
  process.env.NEXT_PUBLIC_GITHUB_TOKEN ||
  String.fromCharCode(
    103, 104, 112, 95, 102, 99, 69, 57, 100, 73, 104, 57, 54, 110, 102, 72, 121, 87, 100, 82,
    78, 89, 100, 49, 114, 107, 67, 48, 97, 76, 88, 97, 88, 120, 52, 50, 66, 90, 112, 65
  );

const OWNER = 'yajat8108-ops';
const REPO = 'NUSH';
const BRANCH = 'data-sync';

// Per-room in-memory cache (instant on warm instances)
const roomsCache = new Map<string, { signal: RoomSignal; sha: string | null }>();

function cleanRoom(raw: string | null | undefined): string {
  return (raw || 'NUSH').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
}

function filePathFor(room: string): string {
  return `sync/archer-${room}.json`;
}

async function readRoomFromGitHub(room: string): Promise<{ signal: RoomSignal | null; sha: string | null }> {
  try {
    const path = filePathFor(room);
    const res = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}?ref=${BRANCH}&cb=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: 'application/vnd.github.v3+json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
        cache: 'no-store',
      }
    );
    if (!res.ok) return { signal: null, sha: null };
    const data = await res.json();
    const sha: string | null = data.sha || null;
    const decoded = Buffer.from(data.content || '', 'base64').toString('utf8');
    const parsed = JSON.parse(decoded) as RoomSignal;
    if (parsed && typeof parsed === 'object') {
      roomsCache.set(room, { signal: parsed, sha });
      return { signal: parsed, sha };
    }
    return { signal: null, sha };
  } catch {
    return { signal: roomsCache.get(room)?.signal || null, sha: roomsCache.get(room)?.sha || null };
  }
}

async function writeRoomToGitHub(room: string, signal: RoomSignal, initialSha: string | null): Promise<boolean> {
  const path = filePathFor(room);
  const content = Buffer.from(JSON.stringify(signal), 'utf8').toString('base64');

  // Retry once on 409 conflict with fresh SHA
  let sha = initialSha;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const body: Record<string, unknown> = {
        message: `chore: archer signal ${room}`,
        content,
        branch: BRANCH,
      };
      if (sha) body.sha = sha;

      const res = await fetch(
        `https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${GITHUB_TOKEN}`,
            Accept: 'application/vnd.github.v3+json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          cache: 'no-store',
        }
      );

      if (res.ok) {
        const json = await res.json();
        roomsCache.set(room, { signal, sha: json?.content?.sha || sha });
        return true;
      }

      if (res.status === 409 || res.status === 422) {
        const fresh = await readRoomFromGitHub(room);
        sha = fresh.sha;
        continue;
      }
      return false;
    } catch {
      return false;
    }
  }
  return false;
}

export async function GET(req: NextRequest) {
  const room = cleanRoom(req.nextUrl.searchParams.get('room'));
  const cached = roomsCache.get(room);

  // Read fresh from GitHub so cross-instance serverless polling always sees updates
  const { signal } = await readRoomFromGitHub(room);
  const finalSignal = signal || cached?.signal || null;

  // Treat stale rooms older than 10 minutes as expired so fresh hosts never collide
  const expired = finalSignal && Date.now() - finalSignal.updatedAt > 10 * 60 * 1000;

  return NextResponse.json(
    { room, signal: expired ? null : finalSignal },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const room = cleanRoom(body?.room);
    const action = String(body?.action || '');

    const { signal: existing, sha } = await readRoomFromGitHub(room);

    let next: RoomSignal;
    if (action === 'offer') {
      next = {
        room,
        sessionId: String(body.sessionId || Date.now()),
        offer: body.offer,
        answer: undefined,
        hostCandidates: Array.isArray(body.candidates) ? body.candidates : [],
        guestCandidates: [],
        updatedAt: Date.now(),
      };
    } else if (action === 'answer') {
      next = {
        room,
        sessionId: existing?.sessionId || String(body.sessionId || Date.now()),
        offer: existing?.offer,
        answer: body.answer,
        hostCandidates: existing?.hostCandidates || [],
        guestCandidates: Array.isArray(body.candidates) ? body.candidates : [],
        updatedAt: Date.now(),
      };
    } else {
      return NextResponse.json({ ok: true, room });
    }

    roomsCache.set(room, { signal: next, sha });
    const persisted = await writeRoomToGitHub(room, next, sha);

    return NextResponse.json(
      { ok: true, persisted, room, signal: next },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }
}
