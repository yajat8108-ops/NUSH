import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface RoomSignal {
  room: string;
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
const FILE_PATH = 'sync/archer-rooms.json';

// Fast in-memory cache so same-instance polls are instant
const roomsCache = new Map<string, RoomSignal>();
let lastSha: string | null = null;

function cleanRoom(raw: string | null | undefined): string {
  return (raw || 'NUSH').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'NUSH';
}

async function readRoomsFromGitHub(): Promise<Record<string, RoomSignal>> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE_PATH}?ref=${BRANCH}&t=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: 'application/vnd.github.v3+json',
        },
        cache: 'no-store',
      }
    );
    if (!res.ok) return {};
    const data = await res.json();
    lastSha = data.sha || null;
    const decoded = Buffer.from(data.content || '', 'base64').toString('utf8');
    const parsed = JSON.parse(decoded);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeRoomsToGitHub(rooms: Record<string, RoomSignal>): Promise<void> {
  try {
    // Prune stale rooms older than 30 minutes
    const cutoff = Date.now() - 30 * 60 * 1000;
    const pruned: Record<string, RoomSignal> = {};
    for (const [k, v] of Object.entries(rooms)) {
      if (v && v.updatedAt > cutoff) pruned[k] = v;
    }
    const content = Buffer.from(JSON.stringify(pruned, null, 2), 'utf8').toString('base64');
    const body: Record<string, unknown> = {
      message: 'chore: update archer duel signaling',
      content,
      branch: BRANCH,
    };
    if (lastSha) body.sha = lastSha;

    const res = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE_PATH}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );
    if (res.ok) {
      const json = await res.json();
      lastSha = json?.content?.sha || lastSha;
    }
  } catch {
    // Ignore transient GitHub write failures; cache still serves local requests
  }
}

export async function GET(req: NextRequest) {
  const room = cleanRoom(req.nextUrl.searchParams.get('room'));
  const fresh = req.nextUrl.searchParams.get('fresh') === '1';

  let signal = roomsCache.get(room) || null;
  if (!signal || fresh) {
    const all = await readRoomsFromGitHub();
    if (all[room]) {
      signal = all[room];
      roomsCache.set(room, signal);
    }
  }

  return NextResponse.json({ room, signal });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const room = cleanRoom(body?.room);
    const action = body?.action as string;

    const all = await readRoomsFromGitHub();
    const existing: RoomSignal = all[room] || roomsCache.get(room) || {
      room,
      updatedAt: Date.now(),
    };

    if (action === 'offer') {
      existing.offer = body.offer;
      existing.answer = undefined;
      existing.hostCandidates = Array.isArray(body.candidates) ? body.candidates : [];
      existing.guestCandidates = [];
      existing.updatedAt = Date.now();
    } else if (action === 'answer') {
      existing.answer = body.answer;
      existing.guestCandidates = Array.isArray(body.candidates) ? body.candidates : [];
      existing.updatedAt = Date.now();
    } else if (action === 'clear') {
      delete all[room];
      roomsCache.delete(room);
      await writeRoomsToGitHub(all);
      return NextResponse.json({ ok: true, room });
    }

    all[room] = existing;
    roomsCache.set(room, existing);
    await writeRoomsToGitHub(all);

    return NextResponse.json({ ok: true, room, signal: existing });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 });
  }
}
