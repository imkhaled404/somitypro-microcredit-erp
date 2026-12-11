import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { DEFAULT_CMS, CmsContent } from '@/lib/cmsDefaults';
import PublicWebsite from '@/components/PublicWebsite';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let cms: CmsContent = DEFAULT_CMS;
  let notices: Array<{ id: number; title: string; body: string; meeting_date: string }> = [];
  let liveStats = {
    active_members: 12,
    total_savings: 1332853.1,
    due_loans: 244275,
    recent_collection: 52000,
  };

  try {
    await ensureDbInitialized();
    const [secRes, noticeRes, statsRes] = await Promise.all([
      query('SELECT section_key, data FROM cms_sections'),
      query(
        `SELECT id, title, body, meeting_date::text AS meeting_date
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

    const merged: Record<string, unknown> = { ...DEFAULT_CMS };
    for (const row of secRes.rows) {
      merged[row.section_key] = row.data;
    }
    cms = merged as unknown as CmsContent;
    notices = noticeRes.rows as Array<{ id: number; title: string; body: string; meeting_date: string }>;
    if (statsRes.rows[0]) {
      liveStats = statsRes.rows[0] as {
        active_members: number;
        total_savings: number;
        due_loans: number;
        recent_collection: number;
      };
    }
  } catch (err) {
    console.error('HomePage DB load fallback:', err);
  }

  return <PublicWebsite cms={cms} notices={notices} liveStats={liveStats} />;
}
