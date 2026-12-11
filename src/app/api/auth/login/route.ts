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

    if (!username || !password) {
      return NextResponse.json({ error: 'ইউজারনেম এবং পাসওয়ার্ড আবশ্যক' }, { status: 400 });
    }

    const res = await query(
      'SELECT id, username, password_hash, full_name, role, branch_id, designation, status FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1',
      [username]
    );

    const user = res.rows[0];
    if (!user) {
      return NextResponse.json({ error: 'সঠিক ইউজারনেম বা পাসওয়ার্ড দিন (ডেমো: demo / 123456)' }, { status: 401 });
    }
    if (user.status !== 'active') {
      return NextResponse.json({ error: 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে' }, { status: 403 });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'পাসওয়ার্ড সঠিক নয় (ডেমো: demo / 123456)' }, { status: 401 });
    }

    const sessionUser = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      branch_id: user.branch_id || 1,
      designation: user.designation || 'এডমিন',
    };

    await query(
      'INSERT INTO audit_logs (username, action, module, detail) VALUES ($1, $2, $3, $4)',
      [user.username, 'লগইন', 'auth', `${user.full_name} সিস্টেমে লগইন করেছেন`]
    );

    const token = signSession(sessionUser);
    const response = NextResponse.json({ user: sessionUser, ok: true });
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
