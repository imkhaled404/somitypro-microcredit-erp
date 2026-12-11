import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { getSessionUser, SESSION_COOKIE_NAME, signSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !user.is_platform_admin) {
      return NextResponse.json({ error: 'শুধুমাত্র সুপার এডমিন সমিতি সুইচ করতে পারবেন' }, { status: 403 });
    }
    await ensureDbInitialized();
    const body = await req.json();
    const tenantId = Number(body.tenant_id);
    const tRes = await query('SELECT id, slug, name_bn FROM tenants WHERE id = $1 LIMIT 1', [tenantId]);
    const tenant = tRes.rows[0];
    if (!tenant) {
      return NextResponse.json({ error: 'সমিতি পাওয়া যায়নি' }, { status: 404 });
    }

    const updatedSession = {
      ...user,
      tenant_id: tenant.id,
      tenant_slug: tenant.slug,
      tenant_name: tenant.name_bn,
      is_platform_admin: true,
    };

    const token = signSession(updatedSession);
    const res = NextResponse.json({ ok: true, redirectUrl: `/app/${tenant.slug}/dashboard`, tenant });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'সমিতি সুইচ ব্যর্থ হয়েছে' }, { status: 500 });
  }
}
