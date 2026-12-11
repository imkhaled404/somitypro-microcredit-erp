import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { SESSION_COOKIE_NAME, signSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    await ensureDbInitialized();
    const body = await req.json();
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const tenantSlug = String(body.tenantSlug || 'shapla').trim().toLowerCase();

    if (!username || !password) {
      return NextResponse.json({ error: 'ইউজারনেম এবং পাসওয়ার্ড আবশ্যক' }, { status: 400 });
    }

    const tRes = await query(
      'SELECT id, slug, name_bn, status, expires_at FROM tenants WHERE LOWER(slug) = $1 LIMIT 1',
      [tenantSlug]
    );
    const tenant = tRes.rows[0];
    if (!tenant) {
      return NextResponse.json({ error: `সমিতি কোড "${tenantSlug}" পাওয়া যায়নি` }, { status: 404 });
    }
    if (tenant.status !== 'active') {
      return NextResponse.json({ error: 'এই সমিতির সাবস্ক্রিপশন সাময়িকভাবে স্থগিত (Suspended) করা হয়েছে' }, { status: 403 });
    }

    const res = await query(
      `SELECT id, tenant_id, username, password_hash, full_name, role, is_platform_admin,
              branch_id, designation, status, permissions
       FROM users
       WHERE tenant_id = $1 AND LOWER(username) = LOWER($2) LIMIT 1`,
      [tenant.id, username]
    );

    const user = res.rows[0];
    if (!user) {
      return NextResponse.json({ error: 'সঠিক ইউজারনেম বা পাসওয়ার্ড দিন (ডেমো: demo / 123456)' }, { status: 401 });
    }
    if (user.status !== 'active') {
      return NextResponse.json({ error: 'এই স্টাফ অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে' }, { status: 403 });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'পাসওয়ার্ড সঠিক নয় (ডেমো: demo / 123456)' }, { status: 401 });
    }

    const sessionUser = {
      id: user.id,
      tenant_id: tenant.id,
      tenant_slug: tenant.slug,
      tenant_name: tenant.name_bn,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      is_platform_admin: Boolean(user.is_platform_admin),
      branch_id: user.branch_id || 1,
      designation: user.designation || 'এডমিন',
      permissions: user.permissions || {},
    };

    await query(
      'INSERT INTO audit_logs (tenant_id, username, action, module, detail) VALUES ($1,$2,$3,$4,$5)',
      [tenant.id, user.username, 'লগইন', 'auth', `${user.full_name} (${tenant.slug}) সিস্টেমে লগইন করেছেন`]
    );

    const token = signSession(sessionUser);
    const response = NextResponse.json({ user: sessionUser, ok: true, redirectUrl: `/app/${tenant.slug}/dashboard` });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'সার্ভার ত্রুটি হয়েছে, আবার চেষ্টা করুন' }, { status: 500 });
  }
}
