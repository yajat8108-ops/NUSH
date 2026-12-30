import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

const OWNER = 'yajat8108-ops';
const REPO = 'NUSH';
const BRANCH = 'data-sync';

function getGithubToken(): string {
  return process.env.GITHUB_TOKEN || '';
}

export function isGithubStoreConfigured(): boolean {
  return Boolean(getGithubToken());
}

/**
 * Shared server-side login/authorization check for sync, presence, and push routes.
 * Fails CLOSED: if `SYNC_SECRET` is unset, requests are rejected with 503.
 * Callers must supply a matching secret via `Authorization: Bearer <secret>`,
 * `x-sync-secret: <secret>`, or the `nush_sync_session` cookie.
 * Returns a NextResponse error if rejected, or `null` if the request is allowed.
 */
export function requireSyncAuth(req: NextRequest): NextResponse | null {
  const expected = process.env.SYNC_SECRET;
  if (!expected) {
    return NextResponse.json(
      { error: 'SYNC_SECRET is not configured on the server' },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get('authorization') || '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const headerSecret = req.headers.get('x-sync-secret')?.trim() || '';
  const cookieSecret = req.cookies.get('nush_sync_session')?.value?.trim() || '';
  const provided = bearer || headerSecret || cookieSecret;

  if (!provided) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return null;
}

export interface GithubReadResult<T> {
  data: T | null;
  sha: string | null;
  ok: boolean;
}

function buildHeaders(token: string, userAgent: string, withJson = false): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': userAgent,
  };
  if (withJson) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

export async function readGithubJson<T = unknown>(
  filePath: string,
  userAgent = 'Nush-GitHub-Store'
): Promise<GithubReadResult<T>> {
  const token = getGithubToken();
  if (!token) {
    return { data: null, sha: null, ok: false };
  }

  const url = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${filePath}?ref=${BRANCH}`;
  try {
    const res = await fetch(url, {
      headers: buildHeaders(token, userAgent),
      cache: 'no-store',
    });

    if (!res.ok) {
      return { data: null, sha: null, ok: false };
    }

    const json = await res.json();
    const rawContent = Buffer.from(json.content, 'base64').toString('utf-8');
    const parsed = JSON.parse(rawContent) as T;
    return { data: parsed, sha: json.sha || null, ok: true };
  } catch (err) {
    console.error(`[githubStore] read failed for ${filePath}:`, err);
    return { data: null, sha: null, ok: false };
  }
}

export async function writeGithubJson(
  filePath: string,
  data: unknown,
  message: string,
  userAgent = 'Nush-GitHub-Store'
): Promise<{ ok: boolean; status: number; sha: string | null }> {
  const token = getGithubToken();
  if (!token) {
    console.warn(`[githubStore] GITHUB_TOKEN missing; skipped write for ${filePath}`);
    return { ok: false, status: 503, sha: null };
  }

  const getSha = async (): Promise<string | null> => {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${OWNER}/${REPO}/contents/${filePath}?ref=${BRANCH}`,
        {
          headers: buildHeaders(token, userAgent),
          cache: 'no-store',
        }
      );
      if (res.ok) {
        const json = await res.json();
        return json.sha || null;
      }
    } catch {
      // ignore
    }
    return null;
  };

  const contentB64 = Buffer.from(JSON.stringify(data, null, 2)).toString('base64');
  let sha = await getSha();

  const sendPut = async (currentSha: string | null) => {
    const payload: Record<string, unknown> = {
      message,
      content: contentB64,
      branch: BRANCH,
    };
    if (currentSha) payload.sha = currentSha;

    return fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${filePath}`, {
      method: 'PUT',
      headers: buildHeaders(token, userAgent, true),
      body: JSON.stringify(payload),
    });
  };

  try {
    let putRes = await sendPut(sha);

    // Retry once on SHA conflict (409)
    if (putRes.status === 409) {
      sha = await getSha();
      putRes = await sendPut(sha);
    }

    if (!putRes.ok) {
      const text = await putRes.text().catch(() => '');
      console.warn(`[githubStore] write failed for ${filePath}:`, putRes.status, text);
      return { ok: false, status: putRes.status, sha: null };
    }

    const result = await putRes.json().catch(() => null);
    return { ok: true, status: putRes.status, sha: result?.content?.sha || null };
  } catch (err) {
    console.error(`[githubStore] write error for ${filePath}:`, err);
    return { ok: false, status: 500, sha: null };
  }
}
