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
    const { searchParams } = new URL(req.url);
    const entity = searchParams.get('entity') || 'members';

    switch (entity) {
      case 'branches': {
        const res = await query(`
          SELECT b.*,
                 (SELECT COUNT(*)::int FROM centers c WHERE c.branch_id = b.id) AS center_count,
                 (SELECT COUNT(*)::int FROM members m WHERE m.branch_id = b.id) AS member_count
          FROM branches b ORDER BY b.id ASC
        `);
        return NextResponse.json({ items: res.rows });
      }
      case 'centers': {
        const res = await query(`
          SELECT c.*, b.name_bn AS branch_name, u.full_name AS officer_name,
                 (SELECT COUNT(*)::int FROM members m WHERE m.center_id = c.id) AS member_count
          FROM centers c
          LEFT JOIN branches b ON b.id = c.branch_id
          LEFT JOIN users u ON u.id = c.officer_id
          ORDER BY c.id ASC
        `);
        return NextResponse.json({ items: res.rows });
      }
      case 'members': {
        const res = await query(`
          SELECT m.*, b.name_bn AS branch_name, c.name_bn AS center_name, u.full_name AS officer_name,
                 COALESCE((SELECT SUM(due_amount)::float FROM loans l WHERE l.member_id = m.id AND l.status IN ('active','overdue')), 0) AS loan_due,
                 COALESCE((SELECT SUM(total_deposited)::float FROM dps_accounts d WHERE d.member_id = m.id AND d.status = 'active'), 0) AS dps_balance,
                 COALESCE((SELECT SUM(principal_amount)::float FROM fdr_accounts f WHERE f.member_id = m.id AND f.status = 'active'), 0) AS fdr_balance
          FROM members m
          LEFT JOIN branches b ON b.id = m.branch_id
          LEFT JOIN centers c ON c.id = m.center_id
          LEFT JOIN users u ON u.id = m.officer_id
          ORDER BY m.id DESC
        `);
        return NextResponse.json({ items: res.rows });
      }
      case 'savings': {
        const [members, txs] = await Promise.all([
          query(`
            SELECT m.id, m.member_code, m.name_bn, m.mobile, m.savings_balance, m.status, c.name_bn AS center_name
            FROM members m LEFT JOIN centers c ON c.id = m.center_id
            ORDER BY m.id DESC
          `),
          query(`
            SELECT s.*, m.name_bn AS member_name, m.member_code, m.mobile, c.name_bn AS center_name
            FROM savings_transactions s
            JOIN members m ON m.id = s.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            ORDER BY s.tx_date DESC, s.id DESC LIMIT 200
          `),
        ]);
        return NextResponse.json({ members: members.rows, transactions: txs.rows });
      }
      case 'loans': {
        const [loans, repayments, types] = await Promise.all([
          query(`
            SELECT l.*, m.name_bn AS member_name, m.member_code, m.mobile, m.savings_balance, c.name_bn AS center_name
            FROM loans l
            JOIN members m ON m.id = l.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            ORDER BY l.id DESC
          `),
          query(`
            SELECT r.*, l.loan_no, m.name_bn AS member_name, m.member_code, c.name_bn AS center_name
            FROM loan_repayments r
            JOIN loans l ON l.id = r.loan_id
            JOIN members m ON m.id = r.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            ORDER BY r.paid_date DESC, r.id DESC LIMIT 200
          `),
          query('SELECT * FROM loan_types ORDER BY id ASC'),
        ]);
        return NextResponse.json({ loans: loans.rows, repayments: repayments.rows, types: types.rows });
      }
      case 'dps': {
        const [schemes, accounts, transactions] = await Promise.all([
          query('SELECT * FROM dps_schemes ORDER BY id ASC'),
          query(`
            SELECT d.*, m.name_bn AS member_name, m.member_code, m.mobile
            FROM dps_accounts d JOIN members m ON m.id = d.member_id
            ORDER BY d.id DESC
          `),
          query(`
            SELECT t.*, d.account_no, m.name_bn AS member_name, m.member_code
            FROM dps_transactions t
            JOIN dps_accounts d ON d.id = t.dps_account_id
            JOIN members m ON m.id = t.member_id
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `),
        ]);
        return NextResponse.json({ schemes: schemes.rows, accounts: accounts.rows, transactions: transactions.rows });
      }
      case 'fdr': {
        const [schemes, accounts, transactions] = await Promise.all([
          query('SELECT * FROM fdr_schemes ORDER BY id ASC'),
          query(`
            SELECT f.*, m.name_bn AS member_name, m.member_code, m.mobile
            FROM fdr_accounts f JOIN members m ON m.id = f.member_id
            ORDER BY f.id DESC
          `),
          query(`
            SELECT t.*, f.account_no, m.name_bn AS member_name, m.member_code
            FROM fdr_transactions t
            JOIN fdr_accounts f ON f.id = t.fdr_account_id
            JOIN members m ON m.id = t.member_id
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `),
        ]);
        return NextResponse.json({ schemes: schemes.rows, accounts: accounts.rows, transactions: transactions.rows });
      }
      case 'shares': {
        const [accounts, transactions] = await Promise.all([
          query(`
            SELECT s.*, m.name_bn AS member_name, m.member_code, m.mobile
            FROM share_accounts s JOIN members m ON m.id = s.member_id
            ORDER BY s.id DESC
          `),
          query(`
            SELECT t.*, s.account_no, m.name_bn AS member_name, m.member_code
            FROM share_transactions t
            JOIN share_accounts s ON s.id = t.share_account_id
            JOIN members m ON m.id = t.member_id
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `),
        ]);
        return NextResponse.json({ accounts: accounts.rows, transactions: transactions.rows });
      }
      case 'investments': {
        const [investments, transactions] = await Promise.all([
          query('SELECT * FROM investments ORDER BY id DESC'),
          query(`
            SELECT t.*, i.inv_no, i.project_name
            FROM investment_transactions t JOIN investments i ON i.id = t.investment_id
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `),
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
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `),
          query(`
            SELECT l.id, l.loan_no, l.due_amount, m.id AS member_id, m.name_bn AS member_name, m.member_code
            FROM loans l JOIN members m ON m.id = l.member_id
            WHERE l.status IN ('active','overdue')
          `),
        ]);
        return NextResponse.json({ transactions: transactions.rows, activeLoans: activeLoans.rows });
      }
      case 'expenses': {
        const [heads, vouchers] = await Promise.all([
          query(`
            SELECT h.*,
                   COALESCE((SELECT SUM(v.amount)::float FROM vouchers v WHERE v.head_id = h.id), 0) AS total_amount
            FROM expense_heads h ORDER BY h.id ASC
          `),
          query('SELECT * FROM vouchers ORDER BY tx_date DESC, id DESC LIMIT 200'),
        ]);
        return NextResponse.json({ heads: heads.rows, vouchers: vouchers.rows });
      }
      case 'bank': {
        const [accounts, transactions] = await Promise.all([
          query('SELECT * FROM bank_accounts ORDER BY id ASC'),
          query(`
            SELECT t.*, b.bank_name, b.account_name, b.account_no
            FROM bank_transactions t JOIN bank_accounts b ON b.id = t.bank_account_id
            ORDER BY t.tx_date DESC, t.id DESC LIMIT 150
          `),
        ]);
        return NextResponse.json({ accounts: accounts.rows, transactions: transactions.rows });
      }
      case 'external_loans': {
        const res = await query('SELECT * FROM external_loans ORDER BY id DESC');
        return NextResponse.json({ items: res.rows });
      }
      case 'staff': {
        const [users, designations, attendance] = await Promise.all([
          query(`
            SELECT u.id, u.username, u.full_name, u.role, u.designation, u.phone, u.email,
                   u.branch_id, b.name_bn AS branch_name, u.nid, u.salary, u.permissions,
                   u.edit_window_minutes, u.status, u.join_date
            FROM users u LEFT JOIN branches b ON b.id = u.branch_id
            ORDER BY u.id ASC
          `),
          query('SELECT * FROM designations ORDER BY id ASC'),
          query(`
            SELECT a.*, u.full_name, u.designation
            FROM staff_attendance a JOIN users u ON u.id = a.user_id
            ORDER BY a.attendance_date DESC, a.id DESC LIMIT 100
          `),
        ]);
        return NextResponse.json({ users: users.rows, designations: designations.rows, attendance: attendance.rows });
      }
      case 'sms': {
        const logs = await query('SELECT * FROM sms_email_logs ORDER BY id DESC LIMIT 150');
        return NextResponse.json({ logs: logs.rows });
      }
      case 'store': {
        const items = await query('SELECT * FROM store_items ORDER BY id ASC');
        return NextResponse.json({ items: items.rows });
      }
      case 'office': {
        const items = await query('SELECT * FROM notices_meetings ORDER BY created_at DESC LIMIT 100');
        return NextResponse.json({ items: items.rows });
      }
      case 'support': {
        const [tickets, audit] = await Promise.all([
          query('SELECT * FROM support_tickets ORDER BY id DESC LIMIT 100'),
          query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100'),
        ]);
        return NextResponse.json({ tickets: tickets.rows, audit: audit.rows });
      }
      case 'reports': {
        const [summary, dailySavings, dailyLoans, overdueLoans, memberBalances, vouchers, bankTotal, staffPerf] = await Promise.all([
          query(`
            SELECT
              (SELECT COUNT(*)::int FROM members) AS total_members,
              (SELECT COUNT(*)::int FROM members WHERE status='active') AS active_members,
              (SELECT COALESCE(SUM(savings_balance),0)::float FROM members) AS total_savings,
              (SELECT COALESCE(SUM(total_deposited),0)::float FROM dps_accounts WHERE status='active') AS total_dps,
              (SELECT COALESCE(SUM(principal_amount),0)::float FROM fdr_accounts WHERE status='active') AS total_fdr,
              (SELECT COALESCE(SUM(total_capital),0)::float FROM share_accounts WHERE status='active') AS total_shares,
              (SELECT COALESCE(SUM(principal_amount),0)::float FROM loans WHERE status IN ('active','overdue','closed')) AS total_loan_disbursed,
              (SELECT COALESCE(SUM(paid_amount),0)::float FROM loans) AS total_loan_recovered,
              (SELECT COALESCE(SUM(due_amount),0)::float FROM loans WHERE status IN ('active','overdue')) AS total_loan_due,
              (SELECT COALESCE(SUM(profit_amount),0)::float FROM loans WHERE status IN ('active','overdue','closed')) AS projected_loan_profit,
              (SELECT COALESCE(SUM(capital_amount),0)::float FROM investments WHERE status='active') AS total_investments,
              (SELECT COALESCE(SUM(total_collected),0)::float FROM investments) AS total_inv_collected,
              (SELECT COALESCE(SUM(CASE WHEN tx_type='deposit' THEN amount ELSE -amount END),0)::float FROM insurance_transactions) AS insurance_balance,
              (SELECT COALESCE(SUM(CASE WHEN voucher_type='income' THEN amount ELSE 0 END),0)::float FROM vouchers) AS other_income,
              (SELECT COALESCE(SUM(CASE WHEN voucher_type IN ('expense','salary') THEN amount ELSE 0 END),0)::float FROM vouchers) AS total_expenses,
              (SELECT COALESCE(SUM(CASE WHEN voucher_type='opening_cash' THEN amount ELSE 0 END),0)::float FROM vouchers) AS opening_cash,
              (SELECT COALESCE(SUM(current_balance),0)::float FROM bank_accounts WHERE status='active') AS bank_balance,
              (SELECT COALESCE(SUM(principal_amount - paid_amount),0)::float FROM external_loans WHERE category='borrow') AS ext_borrow_due,
              (SELECT COALESCE(SUM(principal_amount - paid_amount),0)::float FROM external_loans WHERE category='karj') AS karj_due
          `),
          query(`
            SELECT s.id, s.receipt_no, m.name_bn AS member_name, m.member_code, c.name_bn AS center_name,
                   s.tx_type, s.amount::float, s.payment_method, s.collected_by, s.tx_date
            FROM savings_transactions s
            JOIN members m ON m.id = s.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            ORDER BY s.tx_date DESC, s.id DESC LIMIT 100
          `),
          query(`
            SELECT r.id, r.receipt_no, l.loan_no, m.name_bn AS member_name, m.member_code, c.name_bn AS center_name,
                   r.amount::float, r.late_fee::float, r.payment_method, r.collector_name, r.paid_date
            FROM loan_repayments r
            JOIN loans l ON l.id = r.loan_id
            JOIN members m ON m.id = r.member_id
            LEFT JOIN centers c ON c.id = m.center_id
            ORDER BY r.paid_date DESC, r.id DESC LIMIT 100
          `),
          query(`
            SELECT l.*, m.name_bn AS member_name, m.member_code, m.mobile, c.name_bn AS center_name
            FROM loans l JOIN members m ON m.id = l.member_id LEFT JOIN centers c ON c.id = m.center_id
            WHERE l.status IN ('overdue','active') AND l.due_amount > 0
            ORDER BY l.overdue_days DESC, l.due_amount DESC
          `),
          query(`
            SELECT m.id, m.member_code, m.name_bn, m.mobile, c.name_bn AS center_name,
                   m.savings_balance::float, m.share_balance::float,
                   COALESCE((SELECT SUM(due_amount)::float FROM loans l WHERE l.member_id = m.id AND l.status IN ('active','overdue')),0) AS loan_due,
                   COALESCE((SELECT SUM(total_deposited)::float FROM dps_accounts d WHERE d.member_id = m.id),0) AS dps_total,
                   COALESCE((SELECT SUM(principal_amount)::float FROM fdr_accounts f WHERE f.member_id = m.id),0) AS fdr_total
            FROM members m LEFT JOIN centers c ON c.id = m.center_id
            ORDER BY m.member_code ASC
          `),
          query('SELECT * FROM vouchers ORDER BY tx_date DESC LIMIT 100'),
          query('SELECT COALESCE(SUM(current_balance),0)::float AS total FROM bank_accounts'),
          query(`
            SELECT u.id, u.full_name, u.designation, u.salary::float,
                   (SELECT COUNT(*)::int FROM members m WHERE m.officer_id = u.id) AS assigned_members,
                   COALESCE((SELECT SUM(s.amount)::float FROM savings_transactions s WHERE s.collected_by = u.full_name AND s.tx_type='deposit'),0) AS savings_collected,
                   COALESCE((SELECT SUM(r.amount)::float FROM loan_repayments r WHERE r.collector_name = u.full_name),0) AS loan_collected
            FROM users u ORDER BY u.id ASC
          `),
        ]);
        return NextResponse.json({
          summary: summary.rows[0],
          dailySavings: dailySavings.rows,
          dailyLoans: dailyLoans.rows,
          overdueLoans: overdueLoans.rows,
          memberBalances: memberBalances.rows,
          vouchers: vouchers.rows,
          bankTotal: bankTotal.rows[0]?.total || 0,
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
