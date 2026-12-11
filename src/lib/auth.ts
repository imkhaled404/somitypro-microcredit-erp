import crypto from 'crypto';
import { cookies } from 'next/headers';

export interface SessionUser {
  id: number;
  tenant_id: number;
  tenant_slug: string;
  tenant_name: string;
  username: string;
  full_name: string;
  role: string;
  is_platform_admin?: boolean;
  branch_id: number;
  designation: string;
  permissions?: Record<string, boolean>;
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
      tenant_id: parsed.tenant_id || 1,
      tenant_slug: parsed.tenant_slug || 'shapla',
      tenant_name: parsed.tenant_name || 'শাপলা সমবায় সমিতি লিঃ',
      username: parsed.username,
      full_name: parsed.full_name,
      role: parsed.role,
      is_platform_admin: Boolean(parsed.is_platform_admin || parsed.role === 'super_admin' && parsed.username === 'demo'),
      branch_id: parsed.branch_id || 1,
      designation: parsed.designation || 'এডমিন',
      permissions: parsed.permissions || {},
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

export function hasPermission(user: SessionUser | null, moduleKey: string): boolean {
  if (!user) return false;
  if (user.is_platform_admin || user.role === 'super_admin') return true;
  if (!user.permissions || Object.keys(user.permissions).length === 0) return true;
  return Boolean(user.permissions[moduleKey]);
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
