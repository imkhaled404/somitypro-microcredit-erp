import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await ensureDbInitialized();
    const tid = user.tenant_id || 1;
    const { searchParams } = new URL(req.url);
    const entity = searchParams.get('entity') || 'members';

    switch (entity) {
      case 'branches': {
        const res = await query(`
          SELECT b.*,
                 (SELECT COUNT(*)::int FROM centers c WHERE c.branch_id = b.id AND c.tenant_id=$1) AS center_count,
                 (SELECT COUNT(*)::int FROM members m WHERE m.branch_id = b.id AND m.tenant_id=$1) AS member_count
          FROM branches b WHERE b.tenant_id = $1 ORDER BY b.id ASC
        `, [tid]);
        return NextResponse.json({ items: res.rows });
      }
      case 'centers': {
        const res = await query(`
          SELECT c.*, b.name_bn AS branch_name, u.full_name AS officer_name,
                 (SELECT COUNT(*)::int FROM members m WHERE m.center_id = c.id AND m.tenant_id=$1) AS member_count
          FROM centers c
          LEFT JOIN branches b ON b.id = c.branch_id
          LEFT JOIN users u ON u.id = c.officer_id
          WHERE c.tenant_id = $1
          ORDER BY c.id ASC
        `, [tid]);
        return NextResponse.json({ items: res.rows });
      }
      case 'members': {
        const res = await query(`
          SELECT m.*, b.name_bn AS branch_name, c.name_bn AS center_name, u.full_name AS officer_name,
                 COALESCE((SELECT SUM(due_amount)::float FROM loans l WHERE l.member_id = m.id AND l.tenant_id=$1 AND l.status IN ('active','overdue')), 0) AS loan_due,
                 COALESCE((SELECT SUM(total_deposited)::float FROM dps_accounts d WHERE d.member_id = m.id AND d.tenant_id=$1 AND d.status = 'active'), 0) AS dps_balance,
                 COALESCE((SELECT SUM(principal_amount)::float FROM fdr_accounts f WHERE f.member_id = m.id AND f.tenant_id=$1 AND f.status = 'active'), 0) AS fdr_balance
          FROM members m
          LEFT JOIN branches b ON b.id = m.branch_id
          LEFT JOIN centers c ON c.id = m.center_id
          LEFT JOIN users u ON u.id = m.officer_id
          WHERE m.tenant_id = $1
          ORDER BY m.id DESC
        `, [tid]);
        return NextResponse.json({ items: res.rows });
      }
      case 'member_ledger': {
        const mid = Number(searchParams.get('member_id') || 0);
        if (!mid) return NextResponse.json({ transactions: [] });
        const [memRes, txRes] = await Promise.all([
          query('SELECT * FROM members WHERE id = $1 AND tenant_id = $2', [mid, tid]),
          query(`
            (SELECT 'সঞ্চয় (' || tx_type || ')' AS category, receipt_no, amount::float, payment_method, note, tx_date FROM savings_transactions WHERE member_id = $1 AND tenant_id = $2)
            UNION ALL
            (SELECT 'লোন কিস্তি (#' || installment_no || ')' AS category, receipt_no, amount::float, payment_method, note, paid_date AS tx_date FROM loan_repayments WHERE member_id = $1 AND tenant_id = $2)
            UNION ALL
            (SELECT 'DPS (' || tx_type || ')' AS category, receipt_no, amount::float, payment_method, note, tx_date FROM dps_transactions WHERE member_id = $1 AND tenant_id = $2)
            UNION ALL
            (SELECT 'FDR (' || tx_type || ')' AS category, receipt_no, amount::float, payment_method, note, tx_date FROM fdr_transactions WHERE member_id = $1 AND tenant_id = $2)
            UNION ALL
            (SELECT 'শেয়ার (' || tx_type || ')' AS category, receipt_no, amount::float, payment_method, note, tx_date FROM share_transactions WHERE member_id = $1 AND tenant_id = $2)
            ORDER BY tx_date DESC LIMIT 200
          `, [mid, tid]),
        ]);
        return NextResponse.json({ member: memRes.rows[0] || null, transactions: txRes.rows });
      }
      case 'savings': {
        const [members, txs, schemes] = await Promise.all([
          query(`
            SELECT m.id, m.member_code, m.name_bn, m.mobile, m.savings_balance, m.savings_status, m.savings_scheme_id, m.status, c.name_bn AS center_name
            FROM members m LEFT JOIN centers c ON c.id = m.center_id
            WHERE m.tenant_id = $1
            ORDER BY m.id DESC
          `, [tid]),
          query(`
            SELECT s.*, m.name_bn AS member_name, m.member_code, m.mobile, c.name_bn AS center_name
            FROM savings_transactions s
            JOIN members m ON m.id = s.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            WHERE s.tenant_id = $1
            ORDER BY s.tx_date DESC, s.id DESC LIMIT 200
          `, [tid]),
          query('SELECT * FROM savings_schemes WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
        ]);
        return NextResponse.json({ members: members.rows, transactions: txs.rows, schemes: schemes.rows });
      }
      case 'loans': {
        const [loans, repayments, types] = await Promise.all([
          query(`
            SELECT l.*, m.name_bn AS member_name, m.member_code, m.mobile, m.savings_balance, c.name_bn AS center_name
            FROM loans l
            JOIN members m ON m.id = l.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            WHERE l.tenant_id = $1
            ORDER BY l.id DESC
          `, [tid]),
          query(`
            SELECT r.*, l.loan_no, m.name_bn AS member_name, m.member_code, c.name_bn AS center_name
            FROM loan_repayments r
            JOIN loans l ON l.id = r.loan_id
            JOIN members m ON m.id = r.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            WHERE r.tenant_id = $1
            ORDER BY r.paid_date DESC, r.id DESC LIMIT 200
          `, [tid]),
          query('SELECT * FROM loan_types WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
        ]);
        return NextResponse.json({ loans: loans.rows, repayments: repayments.rows, types: types.rows });
      }
      case 'dps': {
        const [schemes, accounts, transactions] = await Promise.all([
          query('SELECT * FROM dps_schemes WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
          query(`
            SELECT d.*, m.name_bn AS member_name, m.member_code, m.mobile
            FROM dps_accounts d JOIN members m ON m.id = d.member_id
            WHERE d.tenant_id = $1
            ORDER BY d.id DESC
          `, [tid]),
          query(`
            SELECT t.*, d.account_no, m.name_bn AS member_name, m.member_code
            FROM dps_transactions t
            JOIN dps_accounts d ON d.id = t.dps_account_id
            JOIN members m ON m.id = t.member_id
            WHERE t.tenant_id = $1
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `, [tid]),
        ]);
        return NextResponse.json({ schemes: schemes.rows, accounts: accounts.rows, transactions: transactions.rows });
      }
      case 'fdr': {
        const [schemes, accounts, transactions] = await Promise.all([
          query('SELECT * FROM fdr_schemes WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
          query(`
            SELECT f.*, m.name_bn AS member_name, m.member_code, m.mobile
            FROM fdr_accounts f JOIN members m ON m.id = f.member_id
            WHERE f.tenant_id = $1
            ORDER BY f.id DESC
          `, [tid]),
          query(`
            SELECT t.*, f.account_no, m.name_bn AS member_name, m.member_code
            FROM fdr_transactions t
            JOIN fdr_accounts f ON f.id = t.fdr_account_id
            JOIN members m ON m.id = t.member_id
            WHERE t.tenant_id = $1
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `, [tid]),
        ]);
        return NextResponse.json({ schemes: schemes.rows, accounts: accounts.rows, transactions: transactions.rows });
      }
      case 'shares': {
        const [accounts, transactions] = await Promise.all([
          query(`
            SELECT s.*, m.name_bn AS member_name, m.member_code, m.mobile
            FROM share_accounts s JOIN members m ON m.id = s.member_id
            WHERE s.tenant_id = $1
            ORDER BY s.id DESC
          `, [tid]),
          query(`
            SELECT t.*, s.account_no, m.name_bn AS member_name, m.member_code
            FROM share_transactions t
            JOIN share_accounts s ON s.id = t.share_account_id
            JOIN members m ON m.id = t.member_id
            WHERE t.tenant_id = $1
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `, [tid]),
        ]);
        return NextResponse.json({ accounts: accounts.rows, transactions: transactions.rows });
      }
      case 'investments': {
        const [investments, transactions] = await Promise.all([
          query('SELECT * FROM investments WHERE tenant_id = $1 ORDER BY id DESC', [tid]),
          query(`
            SELECT t.*, i.inv_no, i.project_name
            FROM investment_transactions t JOIN investments i ON i.id = t.investment_id
            WHERE t.tenant_id = $1
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `, [tid]),
        ]);
        return NextResponse.json({ investments: investments.rows, transactions: transactions.rows });
      }
      case 'insurance': {
        const [transactions, activeLoans] = await Promise.all([
          query(`
            SELECT t.*, m.name_bn AS member_name, m.member_code, l.loan_no
            FROM insurance_transactions t
            LEFT JOIN members m ON m.id = t.member_id
            LEFT JOIN loans l ON l.id = t.loan_id
            WHERE t.tenant_id = $1
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `, [tid]),
          query(`
            SELECT l.id, l.loan_no, l.due_amount, m.id AS member_id, m.name_bn AS member_name, m.member_code
            FROM loans l JOIN members m ON m.id = l.member_id
            WHERE l.tenant_id = $1 AND l.status IN ('active','overdue')
          `, [tid]),
        ]);
        return NextResponse.json({ transactions: transactions.rows, activeLoans: activeLoans.rows });
      }
      case 'expenses': {
        const [heads, vouchers, journals, closings] = await Promise.all([
          query(`
            SELECT h.*,
                   COALESCE((SELECT SUM(v.amount)::float FROM vouchers v WHERE v.head_id = h.id AND v.tenant_id = $1), 0) AS total_amount
            FROM expense_heads h WHERE h.tenant_id = $1 ORDER BY h.id ASC
          `, [tid]),
          query('SELECT * FROM vouchers WHERE tenant_id = $1 ORDER BY tx_date DESC, id DESC LIMIT 200', [tid]),
          query('SELECT * FROM journal_entries WHERE tenant_id = $1 ORDER BY entry_date DESC, id DESC LIMIT 150', [tid]),
          query('SELECT * FROM cash_closings WHERE tenant_id = $1 ORDER BY closing_date DESC LIMIT 60', [tid]),
        ]);
        return NextResponse.json({ heads: heads.rows, vouchers: vouchers.rows, journals: journals.rows, closings: closings.rows });
      }
      case 'bank': {
        const [accounts, transactions] = await Promise.all([
          query('SELECT * FROM bank_accounts WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
          query(`
            SELECT t.*, b.bank_name, b.account_name, b.account_no
            FROM bank_transactions t JOIN bank_accounts b ON b.id = t.bank_account_id
            WHERE t.tenant_id = $1
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `, [tid]),
        ]);
        return NextResponse.json({ accounts: accounts.rows, transactions: transactions.rows });
      }
      case 'external_loans': {
        const res = await query('SELECT * FROM external_loans WHERE tenant_id = $1 ORDER BY id DESC', [tid]);
        return NextResponse.json({ items: res.rows });
      }
      case 'staff': {
        const [users, designations, attendance] = await Promise.all([
          query(`
            SELECT u.id, u.username, u.full_name, u.role, u.designation, u.phone, u.email,
                   u.branch_id, b.name_bn AS branch_name, u.nid, u.salary, u.permissions,
                   u.edit_window_minutes, u.status, u.join_date
            FROM users u LEFT JOIN branches b ON b.id = u.branch_id
            WHERE u.tenant_id = $1
            ORDER BY u.id ASC
          `, [tid]),
          query('SELECT * FROM designations WHERE tenant_id = $1 ORDER BY id ASC', [tid]),
          query(`
            SELECT a.*, u.full_name, u.designation
            FROM staff_attendance a JOIN users u ON u.id = a.user_id
            WHERE a.tenant_id = $1
            ORDER BY a.attendance_date DESC, a.id DESC LIMIT 100
          `, [tid]),
        ]);
        return NextResponse.json({ users: users.rows, designations: designations.rows, attendance: attendance.rows });
      }
      case 'sms': {
        const logs = await query('SELECT * FROM sms_email_logs WHERE tenant_id = $1 ORDER BY id DESC LIMIT 150', [tid]);
        return NextResponse.json({ logs: logs.rows });
      }
      case 'store': {
        const items = await query('SELECT * FROM store_items WHERE tenant_id = $1 ORDER BY id ASC', [tid]);
        return NextResponse.json({ items: items.rows });
      }
      case 'office': {
        const items = await query('SELECT * FROM notices_meetings WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 100', [tid]);
        return NextResponse.json({ items: items.rows });
      }
      case 'support': {
        const [tickets, audit] = await Promise.all([
          query('SELECT * FROM support_tickets WHERE tenant_id = $1 ORDER BY id DESC LIMIT 100', [tid]),
          query('SELECT * FROM audit_logs WHERE tenant_id = $1 ORDER BY id DESC LIMIT 100', [tid]),
        ]);
        return NextResponse.json({ tickets: tickets.rows, audit: audit.rows });
      }
      case 'reports': {
        const [summary, dailySavings, dailyLoans, overdueLoans, memberBalances, vouchers, bankTxs, journals, closings, staffPerf] = await Promise.all([
          query(`
            SELECT
              (SELECT COUNT(*)::int FROM members WHERE tenant_id=$1) AS total_members,
              (SELECT COUNT(*)::int FROM members WHERE tenant_id=$1 AND status='active') AS active_members,
              (SELECT COALESCE(SUM(savings_balance),0)::float FROM members WHERE tenant_id=$1) AS total_savings,
              (SELECT COALESCE(SUM(total_deposited),0)::float FROM dps_accounts WHERE tenant_id=$1 AND status='active') AS total_dps,
              (SELECT COALESCE(SUM(principal_amount),0)::float FROM fdr_accounts WHERE tenant_id=$1 AND status='active') AS total_fdr,
              (SELECT COALESCE(SUM(total_capital),0)::float FROM share_accounts WHERE tenant_id=$1 AND status='active') AS total_shares,
              (SELECT COALESCE(SUM(principal_amount),0)::float FROM loans WHERE tenant_id=$1 AND status IN ('active','overdue','closed')) AS total_loan_disbursed,
              (SELECT COALESCE(SUM(paid_amount),0)::float FROM loans WHERE tenant_id=$1) AS total_loan_recovered,
              (SELECT COALESCE(SUM(due_amount),0)::float FROM loans WHERE tenant_id=$1 AND status IN ('active','overdue')) AS total_loan_due,
              (SELECT COALESCE(SUM(profit_amount),0)::float FROM loans WHERE tenant_id=$1 AND status IN ('active','overdue','closed')) AS projected_loan_profit,
              (SELECT COALESCE(SUM(capital_amount),0)::float FROM investments WHERE tenant_id=$1 AND status='active') AS total_investments,
              (SELECT COALESCE(SUM(total_collected),0)::float FROM investments WHERE tenant_id=$1) AS total_inv_collected,
              (SELECT COALESCE(SUM(CASE WHEN tx_type='deposit' THEN amount ELSE -amount END),0)::float FROM insurance_transactions WHERE tenant_id=$1) AS insurance_balance,
              (SELECT COALESCE(SUM(CASE WHEN voucher_type='income' THEN amount ELSE 0 END),0)::float FROM vouchers WHERE tenant_id=$1) AS other_income,
              (SELECT COALESCE(SUM(CASE WHEN voucher_type IN ('expense','salary') THEN amount ELSE 0 END),0)::float FROM vouchers WHERE tenant_id=$1) AS total_expenses,
              (SELECT COALESCE(SUM(CASE WHEN voucher_type='opening_cash' THEN amount ELSE 0 END),0)::float FROM vouchers WHERE tenant_id=$1) AS opening_cash,
              (SELECT COALESCE(SUM(current_balance),0)::float FROM bank_accounts WHERE tenant_id=$1 AND status='active') AS bank_balance,
              (SELECT COALESCE(SUM(principal_amount - paid_amount),0)::float FROM external_loans WHERE tenant_id=$1 AND category='borrow') AS ext_borrow_due,
              (SELECT COALESCE(SUM(principal_amount - paid_amount),0)::float FROM external_loans WHERE tenant_id=$1 AND category='karj') AS karj_due
          `, [tid]),
          query(`
            SELECT s.id, s.receipt_no, m.name_bn AS member_name, m.member_code, c.name_bn AS center_name,
                   s.tx_type, s.amount::float, s.payment_method, s.collected_by, s.tx_date
            FROM savings_transactions s
            JOIN members m ON m.id = s.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            WHERE s.tenant_id = $1
            ORDER BY s.tx_date DESC, s.id DESC LIMIT 120
          `, [tid]),
          query(`
            SELECT r.id, r.receipt_no, l.loan_no, m.name_bn AS member_name, m.member_code, c.name_bn AS center_name,
                   r.amount::float, r.late_fee::float, r.payment_method, r.collector_name, r.paid_date
            FROM loan_repayments r
            JOIN loans l ON l.id = r.loan_id
            JOIN members m ON m.id = r.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            WHERE r.tenant_id = $1
            ORDER BY r.paid_date DESC, r.id DESC LIMIT 120
          `, [tid]),
          query(`
            SELECT l.*, m.name_bn AS member_name, m.member_code, m.mobile, c.name_bn AS center_name
            FROM loans l JOIN members m ON m.id = l.member_id LEFT JOIN centers c ON c.id = m.center_id
            WHERE l.tenant_id = $1 AND l.status IN ('overdue','active') AND l.due_amount > 0
            ORDER BY l.overdue_days DESC, l.due_amount DESC
          `, [tid]),
          query(`
            SELECT m.id, m.member_code, m.name_bn, m.mobile, c.name_bn AS center_name,
                   m.savings_balance::float, m.share_balance::float,
                   COALESCE((SELECT SUM(due_amount)::float FROM loans l WHERE l.member_id = m.id AND l.tenant_id=$1 AND l.status IN ('active','overdue')),0) AS loan_due,
                   COALESCE((SELECT SUM(total_deposited)::float FROM dps_accounts d WHERE d.member_id = m.id AND d.tenant_id=$1),0) AS dps_total,
                   COALESCE((SELECT SUM(principal_amount)::float FROM fdr_accounts f WHERE f.member_id = m.id AND f.tenant_id=$1),0) AS fdr_total
            FROM members m LEFT JOIN centers c ON c.id = m.center_id
            WHERE m.tenant_id = $1
            ORDER BY m.member_code ASC
          `, [tid]),
          query('SELECT * FROM vouchers WHERE tenant_id = $1 ORDER BY tx_date DESC LIMIT 120', [tid]),
          query('SELECT t.*, b.bank_name, b.account_no FROM bank_transactions t JOIN bank_accounts b ON b.id=t.bank_account_id WHERE t.tenant_id=$1 ORDER BY t.tx_date DESC LIMIT 100', [tid]),
          query('SELECT * FROM journal_entries WHERE tenant_id = $1 ORDER BY entry_date DESC, id DESC LIMIT 100', [tid]),
          query('SELECT * FROM cash_closings WHERE tenant_id = $1 ORDER BY closing_date DESC LIMIT 30', [tid]),
          query(`
            SELECT u.id, u.full_name, u.designation, u.salary::float,
                   (SELECT COUNT(*)::int FROM members m WHERE m.officer_id = u.id AND m.tenant_id=$1) AS assigned_members,
                   COALESCE((SELECT SUM(s.amount)::float FROM savings_transactions s WHERE s.collected_by = u.full_name AND s.tenant_id=$1 AND s.tx_type='deposit'),0) AS savings_collected,
                   COALESCE((SELECT SUM(r.amount)::float FROM loan_repayments r WHERE r.collector_name = u.full_name AND r.tenant_id=$1),0) AS loan_collected
            FROM users u WHERE u.tenant_id = $1 ORDER BY u.id ASC
          `, [tid]),
        ]);
        return NextResponse.json({
          summary: summary.rows[0],
          dailySavings: dailySavings.rows,
          dailyLoans: dailyLoans.rows,
          overdueLoans: overdueLoans.rows,
          memberBalances: memberBalances.rows,
          vouchers: vouchers.rows,
          bankTxs: bankTxs.rows,
          journals: journals.rows,
          closings: closings.rows,
          staffPerf: staffPerf.rows,
        });
      }
      default:
        return NextResponse.json({ items: [] });
    }
  } catch (err) {
    console.error('ERP data GET error:', err);
    return NextResponse.json({ error: 'তথ্য লোড ব্যর্থ হয়েছে' }, { status: 500 });
  }
}
