import crypto from 'crypto';
import { cookies } from 'next/headers';

export interface SessionUser {
  id: number;
  username: string;
  full_name: string;
  role: string;
  branch_id: number;
  designation: string;
}

const COOKIE_NAME = 'somitypro_session';

function getSecret(): string {
  return process.env.AUTH_SECRET || 'somitypro-prod-secret-key-2026-x9k2m7';
}

export function signSession(user: SessionUser): string {
  const payload = Buffer.from(
    JSON.stringify({ ...user, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return {
      id: parsed.id,
      username: parsed.username,
      full_name: parsed.full_name,
      role: parsed.role,
      branch_id: parsed.branch_id,
      designation: parsed.designation,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
