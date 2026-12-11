import { NextResponse } from 'next/server';
import { ensureDbInitialized, provisionNewTenant } from '@/lib/initDb';
import { SESSION_COOKIE_NAME, signSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    await ensureDbInitialized();
    const body = await req.json();
    const name_bn = String(body.name_bn || '').trim();
    const slug = String(body.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    const admin_username = String(body.admin_username || 'admin').trim();
    const admin_password = String(body.admin_password || '');
    const admin_name = String(body.admin_name || name_bn).trim();

    if (!name_bn || !slug || admin_password.length < 4) {
      return NextResponse.json(
        { error: 'সমিতির নাম, ইংরেজি শর্ট-লিংক (slug) এবং কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন' },
        { status: 400 }
      );
    }

    const planLimits: Record<string, number> = {
      স্টার্টার: 500,
      স্ট্যান্ডার্ড: 2500,
      প্রফেশনাল: 7500,
      এন্টারপ্রাইজ: 20000,
    };
    const plan_name = String(body.plan_name || 'স্ট্যান্ডার্ড');

    const { tenant, adminUserId } = await provisionNewTenant({
      slug,
      name_bn,
      name_en: String(body.name_en || name_bn),
      plan_name,
      max_members: planLimits[plan_name] || 2500,
      owner_phone: String(body.owner_phone || ''),
      owner_email: String(body.owner_email || ''),
      address: String(body.address || ''),
      admin_username,
      admin_password,
      admin_name,
    });

    const sessionUser = {
      id: adminUserId,
      tenant_id: tenant.id,
      tenant_slug: tenant.slug,
      tenant_name: tenant.name_bn,
      username: admin_username,
      full_name: admin_name,
      role: 'super_admin',
      is_platform_admin: false,
      branch_id: 1,
      designation: 'সমিতি এডমিন',
      permissions: {
        dashboard: true, centers: true, members: true, savings: true, loans: true,
        dps: true, fdr: true, shares: true, investments: true, insurance: true,
        expenses: true, bank: true, external_loans: true, reports: true, staff: true,
        sms: true, store: true, office: true, settings: true, cms: false,
      },
    };

    const token = signSession(sessionUser);
    const res = NextResponse.json({
      ok: true,
      tenant,
      redirectUrl: `/app/${tenant.slug}/dashboard`,
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    const msg = (err as Error).message || '';
    if (msg.includes('unique') || msg.includes('duplicate')) {
      return NextResponse.json({ error: 'এই শর্ট-লিংক (slug) ইতিমধ্যে ব্যবহৃত হয়েছে, অন্য একটি দিন' }, { status: 409 });
    }
    return NextResponse.json({ error: msg || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে' }, { status: 500 });
  }
}
