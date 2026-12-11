import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureDbInitialized, provisionNewTenant } from '@/lib/initDb';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    await ensureDbInitialized();
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get('mode');

    // Public list for login dropdown
    if (mode === 'public') {
      const res = await query(
        "SELECT id, slug, name_bn, plan_name FROM tenants WHERE status = 'active' ORDER BY id ASC"
      );
      return NextResponse.json({ tenants: res.rows });
    }

    const user = await getSessionUser();
    if (!user || !user.is_platform_admin) {
      return NextResponse.json({ error: 'শুধুমাত্র প্ল্যাটফর্ম সুপার এডমিন এই তথ্য দেখতে পারবেন' }, { status: 403 });
    }

    const res = await query(`
      SELECT t.*,
             (SELECT COUNT(*)::int FROM members m WHERE m.tenant_id = t.id) AS member_count,
             (SELECT COUNT(*)::int FROM users u WHERE u.tenant_id = t.id) AS staff_count,
             (SELECT COALESCE(SUM(savings_balance), 0)::float FROM members m WHERE m.tenant_id = t.id) AS total_savings,
             (SELECT COALESCE(SUM(due_amount), 0)::float FROM loans l WHERE l.tenant_id = t.id AND l.status IN ('active','overdue')) AS total_due_loans
      FROM tenants t
      ORDER BY t.id ASC
    `);
    return NextResponse.json({ tenants: res.rows });
  } catch (err) {
    console.error('Tenants GET error:', err);
    return NextResponse.json({ error: 'সমিতি তালিকা লোড ব্যর্থ হয়েছে' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !user.is_platform_admin) {
      return NextResponse.json({ error: 'অনুমোদিত নয়' }, { status: 403 });
    }
    await ensureDbInitialized();
    const body = await req.json();
    const result = await provisionNewTenant({
      slug: String(body.slug || ''),
      name_bn: String(body.name_bn || ''),
      name_en: String(body.name_en || ''),
      plan_name: String(body.plan_name || 'স্ট্যান্ডার্ড'),
      max_members: Number(body.max_members || 2500),
      owner_phone: String(body.owner_phone || ''),
      owner_email: String(body.owner_email || ''),
      address: String(body.address || ''),
      admin_username: String(body.admin_username || 'demo'),
      admin_password: String(body.admin_password || '123456'),
      admin_name: String(body.admin_name || 'সমিতি এডমিন'),
    });
    return NextResponse.json({ ok: true, tenant: result.tenant });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'সমিতি তৈরি ব্যর্থ হয়েছে' }, { status: 400 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !user.is_platform_admin) {
      return NextResponse.json({ error: 'অনুমোদিত নয়' }, { status: 403 });
    }
    await ensureDbInitialized();
    const body = await req.json();
    const id = Number(body.id);
    if (!id) return NextResponse.json({ error: 'Tenant ID প্রয়োজন' }, { status: 400 });

    await query(
      `UPDATE tenants SET
         name_bn = COALESCE($1, name_bn),
         plan_name = COALESCE($2, plan_name),
         max_members = COALESCE($3, max_members),
         status = COALESCE($4, status),
         expires_at = COALESCE($5::date, expires_at)
       WHERE id = $6`,
      [body.name_bn || null, body.plan_name || null, body.max_members ? Number(body.max_members) : null, body.status || null, body.expires_at || null, id]
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'আপডেট ব্যর্থ হয়েছে' }, { status: 500 });
  }
}
