import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { getSessionUser } from '@/lib/auth';
import { DEFAULT_SOCIETY_SETTINGS } from '@/lib/cmsDefaults';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await ensureDbInitialized();
    const tid = user.tenant_id || 1;

    const [
      tenantRes,
      kpiRes,
      chartSavingsRes,
      chartLoansRes,
      recentRes,
      parRes,
      branchesRes,
      centersRes,
      staffRes,
      loanTypesRes,
      savingsSchemesRes,
      dpsSchemesRes,
      fdrSchemesRes,
      expenseHeadsRes,
      settingsRes,
    ] = await Promise.all([
      query('SELECT id, slug, name_bn, name_en, plan_name, max_members, expires_at, status FROM tenants WHERE id = $1', [tid]),
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM members WHERE tenant_id=$1 AND status = 'active') AS active_members,
          (SELECT COUNT(*)::int FROM members WHERE tenant_id=$1) AS total_members,
          (SELECT COUNT(*)::int FROM centers WHERE tenant_id=$1 AND status = 'active') AS total_centers,
          (SELECT COALESCE(SUM(savings_balance), 0)::float FROM members WHERE tenant_id=$1) AS total_savings,
          (SELECT COALESCE(SUM(amount), 0)::float FROM savings_transactions WHERE tenant_id=$1 AND tx_type = 'deposit' AND tx_date = CURRENT_DATE) AS today_savings,
          (SELECT COALESCE(SUM(due_amount), 0)::float FROM loans WHERE tenant_id=$1 AND status IN ('active','overdue')) AS total_due_loans,
          (SELECT COUNT(*)::int FROM loans WHERE tenant_id=$1 AND status IN ('active','overdue')) AS active_loans_count,
          (SELECT COUNT(*)::int FROM loans WHERE tenant_id=$1 AND status = 'pending') AS pending_loans_count,
          (SELECT COUNT(*)::int FROM loans WHERE tenant_id=$1 AND status = 'overdue') AS overdue_loans_count,
          (SELECT COALESCE(SUM(total_installments - paid_installments), 0)::int FROM loans WHERE tenant_id=$1 AND status = 'overdue') AS overdue_installments,
          (SELECT COALESCE(SUM(amount), 0)::float FROM loan_repayments WHERE tenant_id=$1 AND paid_date = CURRENT_DATE) AS today_loan_collection,
          (SELECT COALESCE(SUM(total_deposited), 0)::float FROM dps_accounts WHERE tenant_id=$1 AND status = 'active') AS total_dps,
          (SELECT COALESCE(SUM(principal_amount), 0)::float FROM fdr_accounts WHERE tenant_id=$1 AND status = 'active') AS total_fdr,
          (SELECT COALESCE(SUM(total_capital), 0)::float FROM share_accounts WHERE tenant_id=$1 AND status = 'active') AS total_shares,
          (SELECT COALESCE(SUM(capital_amount), 0)::float FROM investments WHERE tenant_id=$1 AND status = 'active') AS total_investments,
          (SELECT COALESCE(SUM(current_balance), 0)::float FROM bank_accounts WHERE tenant_id=$1 AND status = 'active') AS total_bank,
          (SELECT COALESCE(SUM(CASE WHEN tx_type = 'deposit' THEN amount ELSE -amount END), 0)::float FROM insurance_transactions WHERE tenant_id=$1) AS insurance_fund,
          (SELECT COALESCE(SUM(CASE WHEN voucher_type IN ('opening_cash','income') THEN amount ELSE -amount END), 0)::float FROM vouchers WHERE tenant_id=$1) AS voucher_net
      `, [tid]),
      query(`
        SELECT to_char(date_trunc('month', tx_date), 'YYYY-MM') AS ym,
               COALESCE(SUM(CASE WHEN tx_type = 'deposit' THEN amount ELSE 0 END), 0)::float AS total
        FROM savings_transactions
        WHERE tenant_id = $1 AND tx_date >= CURRENT_DATE - INTERVAL '6 months'
        GROUP BY 1 ORDER BY 1
      `, [tid]),
      query(`
        SELECT to_char(date_trunc('month', paid_date), 'YYYY-MM') AS ym,
               COALESCE(SUM(amount), 0)::float AS total
        FROM loan_repayments
        WHERE tenant_id = $1 AND paid_date >= CURRENT_DATE - INTERVAL '6 months'
        GROUP BY 1 ORDER BY 1
      `, [tid]),
      query(`
        (
          SELECT 'savings' AS source, s.id, m.name_bn AS member_name, m.member_code,
                 CASE s.tx_type
                   WHEN 'deposit' THEN 'সাধারণ সঞ্চয় জমা'
                   WHEN 'withdraw' THEN 'সঞ্চয় উত্তোলন'
                   WHEN 'profit' THEN 'সঞ্চয় লভ্যাংশ'
                   WHEN 'transfer_in' THEN 'সঞ্চয় ট্রান্সফার (জমা)'
                   WHEN 'transfer_out' THEN 'সঞ্চয় ট্রান্সফার (প্রদান)'
                   WHEN 'fee' THEN 'সমিতি ফি আদায়'
                   WHEN 'late_fee' THEN 'বিলম্ব ফি'
                   ELSE 'সার্ভিস চার্জ'
                 END AS label,
                 CASE WHEN s.tx_type IN ('withdraw','transfer_out') THEN -s.amount ELSE s.amount END::float AS signed_amount,
                 s.payment_method, s.receipt_no, s.tx_date AS tx_date
          FROM savings_transactions s
          JOIN members m ON m.id = s.member_id
          WHERE s.tenant_id = $1
          ORDER BY s.tx_date DESC, s.id DESC LIMIT 6
        )
        UNION ALL
        (
          SELECT 'loan' AS source, r.id, m.name_bn AS member_name, m.member_code,
                 'ঋণ কিস্তি আদায় (#' || r.installment_no || ')' AS label,
                 r.amount::float AS signed_amount,
                 r.payment_method, r.receipt_no, r.paid_date AS tx_date
          FROM loan_repayments r
          JOIN members m ON m.id = r.member_id
          WHERE r.tenant_id = $1
          ORDER BY r.paid_date DESC, r.id DESC LIMIT 6
        )
        UNION ALL
        (
          SELECT 'fdr' AS source, f.id, m.name_bn AS member_name, m.member_code,
                 CASE WHEN f.tx_type = 'profit_payout' THEN 'FDR মুনাফা প্রদান' ELSE 'FDR জমা' END AS label,
                 CASE WHEN f.tx_type IN ('profit_payout','withdraw') THEN -f.amount ELSE f.amount END::float AS signed_amount,
                 f.payment_method, f.receipt_no, f.tx_date AS tx_date
          FROM fdr_transactions f
          JOIN members m ON m.id = f.member_id
          WHERE f.tenant_id = $1
          ORDER BY f.tx_date DESC, f.id DESC LIMIT 4
        )
        ORDER BY tx_date DESC LIMIT 12
      `, [tid]),
      query(`
        SELECT
          COALESCE(SUM(CASE WHEN overdue_days BETWEEN 1 AND 30 THEN due_amount ELSE 0 END), 0)::float AS par_30,
          COALESCE(SUM(CASE WHEN overdue_days BETWEEN 31 AND 60 THEN due_amount ELSE 0 END), 0)::float AS par_60,
          COALESCE(SUM(CASE WHEN overdue_days > 60 THEN due_amount ELSE 0 END), 0)::float AS par_90_plus,
          COALESCE(SUM(CASE WHEN status IN ('active','overdue') THEN due_amount ELSE 0 END), 0)::float AS total_portfolio
        FROM loans WHERE tenant_id = $1
      `, [tid]),
      query('SELECT * FROM branches WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
      query(`
        SELECT c.*, b.name_bn AS branch_name, u.full_name AS officer_name,
               (SELECT COUNT(*)::int FROM members m WHERE m.center_id = c.id AND m.tenant_id = $1) AS member_count
        FROM centers c
        LEFT JOIN branches b ON b.id = c.branch_id
        LEFT JOIN users u ON u.id = c.officer_id
        WHERE c.tenant_id = $1
        ORDER BY c.id ASC
      `, [tid]),
      query('SELECT id, username, full_name, role, designation, phone, email, branch_id, salary, status, permissions FROM users WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
      query('SELECT * FROM loan_types WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
      query('SELECT * FROM savings_schemes WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
      query('SELECT * FROM dps_schemes WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
      query('SELECT * FROM fdr_schemes WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
      query('SELECT * FROM expense_heads WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
      query("SELECT value FROM society_settings WHERE key = $1 OR (key = 'main' AND $2 = 1) ORDER BY CASE WHEN key = $1 THEN 0 ELSE 1 END LIMIT 1", [`tenant_${tid}`, tid]),
    ]);

    const savMap = new Map<string, number>();
    for (const r of chartSavingsRes.rows) savMap.set(r.ym, r.total);
    const loanMap = new Map<string, number>();
    for (const r of chartLoansRes.rows) loanMap.set(r.ym, r.total);

    const months: Array<{ ym: string; label: string; savings: number; loans: number }> = [];
    const now = new Date();
    const bnMonths = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        ym,
        label: `${bnMonths[d.getMonth()]} ${d.getFullYear()}`,
        savings: savMap.get(ym) || 0,
        loans: loanMap.get(ym) || 0,
      });
    }

    const kpi = kpiRes.rows[0];
    const cashInHand = Math.max(
      0,
      (kpi.voucher_net || 0) +
        (kpi.total_savings || 0) * 0.35 +
        (kpi.total_shares || 0) -
        (kpi.total_due_loans || 0) * 0.25
    );

    const tenant = tenantRes.rows[0] || { id: tid, slug: user.tenant_slug, name_bn: user.tenant_name, plan_name: 'এন্টারপ্রাইজ', max_members: 20000 };

    return NextResponse.json({
      user,
      tenant,
      kpi: { ...kpi, cash_in_hand: Math.round(cashInHand) },
      chart: months,
      recentTransactions: recentRes.rows,
      par: parRes.rows[0],
      branches: branchesRes.rows,
      centers: centersRes.rows,
      staff: staffRes.rows,
      loanTypes: loanTypesRes.rows,
      savingsSchemes: savingsSchemesRes.rows,
      dpsSchemes: dpsSchemesRes.rows,
      fdrSchemes: fdrSchemesRes.rows,
      expenseHeads: expenseHeadsRes.rows,
      settings: { ...DEFAULT_SOCIETY_SETTINGS, orgNameBn: tenant.name_bn, ...(settingsRes.rows[0]?.value || {}) },
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    return NextResponse.json({ error: 'ডেটা লোড করতে সমস্যা হয়েছে' }, { status: 500 });
  }
}
