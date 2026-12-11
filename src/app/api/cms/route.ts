import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { DEFAULT_CMS, CmsContent } from '@/lib/cmsDefaults';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDbInitialized();
    const [secRes, noticeRes, statsRes] = await Promise.all([
      query('SELECT section_key, data FROM cms_sections'),
      query(
        `SELECT id, title, body, meeting_date, created_at
         FROM notices_meetings
         WHERE record_type = 'notice' AND published_public = true
         ORDER BY created_at DESC LIMIT 6`
      ),
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM members WHERE status = 'active') AS active_members,
          (SELECT COALESCE(SUM(savings_balance), 0)::float FROM members) AS total_savings,
          (SELECT COALESCE(SUM(due_amount), 0)::float FROM loans WHERE status IN ('active','overdue')) AS due_loans,
          (SELECT COALESCE(SUM(amount), 0)::float FROM savings_transactions WHERE tx_type = 'deposit' AND tx_date >= CURRENT_DATE - INTERVAL '30 days') AS recent_collection
      `),
    ]);

    const cms: Record<string, unknown> = { ...DEFAULT_CMS };
    for (const row of secRes.rows) {
      cms[row.section_key] = row.data;
    }

    return NextResponse.json({
      cms: cms as unknown as CmsContent,
      notices: noticeRes.rows,
      liveStats: statsRes.rows[0] || {
        active_members: 12,
        total_savings: 1332853.1,
        due_loans: 244275,
        recent_collection: 52000,
      },
    });
  } catch (err) {
    console.error('CMS GET error:', err);
    return NextResponse.json({ cms: DEFAULT_CMS, notices: [], liveStats: null }, { status: 200 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'অনুমোদিত নয় — আগে লগইন করুন' }, { status: 401 });
    }
    await ensureDbInitialized();
    const body = await req.json();
    const { sectionKey, data, fullCms } = body;

    if (fullCms && typeof fullCms === 'object') {
      for (const [k, v] of Object.entries(fullCms)) {
        await query(
          `INSERT INTO cms_sections (section_key, data, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (section_key) DO UPDATE SET data = $2::jsonb, updated_at = NOW()`,
          [k, JSON.stringify(v)]
        );
      }
      await query(
        'INSERT INTO audit_logs (username, action, module, detail) VALUES ($1, $2, $3, $4)',
        [user.username, 'ওয়েবসাইট CMS আপডেট', 'cms', 'সম্পূর্ণ ওয়েবসাইট কন্টেন্ট আপডেট করা হয়েছে']
      );
      return NextResponse.json({ ok: true });
    }

    if (!sectionKey || data === undefined) {
      return NextResponse.json({ error: 'sectionKey এবং data প্রয়োজন' }, { status: 400 });
    }

    await query(
      `INSERT INTO cms_sections (section_key, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (section_key) DO UPDATE SET data = $2::jsonb, updated_at = NOW()`,
      [sectionKey, JSON.stringify(data)]
    );

    await query(
      'INSERT INTO audit_logs (username, action, module, detail) VALUES ($1, $2, $3, $4)',
      [user.username, 'CMS সেকশন আপডেট', 'cms', `সেকশন "${sectionKey}" আপডেট করা হয়েছে`]
    );

    return NextResponse.json({ ok: true, sectionKey });
  } catch (err) {
    console.error('CMS PUT error:', err);
    return NextResponse.json({ error: 'CMS সংরক্ষণে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
