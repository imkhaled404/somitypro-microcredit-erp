import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { getSessionUser, hasPermission } from '@/lib/auth';

function genReceipt(prefix: string): string {
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${Date.now().toString().slice(-4)}${rnd}`;
}

const ACTION_PERMISSION_MAP: Record<string, string> = {
  create_branch: 'centers', create_center: 'centers',
  create_member: 'members', update_member: 'members', delete_member: 'members',
  toggle_member_status: 'members', transfer_member: 'members', bulk_import_members: 'members',
  create_savings_scheme: 'savings', savings_transaction: 'savings', savings_transfer: 'savings',
  close_savings_account: 'savings', distribute_savings_profit: 'savings',
  create_loan_type: 'loans', create_loan: 'loans', update_loan_status: 'loans',
  collect_loan_repayment: 'loans', bulk_collection_save: 'loans', reschedule_loan: 'loans',
  create_dps_scheme: 'dps', open_dps_account: 'dps', dps_transaction: 'dps',
  create_fdr_scheme: 'fdr', open_fdr_account: 'fdr', fdr_transaction: 'fdr', renew_fdr_account: 'fdr',
  share_buy: 'shares', share_withdraw: 'shares', share_transfer: 'shares', share_distribute_dividend: 'shares',
  create_investment: 'investments', investment_transaction: 'investments',
  insurance_deposit: 'insurance', insurance_loan_waiver: 'insurance',
  create_expense_head: 'expenses', create_voucher: 'expenses', create_journal_entry: 'expenses', create_cash_closing: 'expenses',
  create_bank_account: 'bank', bank_transaction: 'bank', bank_transfer: 'bank', toggle_bank_reconcile: 'bank',
  create_external_loan: 'external_loans', repay_external_loan: 'external_loans',
  create_designation: 'staff', create_staff: 'staff', update_staff_permissions: 'staff', mark_attendance: 'staff',
  send_notification: 'sms', update_store_item: 'store', create_office_record: 'office',
  save_settings: 'settings', create_ticket: 'dashboard',
};

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'অনুমোদিত নয় — আগে লগইন করুন' }, { status: 401 });
    }
    await ensureDbInitialized();
    const tid = user.tenant_id || 1;
    const body = await req.json();
    const { action, payload = {} } = body;

    const reqPerm = ACTION_PERMISSION_MAP[action];
    if (reqPerm && !hasPermission(user, reqPerm)) {
      return NextResponse.json(
        { error: `আপনার রোলে (${user.designation}) "${reqPerm}" মডিউলে এই কাজটি করার অনুমতি নেই!` },
        { status: 403 }
      );
    }

    const logAudit = async (mod: string, act: string, detail: string) => {
      await query(
        'INSERT INTO audit_logs (tenant_id, username, action, module, detail) VALUES ($1,$2,$3,$4,$5)',
        [tid, user.username, act, mod, detail]
      );
    };

    switch (action) {
      // ===== BRANCHES & CENTERS =====
      case 'create_branch': {
        const code = payload.code || `BR-${Math.floor(10 + Math.random() * 89)}`;
        const r = await query(
          `INSERT INTO branches (tenant_id, code, name_bn, name_en, address, phone, manager_name)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [tid, code, payload.name_bn, payload.name_en || '', payload.address || '', payload.phone || '', payload.manager_name || '']
        );
        await logAudit('branches', 'নতুন শাখা তৈরি', `${payload.name_bn} (${code})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_center': {
        const code = payload.code || `CEN-${Math.floor(10 + Math.random() * 89)}`;
        const r = await query(
          `INSERT INTO centers (tenant_id, branch_id, code, name_bn, area, collection_day, officer_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [tid, Number(payload.branch_id || 1), code, payload.name_bn, payload.area || '', payload.collection_day || 'রবিবার', payload.officer_id ? Number(payload.officer_id) : null]
        );
        await logAudit('centers', 'নতুন কেন্দ্র তৈরি', `${payload.name_bn} (${code})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }

      // ===== MEMBERS (CREATE, EDIT, DELETE, STATUS, TRANSFER, IMPORT) =====
      case 'create_member': {
        // Enforce tenant package member limit!
        const limRes = await query(
          `SELECT t.max_members, (SELECT COUNT(*)::int FROM members m WHERE m.tenant_id = $1) AS cur_count
           FROM tenants t WHERE t.id = $1`,
          [tid]
        );
        const lim = limRes.rows[0];
        if (lim && lim.cur_count >= lim.max_members) {
          return NextResponse.json({ error: `আপনার প্যাকেজের সদস্য সীমা (${lim.max_members}) পূর্ণ হয়েছে! প্যাকেজ আপগ্রেড করুন।` }, { status: 403 });
        }

        const memberCode = payload.member_code || `M-${Math.floor(1100 + Math.random() * 8800)}`;
        const passbookNo = payload.passbook_no || `PB-${Math.floor(200 + Math.random() * 799)}`;
        const admissionFee = Number(payload.admission_fee || 200);
        const initialSavings = Number(payload.initial_savings || 0);
        const r = await query(
          `INSERT INTO members (
            tenant_id, member_code, passbook_no, branch_id, center_id, officer_id, name_bn, name_en,
            category, mobile, father_or_husband, mother_name, nid, dob, occupation,
            present_address, permanent_address, photo_url, nominee_name, nominee_relation,
            nominee_mobile, nominee_nid, admission_fee, savings_balance, admission_date
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)
          RETURNING *`,
          [
            tid, memberCode, passbookNo, Number(payload.branch_id || 1),
            payload.center_id ? Number(payload.center_id) : null,
            payload.officer_id ? Number(payload.officer_id) : user.id,
            payload.name_bn, payload.name_en || '', payload.category || 'সাধারণ সদস্য',
            payload.mobile || '', payload.father_or_husband || '', payload.mother_name || '',
            payload.nid || '', payload.dob || '', payload.occupation || '',
            payload.present_address || '', payload.permanent_address || '', payload.photo_url || '',
            payload.nominee_name || '', payload.nominee_relation || '', payload.nominee_mobile || '',
            payload.nominee_nid || '', admissionFee, initialSavings,
            payload.admission_date || new Date().toISOString().slice(0, 10),
          ]
        );
        const member = r.rows[0];
        if (admissionFee > 0) {
          await query(
            `INSERT INTO savings_transactions (tenant_id, member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by)
             VALUES ($1,$2,'fee',$3,$4,'Cash',$5,'নতুন সদস্য ভর্তি ফি',$6)`,
            [tid, member.id, admissionFee, initialSavings, genReceipt('ADM'), user.full_name]
          );
        }
        if (initialSavings > 0) {
          await query(
            `INSERT INTO savings_transactions (tenant_id, member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by)
             VALUES ($1,$2,'deposit',$3,$4,'Cash',$5,'প্রারম্ভিক সঞ্চয় জমা',$6)`,
            [tid, member.id, initialSavings, initialSavings, genReceipt('SAV'), user.full_name]
          );
        }
        await logAudit('members', 'নতুন সদস্য ভর্তি', `${member.name_bn} (${member.member_code})`);
        return NextResponse.json({ ok: true, item: member });
      }
      case 'update_member': {
        const id = Number(payload.id);
        await query(
          `UPDATE members SET
            name_bn = $1, mobile = $2, father_or_husband = $3, nid = $4,
            category = $5, occupation = $6, present_address = $7,
            nominee_name = $8, nominee_relation = $9, center_id = COALESCE($10, center_id)
           WHERE id = $11 AND tenant_id = $12`,
          [
            payload.name_bn, payload.mobile || '', payload.father_or_husband || '', payload.nid || '',
            payload.category || 'সাধারণ সদস্য', payload.occupation || '', payload.present_address || '',
            payload.nominee_name || '', payload.nominee_relation || '',
            payload.center_id ? Number(payload.center_id) : null, id, tid,
          ]
        );
        await logAudit('members', 'সদস্য তথ্য সম্পাদনা', `Member #${id} (${payload.name_bn}) আপডেট`);
        return NextResponse.json({ ok: true });
      }
      case 'delete_member': {
        const id = Number(payload.id);
        const loanCheck = await query(
          "SELECT COUNT(*)::int AS cnt FROM loans WHERE member_id = $1 AND tenant_id = $2 AND status IN ('active','overdue')",
          [id, tid]
        );
        if ((loanCheck.rows[0]?.cnt || 0) > 0) {
          return NextResponse.json({ error: 'এই সদস্যের চলমান ঋণ থাকায় ডিলিট করা যাবে না!' }, { status: 400 });
        }
        await query('DELETE FROM members WHERE id = $1 AND tenant_id = $2', [id, tid]);
        await logAudit('members', 'সদস্য ডিলিট', `Member #${id} মুছে ফেলা হয়েছে`);
        return NextResponse.json({ ok: true });
      }
      case 'toggle_member_status': {
        const nextStatus = payload.status === 'active' ? 'inactive' : 'active';
        await query('UPDATE members SET status = $1 WHERE id = $2 AND tenant_id = $3', [nextStatus, Number(payload.id), tid]);
        await logAudit('members', 'সদস্য অবস্থা পরিবর্তন', `ID #${payload.id} → ${nextStatus}`);
        return NextResponse.json({ ok: true, status: nextStatus });
      }
      case 'transfer_member': {
        await query('UPDATE members SET center_id = $1 WHERE id = $2 AND tenant_id = $3', [Number(payload.center_id), Number(payload.id), tid]);
        await logAudit('members', 'সদস্য কেন্দ্র স্থানান্তর', `Member #${payload.id} → Center #${payload.center_id}`);
        return NextResponse.json({ ok: true });
      }
      case 'bulk_import_members': {
        const rows = Array.isArray(payload.rows) ? payload.rows : [];
        let imported = 0;
        for (const row of rows) {
          if (!row.name_bn) continue;
          const code = row.member_code || `M-${Math.floor(2000 + Math.random() * 7999)}`;
          await query(
            `INSERT INTO members (tenant_id, member_code, name_bn, mobile, father_or_husband, category, present_address, center_id, savings_balance)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [tid, code, row.name_bn, row.mobile || '', row.father_or_husband || '', row.category || 'সাধারণ সদস্য', row.present_address || '', payload.center_id ? Number(payload.center_id) : null, Number(row.savings_balance || 0)]
          );
          imported++;
        }
        await logAudit('members', 'এক্সেল/CSV ইমপোর্ট', `${imported} জন সদস্য ইমপোর্ট করা হয়েছে`);
        return NextResponse.json({ ok: true, imported });
      }

      // ===== SAVINGS SCHEMES, DEPOSIT/WITHDRAW, TRANSFER, CLOSE, PROFIT =====
      case 'create_savings_scheme': {
        const r = await query(
          `INSERT INTO savings_schemes (tenant_id, name_bn, frequency, min_deposit, profit_rate)
           VALUES ($1,$2,$3,$4,$5) RETURNING *`,
          [tid, payload.name_bn, payload.frequency || 'monthly', Number(payload.min_deposit || 200), Number(payload.profit_rate || 6)]
        );
        await logAudit('savings', 'সঞ্চয় স্কিম তৈরি', payload.name_bn);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'savings_transaction': {
        const memberId = Number(payload.member_id);
        const amount = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'deposit');
        if (!memberId || amount <= 0) {
          return NextResponse.json({ error: 'সঠিক সদস্য এবং টাকার পরিমাণ দিন' }, { status: 400 });
        }
        const mRes = await query('SELECT id, name_bn, mobile, savings_balance, center_id FROM members WHERE id = $1 AND tenant_id = $2', [memberId, tid]);
        const mem = mRes.rows[0];
        if (!mem) return NextResponse.json({ error: 'সদস্য পাওয়া যায়নি' }, { status: 404 });

        let newBal = Number(mem.savings_balance || 0);
        if (['deposit', 'profit', 'transfer_in'].includes(txType)) newBal += amount;
        else if (['withdraw', 'transfer_out'].includes(txType)) {
          if (amount > newBal) return NextResponse.json({ error: `অপর্যাপ্ত সঞ্চয় ব্যালেন্স! বর্তমান ব্যালেন্স: ৳${newBal}` }, { status: 400 });
          newBal -= amount;
        }
        if (['deposit', 'withdraw', 'profit', 'transfer_in', 'transfer_out'].includes(txType)) {
          await query('UPDATE members SET savings_balance = $1 WHERE id = $2 AND tenant_id = $3', [newBal, memberId, tid]);
        }
        const receiptNo = genReceipt(txType === 'fee' ? 'FEE' : txType === 'late_fee' ? 'LTF' : txType === 'service_charge' ? 'SVC' : 'SAV');
        const ins = await query(
          `INSERT INTO savings_transactions (tenant_id, member_id, center_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by, tx_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
          [tid, memberId, mem.center_id, txType, amount, newBal, payload.payment_method || 'Cash', receiptNo, payload.note || '', user.full_name, payload.tx_date || new Date().toISOString().slice(0, 10)]
        );
        if (payload.send_sms && mem.mobile) {
          await query(
            `INSERT INTO sms_email_logs (tenant_id, channel, recipient, message, status) VALUES ($1,'sms',$2,$3,'sent')`,
            [tid, mem.mobile, `সম্মানিত ${mem.name_bn}, আপনার ৳${amount} (${txType}) লেনদেন সফল। রসিদ: ${receiptNo}, স্থিতি: ৳${newBal}।`]
          );
        }
        await logAudit('savings', `সঞ্চয়/ফি (${txType})`, `${mem.name_bn} — ৳${amount} (${receiptNo})`);
        return NextResponse.json({ ok: true, transaction: ins.rows[0], receiptNo, balanceAfter: newBal, memberName: mem.name_bn });
      }
      case 'savings_transfer': {
        const fromId = Number(payload.from_member_id);
        const toId = Number(payload.to_member_id);
        const amount = Number(payload.amount || 0);
        if (!fromId || !toId || fromId === toId || amount <= 0) {
          return NextResponse.json({ error: 'সঠিক প্রেরক, প্রাপক এবং টাকার পরিমাণ দিন' }, { status: 400 });
        }
        const fRes = await query('SELECT id, name_bn, savings_balance FROM members WHERE id = $1 AND tenant_id = $2', [fromId, tid]);
        const tRes = await query('SELECT id, name_bn, savings_balance FROM members WHERE id = $1 AND tenant_id = $2', [toId, tid]);
        const fromMem = fRes.rows[0];
        const toMem = tRes.rows[0];
        if (!fromMem || !toMem) return NextResponse.json({ error: 'সদস্য পাওয়া যায়নি' }, { status: 404 });
        if (Number(fromMem.savings_balance) < amount) {
          return NextResponse.json({ error: 'প্রেরক সদস্যের পর্যাপ্ত সঞ্চয় ব্যালেন্স নেই' }, { status: 400 });
        }
        const newFrom = Number(fromMem.savings_balance) - amount;
        const newTo = Number(toMem.savings_balance) + amount;
        const rcp = genReceipt('TRF');
        await query('UPDATE members SET savings_balance = $1 WHERE id = $2', [newFrom, fromId]);
        await query('UPDATE members SET savings_balance = $1 WHERE id = $2', [newTo, toId]);
        await query(
          `INSERT INTO savings_transactions (tenant_id, member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by)
           VALUES ($1,$2,'transfer_out',$3,$4,'Transfer',$5,$6,$7), ($1,$8,'transfer_in',$3,$9,'Transfer',$5,$10,$7)`,
          [tid, fromId, amount, newFrom, rcp, `${toMem.name_bn}-এর হিসাবে ট্রান্সফার`, user.full_name, toId, newTo, `${fromMem.name_bn} হতে ট্রান্সফার প্রাপ্তি`]
        );
        await logAudit('savings', 'সঞ্চয় ট্রান্সফার', `${fromMem.name_bn} → ${toMem.name_bn} (৳${amount})`);
        return NextResponse.json({ ok: true, receiptNo: rcp });
      }
      case 'close_savings_account': {
        const memberId = Number(payload.member_id);
        const mRes = await query('SELECT id, name_bn, savings_balance FROM members WHERE id = $1 AND tenant_id = $2', [memberId, tid]);
        const mem = mRes.rows[0];
        if (!mem) return NextResponse.json({ error: 'সদস্য পাওয়া যায়নি' }, { status: 404 });
        const bal = Number(mem.savings_balance || 0);
        const rcp = genReceipt('CLS');
        if (bal > 0) {
          await query(
            `INSERT INTO savings_transactions (tenant_id, member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by)
             VALUES ($1,$2,'withdraw',$3,0,'Cash',$4,'সঞ্চয় হিসাব চূড়ান্ত বন্ধ (Closing)',$5)`,
            [tid, memberId, bal, rcp, user.full_name]
          );
        }
        await query("UPDATE members SET savings_balance = 0, savings_status = 'closed' WHERE id = $1 AND tenant_id = $2", [memberId, tid]);
        await logAudit('savings', 'সঞ্চয় হিসাব বন্ধ', `${mem.name_bn} — চূড়ান্ত পরিশোধ ৳${bal}`);
        return NextResponse.json({ ok: true, paidAmount: bal, receiptNo: rcp, memberName: mem.name_bn });
      }
      case 'distribute_savings_profit': {
        const rate = Number(payload.rate || 0);
        if (rate <= 0) return NextResponse.json({ error: 'সঠিক লভ্যাংশের হার (%) দিন' }, { status: 400 });
        const members = await query("SELECT id, name_bn, savings_balance FROM members WHERE tenant_id = $1 AND status = 'active' AND savings_balance > 0", [tid]);
        let totalDistributed = 0;
        for (const m of members.rows) {
          const profit = Math.round(Number(m.savings_balance) * (rate / 100) * 100) / 100;
          if (profit <= 0) continue;
          const nextBal = Number(m.savings_balance) + profit;
          await query('UPDATE members SET savings_balance = $1 WHERE id = $2', [nextBal, m.id]);
          await query(
            `INSERT INTO savings_transactions (tenant_id, member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by)
             VALUES ($1,$2,'profit',$3,$4,'System',$5,$6,$7)`,
            [tid, m.id, profit, nextBal, genReceipt('PRF'), `বার্ষিক/মাসিক সঞ্চয় লভ্যাংশ (${rate}%)`, user.full_name]
          );
          totalDistributed += profit;
        }
        await logAudit('savings', 'সঞ্চয় লভ্যাংশ বণ্টন', `${rate}% হারে মোট ৳${totalDistributed.toFixed(2)} বণ্টন`);
        return NextResponse.json({ ok: true, count: members.rows.length, totalDistributed });
      }

      // ===== LOANS =====
      case 'create_loan_type': {
        const r = await query(
          `INSERT INTO loan_types (tenant_id, name_bn, interest_rate, interest_type, default_installments, frequency, late_fee_rate, max_amount)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
          [tid, payload.name_bn, Number(payload.interest_rate || 12), payload.interest_type || 'flat', Number(payload.default_installments || 12), payload.frequency || 'monthly', Number(payload.late_fee_rate || 2), Number(payload.max_amount || 200000)]
        );
        await logAudit('loans', 'নতুন লোনের ধরন', payload.name_bn);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_loan': {
        const memberId = Number(payload.member_id);
        const principal = Number(payload.principal_amount || 0);
        const profitRate = Number(payload.profit_rate || 12);
        const profitType = payload.profit_type || 'percent';
        const totalInstallments = Math.max(1, Number(payload.total_installments || 12));
        if (!memberId || principal <= 0) return NextResponse.json({ error: 'সদস্য ও ঋণের পরিমাণ দিন' }, { status: 400 });
        const profitAmount = profitType === 'fixed' ? profitRate : Math.round((principal * profitRate) / 100);
        const totalPayable = principal + profitAmount;
        const installmentAmount = Math.round((totalPayable / totalInstallments) * 100) / 100;
        const loanNo = `LN-${Math.floor(2700 + Math.random() * 7200)}`;
        const status = payload.direct_disburse ? 'active' : 'pending';

        const r = await query(
          `INSERT INTO loans (
            tenant_id, loan_no, member_id, loan_type_id, loan_type_name, principal_amount, profit_rate, profit_type,
            profit_amount, total_payable, paid_amount, due_amount, frequency, total_installments,
            paid_installments, installment_amount, status, guarantor_name, guarantor_mobile,
            guarantor_father, guarantor_nid, guarantor_photo_url, guarantor_nid_photo_url,
            stamp_100, stamp_50, stamp_20, note, disburse_date, next_due_date, officer_name
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,0,$10,$11,$12,0,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25, CURRENT_DATE + INTERVAL '30 days', $26)
          RETURNING *`,
          [
            tid, loanNo, memberId, payload.loan_type_id ? Number(payload.loan_type_id) : null,
            payload.loan_type_name || 'ক্ষুদ্র ব্যবসা লোন', principal, profitRate, profitType,
            profitAmount, totalPayable, payload.frequency || 'monthly', totalInstallments,
            installmentAmount, status, payload.guarantor_name || '', payload.guarantor_mobile || '',
            payload.guarantor_father || '', payload.guarantor_nid || '',
            payload.guarantor_photo_url || '', payload.guarantor_nid_photo_url || '',
            Number(payload.stamp_100 || 0), Number(payload.stamp_50 || 0), Number(payload.stamp_20 || 0),
            payload.note || '', payload.disburse_date || new Date().toISOString().slice(0, 10), user.full_name,
          ]
        );
        for (const [stype, qty] of [['stamp_100', Number(payload.stamp_100 || 0)], ['stamp_50', Number(payload.stamp_50 || 0)], ['stamp_20', Number(payload.stamp_20 || 0)]] as const) {
          if (qty > 0) {
            await query('UPDATE store_items SET stock_qty = GREATEST(0, stock_qty - $1), sold_qty = sold_qty + $1 WHERE tenant_id = $2 AND item_type = $3', [qty, tid, stype]);
          }
        }
        await logAudit('loans', status === 'active' ? 'লোন বিতরণ' : 'লোন আবেদন', `${loanNo} — মূলধন ৳${principal}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'update_loan_status': {
        await query('UPDATE loans SET status = $1 WHERE id = $2 AND tenant_id = $3', [String(payload.status), Number(payload.id), tid]);
        await logAudit('loans', 'লোন স্ট্যাটাস পরিবর্তন', `Loan #${payload.id} → ${payload.status}`);
        return NextResponse.json({ ok: true });
      }
      case 'collect_loan_repayment': {
        const loanId = Number(payload.loan_id);
        const amount = Number(payload.amount || 0);
        const lateFee = Number(payload.late_fee || 0);
        if (!loanId || amount <= 0) return NextResponse.json({ error: 'সঠিক লোন ও আদায়ের পরিমাণ দিন' }, { status: 400 });
        const lRes = await query(
          'SELECT l.*, m.name_bn AS member_name, m.mobile FROM loans l JOIN members m ON m.id = l.member_id WHERE l.id = $1 AND l.tenant_id = $2',
          [loanId, tid]
        );
        const loan = lRes.rows[0];
        if (!loan) return NextResponse.json({ error: 'লোন পাওয়া যায়নি' }, { status: 404 });

        const nextPaid = Number(loan.paid_amount) + amount;
        const nextDue = Math.max(0, Number(loan.total_payable) - nextPaid);
        const nextInst = Number(loan.paid_installments) + 1;
        const nextStatus = nextDue <= 1 ? 'closed' : 'active';
        const receiptNo = genReceipt('RCP');

        await query(
          `UPDATE loans SET paid_amount = $1, due_amount = $2, paid_installments = $3,
           late_fee_due = GREATEST(0, late_fee_due - $4), overdue_days = 0, status = $5,
           next_due_date = CURRENT_DATE + INTERVAL '30 days' WHERE id = $6 AND tenant_id = $7`,
          [nextPaid, nextDue, nextInst, lateFee, nextStatus, loanId, tid]
        );
        const rep = await query(
          `INSERT INTO loan_repayments (tenant_id, loan_id, member_id, installment_no, amount, late_fee, payment_method, receipt_no, collector_name, note, paid_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
          [tid, loanId, loan.member_id, nextInst, amount, lateFee, payload.payment_method || 'Cash', receiptNo, payload.collector_name || user.full_name, payload.note || '', payload.paid_date || new Date().toISOString().slice(0, 10)]
        );
        if (payload.savings_amount && Number(payload.savings_amount) > 0) {
          const savAmt = Number(payload.savings_amount);
          await query('UPDATE members SET savings_balance = savings_balance + $1 WHERE id = $2', [savAmt, loan.member_id]);
          await query(
            `INSERT INTO savings_transactions (tenant_id, member_id, tx_type, amount, payment_method, receipt_no, note, collected_by)
             VALUES ($1,$2,'deposit',$3,$4,$5,'লোন ও সঞ্চয় একসাথে কালেকশন',$6)`,
            [tid, loan.member_id, savAmt, payload.payment_method || 'Cash', genReceipt('SAV'), user.full_name]
          );
        }
        await logAudit('loans', 'কিস্তি আদায়', `${loan.loan_no} (${loan.member_name}) — ৳${amount} (${receiptNo})`);
        return NextResponse.json({ ok: true, repayment: rep.rows[0], receiptNo, nextDue, memberName: loan.member_name, loanNo: loan.loan_no });
      }
      case 'bulk_collection_save': {
        const entries = Array.isArray(payload.entries) ? payload.entries : [];
        let saved = 0;
        for (const e of entries) {
          const mid = Number(e.member_id);
          const savAmt = Number(e.savings_amount || 0);
          const loanAmt = Number(e.loan_amount || 0);
          if (savAmt > 0 && mid) {
            await query('UPDATE members SET savings_balance = savings_balance + $1 WHERE id = $2 AND tenant_id = $3', [savAmt, mid, tid]);
            await query(
              `INSERT INTO savings_transactions (tenant_id, member_id, tx_type, amount, payment_method, receipt_no, note, collected_by)
               VALUES ($1,$2,'deposit',$3,'Cash',$4,'বাল্ক কালেকশন শীট এন্ট্রি',$5)`,
              [tid, mid, savAmt, genReceipt('BLK'), user.full_name]
            );
            saved++;
          }
          if (loanAmt > 0 && e.loan_id) {
            const lid = Number(e.loan_id);
            const lr = await query('SELECT * FROM loans WHERE id = $1 AND tenant_id = $2', [lid, tid]);
            const ln = lr.rows[0];
            if (ln) {
              const np = Number(ln.paid_amount) + loanAmt;
              const nd = Math.max(0, Number(ln.total_payable) - np);
              await query('UPDATE loans SET paid_amount=$1, due_amount=$2, paid_installments=paid_installments+1, status=$3 WHERE id=$4', [np, nd, nd <= 1 ? 'closed' : 'active', lid]);
              await query(
                `INSERT INTO loan_repayments (tenant_id, loan_id, member_id, installment_no, amount, payment_method, receipt_no, collector_name, note)
                 VALUES ($1,$2,$3,$4,$5,'Cash',$6,$7,'বাল্ক কালেকশন শীট')`,
                [tid, lid, mid, Number(ln.paid_installments) + 1, loanAmt, genReceipt('BLKL'), user.full_name]
              );
              saved++;
            }
          }
        }
        await logAudit('loans', 'বাল্ক কালেকশন সেভ', `মোট ${saved} টি লেনদেন এন্ট্রি হয়েছে`);
        return NextResponse.json({ ok: true, saved });
      }
      case 'reschedule_loan': {
        const loanId = Number(payload.loan_id);
        const extraInstallments = Math.max(1, Number(payload.extra_installments || 3));
        const lr = await query('SELECT * FROM loans WHERE id = $1 AND tenant_id = $2', [loanId, tid]);
        const ln = lr.rows[0];
        if (!ln) return NextResponse.json({ error: 'লোন পাওয়া যায়নি' }, { status: 404 });
        const newTotalInst = Number(ln.total_installments) + extraInstallments;
        const remainingInst = Math.max(1, newTotalInst - Number(ln.paid_installments));
        const newInstAmt = Math.round((Number(ln.due_amount) / remainingInst) * 100) / 100;
        await query(
          `UPDATE loans SET total_installments = $1, installment_amount = $2, overdue_days = 0, status = 'active',
           note = COALESCE(note, '') || ' | রিশিডিউল: +' || $3 || ' কিস্তি' WHERE id = $4`,
          [newTotalInst, newInstAmt, String(extraInstallments), loanId]
        );
        await logAudit('loans', 'লোন রিশিডিউল', `${ln.loan_no} — +${extraInstallments} কিস্তি বাড়ানো হয়েছে`);
        return NextResponse.json({ ok: true });
      }

      // ===== DPS =====
      case 'create_dps_scheme': {
        const years = Number(payload.duration_years || 5);
        const monthly = Number(payload.monthly_installment || 500);
        const rate = Number(payload.profit_rate || 10);
        const totalDep = years * 12 * monthly;
        const profit = payload.dps_type === 'লাভবিহীন' ? 0 : Math.round((totalDep * rate) / 100);
        const maturity = totalDep + profit;
        const r = await query(
          `INSERT INTO dps_schemes (tenant_id, name_bn, duration_years, monthly_installment, dps_type, profit_rate, total_deposit, profit_amount, maturity_amount)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
          [tid, payload.name_bn, years, monthly, payload.dps_type || 'ফিক্সড লাভ', rate, totalDep, profit, maturity]
        );
        await logAudit('dps', 'DPS স্কিম তৈরি', payload.name_bn);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'open_dps_account': {
        const sRes = await query('SELECT * FROM dps_schemes WHERE id = $1 AND tenant_id = $2', [Number(payload.scheme_id), tid]);
        const sc = sRes.rows[0];
        const accNo = `DPS-${Math.floor(600 + Math.random() * 9300)}`;
        const monthly = Number(payload.monthly_amount || sc?.monthly_installment || 500);
        const firstDeposit = Number(payload.initial_deposit || monthly);
        const r = await query(
          `INSERT INTO dps_accounts (tenant_id, account_no, member_id, scheme_id, scheme_name, monthly_amount, duration_years, profit_rate, total_deposited)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
          [tid, accNo, Number(payload.member_id), sc?.id || null, sc?.name_bn || 'সাধারণ DPS', monthly, sc?.duration_years || 5, sc?.profit_rate || 10, firstDeposit]
        );
        if (firstDeposit > 0) {
          await query(
            `INSERT INTO dps_transactions (tenant_id, dps_account_id, member_id, tx_type, amount, receipt_no, note)
             VALUES ($1,$2,$3,'installment',$4,$5,'নতুন DPS হিসাব ও প্রথম কিস্তি')`,
            [tid, r.rows[0].id, Number(payload.member_id), firstDeposit, genReceipt('DPS')]
          );
        }
        await logAudit('dps', 'নতুন DPS হিসাব', `${accNo} — মাসিক ৳${monthly}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'dps_transaction': {
        const accId = Number(payload.dps_account_id);
        const amount = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'installment');
        const aRes = await query('SELECT * FROM dps_accounts WHERE id = $1 AND tenant_id = $2', [accId, tid]);
        const acc = aRes.rows[0];
        if (!acc || amount <= 0) return NextResponse.json({ error: 'সঠিক DPS হিসাব ও টাকা দিন' }, { status: 400 });
        if (txType === 'installment') await query("UPDATE dps_accounts SET total_deposited = total_deposited + $1, next_due_date = CURRENT_DATE + INTERVAL '30 days' WHERE id = $2", [amount, accId]);
        else if (txType === 'profit') await query('UPDATE dps_accounts SET profit_earned = profit_earned + $1 WHERE id = $2', [amount, accId]);
        else if (txType === 'withdraw') await query('UPDATE dps_accounts SET withdrawn_amount = withdrawn_amount + $1, status = $2 WHERE id = $3', [amount, payload.close_account ? 'closed' : 'active', accId]);
        const rcp = genReceipt('DPS');
        await query(
          `INSERT INTO dps_transactions (tenant_id, dps_account_id, member_id, tx_type, amount, payment_method, receipt_no, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [tid, accId, acc.member_id, txType, amount, payload.payment_method || 'Cash', rcp, payload.note || '']
        );
        await logAudit('dps', `DPS (${txType})`, `${acc.account_no} — ৳${amount}`);
        return NextResponse.json({ ok: true, receiptNo: rcp });
      }

      // ===== FDR (CREATE, PROFIT, WITHDRAW, RENEW) =====
      case 'create_fdr_scheme': {
        const r = await query(
          `INSERT INTO fdr_schemes (tenant_id, name_bn, duration_months, profit_rate, payout_frequency, min_amount)
           VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
          [tid, payload.name_bn, Number(payload.duration_months || 12), Number(payload.profit_rate || 10), payload.payout_frequency || 'monthly', Number(payload.min_amount || 10000)]
        );
        await logAudit('fdr', 'FDR স্কিম তৈরি', payload.name_bn);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'open_fdr_account': {
        const sRes = await query('SELECT * FROM fdr_schemes WHERE id = $1 AND tenant_id = $2', [Number(payload.scheme_id), tid]);
        const sc = sRes.rows[0];
        const principal = Number(payload.principal_amount || 0);
        if (principal <= 0) return NextResponse.json({ error: 'সঠিক FDR জমার পরিমাণ দিন' }, { status: 400 });
        const accNo = `FDR-${Math.floor(800 + Math.random() * 9100)}`;
        const months = Number(payload.duration_months || sc?.duration_months || 12);
        const rate = Number(payload.profit_rate || sc?.profit_rate || 10);
        const r = await query(
          `INSERT INTO fdr_accounts (tenant_id, account_no, member_id, scheme_id, scheme_name, principal_amount, duration_months, profit_rate, maturity_date, officer_name, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8, CURRENT_DATE + ($7 || ' months')::interval, $9, $10) RETURNING *`,
          [tid, accNo, Number(payload.member_id), sc?.id || null, sc?.name_bn || 'সাধারণ FDR', principal, months, rate, user.full_name, payload.note || '']
        );
        await query(
          `INSERT INTO fdr_transactions (tenant_id, fdr_account_id, member_id, tx_type, amount, receipt_no, note)
           VALUES ($1,$2,$3,'deposit',$4,$5,'নতুন FDR জমা')`,
          [tid, r.rows[0].id, Number(payload.member_id), principal, genReceipt('FDR')]
        );
        await logAudit('fdr', 'নতুন FDR হিসাব', `${accNo} — ৳${principal}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'fdr_transaction': {
        const accId = Number(payload.fdr_account_id);
        const amount = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'profit_payout');
        const aRes = await query('SELECT * FROM fdr_accounts WHERE id = $1 AND tenant_id = $2', [accId, tid]);
        const acc = aRes.rows[0];
        if (!acc || amount <= 0) return NextResponse.json({ error: 'সঠিক FDR হিসাব ও টাকা দিন' }, { status: 400 });
        if (txType === 'profit_payout') await query('UPDATE fdr_accounts SET total_profit_paid = total_profit_paid + $1 WHERE id = $2', [amount, accId]);
        else if (txType === 'withdraw') await query("UPDATE fdr_accounts SET status = 'closed' WHERE id = $1", [accId]);
        const rcp = genReceipt('FDR');
        await query(
          `INSERT INTO fdr_transactions (tenant_id, fdr_account_id, member_id, tx_type, amount, payment_method, receipt_no, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [tid, accId, acc.member_id, txType, amount, payload.payment_method || 'Cash', rcp, payload.note || '']
        );
        await logAudit('fdr', `FDR (${txType})`, `${acc.account_no} — ৳${amount}`);
        return NextResponse.json({ ok: true, receiptNo: rcp });
      }
      case 'renew_fdr_account': {
        const accId = Number(payload.fdr_account_id);
        const addMonths = Number(payload.duration_months || 12);
        const aRes = await query('SELECT * FROM fdr_accounts WHERE id = $1 AND tenant_id = $2', [accId, tid]);
        const acc = aRes.rows[0];
        if (!acc) return NextResponse.json({ error: 'FDR হিসাব পাওয়া যায়নি' }, { status: 404 });
        await query(
          `UPDATE fdr_accounts SET status = 'active', duration_months = duration_months + $1,
           maturity_date = GREATEST(CURRENT_DATE, maturity_date) + ($1 || ' months')::interval,
           note = COALESCE(note,'') || ' | নবায়ন (+' || $1 || ' মাস)' WHERE id = $2`,
          [addMonths, accId]
        );
        await logAudit('fdr', 'FDR নবায়ন (Renewal)', `${acc.account_no} — +${addMonths} মাস নবায়ন`);
        return NextResponse.json({ ok: true });
      }

      // ===== SHARES (BUY, WITHDRAW, TRANSFER, DIVIDEND) =====
      case 'share_buy': {
        const memberId = Number(payload.member_id);
        const count = Number(payload.share_count || 0);
        const unitPrice = Number(payload.unit_price || 500);
        const capital = count * unitPrice;
        if (!memberId || count <= 0) return NextResponse.json({ error: 'সদস্য ও শেয়ার সংখ্যা দিন' }, { status: 400 });
        const existing = await query('SELECT * FROM share_accounts WHERE member_id = $1 AND tenant_id = $2 LIMIT 1', [memberId, tid]);
        let shareAccId: number;
        if (existing.rows[0]) {
          shareAccId = existing.rows[0].id;
          await query("UPDATE share_accounts SET share_count = share_count + $1, total_capital = total_capital + $2, status = 'active' WHERE id = $3", [count, capital, shareAccId]);
        } else {
          const ins = await query(
            `INSERT INTO share_accounts (tenant_id, account_no, member_id, share_count, unit_price, total_capital)
             VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
            [tid, `SH-${Math.floor(200 + Math.random() * 8900)}`, memberId, count, unitPrice, capital]
          );
          shareAccId = ins.rows[0].id;
        }
        await query('UPDATE members SET share_balance = share_balance + $1 WHERE id = $2', [capital, memberId]);
        const rcp = genReceipt('SHR');
        await query(
          `INSERT INTO share_transactions (tenant_id, share_account_id, member_id, tx_type, share_count, amount, payment_method, receipt_no, note)
           VALUES ($1,$2,$3,'buy',$4,$5,$6,$7,$8)`,
          [tid, shareAccId, memberId, count, capital, payload.payment_method || 'Cash', rcp, payload.note || 'শেয়ার ক্রয়']
        );
        await logAudit('shares', 'শেয়ার ক্রয়/ইস্যু', `Member #${memberId} — ${count} শেয়ার (৳${capital})`);
        return NextResponse.json({ ok: true, receiptNo: rcp });
      }
      case 'share_withdraw': {
        const accId = Number(payload.share_account_id);
        const count = Number(payload.share_count || 0);
        const res = await query('SELECT * FROM share_accounts WHERE id = $1 AND tenant_id = $2', [accId, tid]);
        const acc = res.rows[0];
        if (!acc || count <= 0 || count > Number(acc.share_count)) return NextResponse.json({ error: 'অবৈধ শেয়ার সংখ্যা' }, { status: 400 });
        const amount = count * Number(acc.unit_price);
        await query('UPDATE share_accounts SET share_count = share_count - $1, total_capital = total_capital - $2 WHERE id = $3', [count, amount, accId]);
        await query('UPDATE members SET share_balance = GREATEST(0, share_balance - $1) WHERE id = $2', [amount, acc.member_id]);
        await query(
          `INSERT INTO share_transactions (tenant_id, share_account_id, member_id, tx_type, share_count, amount, receipt_no, note)
           VALUES ($1,$2,$3,'withdraw',$4,$5,$6,$7)`,
          [tid, accId, acc.member_id, count, amount, genReceipt('SHW'), payload.note || 'শেয়ার সমর্পণ']
        );
        await logAudit('shares', 'শেয়ার উত্তোলন', `${acc.account_no} — ${count} শেয়ার (৳${amount})`);
        return NextResponse.json({ ok: true });
      }
      case 'share_transfer': {
        const fromAccId = Number(payload.from_share_account_id);
        const toMemberId = Number(payload.to_member_id);
        const count = Number(payload.share_count || 0);
        const fRes = await query('SELECT * FROM share_accounts WHERE id = $1 AND tenant_id = $2', [fromAccId, tid]);
        const fromAcc = fRes.rows[0];
        if (!fromAcc || !toMemberId || count <= 0 || count > Number(fromAcc.share_count)) {
          return NextResponse.json({ error: 'অবৈধ শেয়ার ট্রান্সফার তথ্য' }, { status: 400 });
        }
        const amount = count * Number(fromAcc.unit_price);
        await query('UPDATE share_accounts SET share_count = share_count - $1, total_capital = total_capital - $2 WHERE id = $3', [count, amount, fromAccId]);
        await query('UPDATE members SET share_balance = GREATEST(0, share_balance - $1) WHERE id = $2', [amount, fromAcc.member_id]);

        const toEx = await query('SELECT * FROM share_accounts WHERE member_id = $1 AND tenant_id = $2 LIMIT 1', [toMemberId, tid]);
        let toAccId: number;
        if (toEx.rows[0]) {
          toAccId = toEx.rows[0].id;
          await query('UPDATE share_accounts SET share_count = share_count + $1, total_capital = total_capital + $2 WHERE id = $3', [count, amount, toAccId]);
        } else {
          const ins = await query(
            `INSERT INTO share_accounts (tenant_id, account_no, member_id, share_count, unit_price, total_capital)
             VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
            [tid, `SH-${Math.floor(200 + Math.random() * 8900)}`, toMemberId, count, fromAcc.unit_price, amount]
          );
          toAccId = ins.rows[0].id;
        }
        await query('UPDATE members SET share_balance = share_balance + $1 WHERE id = $2', [amount, toMemberId]);
        const rcp = genReceipt('SHT');
        await query(
          `INSERT INTO share_transactions (tenant_id, share_account_id, member_id, tx_type, share_count, amount, receipt_no, note)
           VALUES ($1,$2,$3,'transfer_out',$4,$5,$6,'অন্য সদস্যে শেয়ার ট্রান্সফার'), ($1,$7,$8,'transfer_in',$4,$5,$6,'শেয়ার ট্রান্সফার প্রাপ্তি')`,
          [tid, fromAccId, fromAcc.member_id, count, amount, rcp, toAccId, toMemberId]
        );
        await logAudit('shares', 'শেয়ার ট্রান্সফার', `${fromAcc.account_no} → Member #${toMemberId} (${count} শেয়ার)`);
        return NextResponse.json({ ok: true, receiptNo: rcp });
      }
      case 'share_distribute_dividend': {
        const rate = Number(payload.rate || 0);
        if (rate <= 0) return NextResponse.json({ error: 'লভ্যাংশের হার (%) দিন' }, { status: 400 });
        const accs = await query("SELECT * FROM share_accounts WHERE tenant_id = $1 AND status = 'active' AND total_capital > 0", [tid]);
        let total = 0;
        for (const a of accs.rows) {
          const div = Math.round((Number(a.total_capital) * rate) / 100);
          await query('UPDATE share_accounts SET dividend_balance = dividend_balance + $1 WHERE id = $2', [div, a.id]);
          await query(
            `INSERT INTO share_transactions (tenant_id, share_account_id, member_id, tx_type, share_count, amount, receipt_no, note)
             VALUES ($1,$2,$3,'dividend',0,$4,$5,$6)`,
            [tid, a.id, a.member_id, div, genReceipt('DIV'), `শেয়ার লভ্যাংশ (${rate}%)`]
          );
          total += div;
        }
        await logAudit('shares', 'শেয়ার লভ্যাংশ বণ্টন', `${rate}% হারে মোট ৳${total}`);
        return NextResponse.json({ ok: true, total });
      }

      // ===== INVESTMENTS =====
      case 'create_investment': {
        const cap = Number(payload.capital_amount || 0);
        const rate = Number(payload.expected_profit_rate || 15);
        const profit = Math.round((cap * rate) / 100);
        const invNo = `INV-${Math.floor(400 + Math.random() * 9500)}`;
        const r = await query(
          `INSERT INTO investments (tenant_id, inv_no, project_name, inv_type, partner_name, capital_amount, duration_months, expected_profit_rate, expected_profit, total_receivable, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
          [tid, invNo, payload.project_name, payload.inv_type || 'ব্যবসায়িক প্রকল্প', payload.partner_name || '', cap, Number(payload.duration_months || 12), rate, profit, cap + profit, payload.note || '']
        );
        await logAudit('investments', 'নতুন বিনিয়োগ প্রকল্প', `${payload.project_name} — ৳${cap}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'investment_transaction': {
        const invId = Number(payload.investment_id);
        const amt = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'collection');
        if (!invId || amt <= 0) return NextResponse.json({ error: 'সঠিক প্রকল্প ও টাকা দিন' }, { status: 400 });
        if (txType === 'collection') await query('UPDATE investments SET total_collected = total_collected + $1 WHERE id = $2 AND tenant_id = $3', [amt, invId, tid]);
        else if (txType === 'capital_withdraw') await query("UPDATE investments SET total_collected = total_collected + $1, status = 'closed' WHERE id = $2 AND tenant_id = $3", [amt, invId, tid]);
        await query(
          `INSERT INTO investment_transactions (tenant_id, investment_id, tx_type, amount, receipt_no, note)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [tid, invId, txType, amt, genReceipt('INV'), payload.note || '']
        );
        await logAudit('investments', `বিনিয়োগ (${txType})`, `Investment #${invId} — ৳${amt}`);
        return NextResponse.json({ ok: true });
      }

      // ===== INSURANCE =====
      case 'insurance_deposit': {
        const amt = Number(payload.amount || 0);
        await query(
          `INSERT INTO insurance_transactions (tenant_id, member_id, tx_type, amount, receipt_no, note)
           VALUES ($1,$2,'deposit',$3,$4,$5)`,
          [tid, payload.member_id ? Number(payload.member_id) : null, amt, genReceipt('INS'), payload.note || 'নিরাপত্তা তহবিল জমা']
        );
        await logAudit('insurance', 'বীমা জমা', `৳${amt}`);
        return NextResponse.json({ ok: true });
      }
      case 'insurance_loan_waiver': {
        const loanId = Number(payload.loan_id);
        const lr = await query('SELECT * FROM loans WHERE id = $1 AND tenant_id = $2', [loanId, tid]);
        const ln = lr.rows[0];
        if (!ln) return NextResponse.json({ error: 'লোন পাওয়া যায়নি' }, { status: 404 });
        const waiveAmt = Number(payload.amount || ln.due_amount);
        await query("UPDATE loans SET due_amount = 0, status = 'waived', note = COALESCE(note,'') || ' | বীমা তহবিল হতে মওকুফ' WHERE id = $1", [loanId]);
        await query(
          `INSERT INTO insurance_transactions (tenant_id, member_id, loan_id, tx_type, amount, receipt_no, note)
           VALUES ($1,$2,$3,'loan_waiver',$4,$5,$6)`,
          [tid, ln.member_id, loanId, waiveAmt, genReceipt('WAV'), payload.note || `লোন ${ln.loan_no} বীমা তহবিল থেকে মওকুফ`]
        );
        await logAudit('insurance', 'ঋণ মওকুফ', `${ln.loan_no} — ৳${waiveAmt} মওকুফ`);
        return NextResponse.json({ ok: true });
      }

      // ===== EXPENSES, VOUCHERS, DOUBLE-ENTRY JOURNAL & DAILY CASH CLOSING =====
      case 'create_expense_head': {
        const r = await query('INSERT INTO expense_heads (tenant_id, name_bn, head_type) VALUES ($1,$2,$3) RETURNING *', [tid, payload.name_bn, payload.head_type || 'expense']);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_voucher': {
        const amt = Number(payload.amount || 0);
        if (amt <= 0) return NextResponse.json({ error: 'সঠিক টাকার পরিমাণ দিন' }, { status: 400 });
        const vNo = genReceipt('VCH');
        let headName = payload.head_name || 'সাধারণ খাত';
        if (payload.head_id) {
          const hr = await query('SELECT name_bn FROM expense_heads WHERE id = $1 AND tenant_id = $2', [Number(payload.head_id), tid]);
          if (hr.rows[0]) headName = hr.rows[0].name_bn;
        }
        const r = await query(
          `INSERT INTO vouchers (tenant_id, voucher_no, head_id, head_name, voucher_type, amount, recipient_name, designation, payment_method, note, tx_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
          [tid, vNo, payload.head_id ? Number(payload.head_id) : null, headName, payload.voucher_type || 'expense', amt, payload.recipient_name || '', payload.designation || '', payload.payment_method || 'Cash', payload.note || '', payload.tx_date || new Date().toISOString().slice(0, 10)]
        );
        await logAudit('expenses', `ভাউচার (${payload.voucher_type})`, `${vNo} — ${headName} (৳${amt})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_journal_entry': {
        const amt = Number(payload.amount || 0);
        if (!payload.debit_account || !payload.credit_account || amt <= 0) {
          return NextResponse.json({ error: 'ডেবিট খাত, ক্রেডিট খাত ও টাকার পরিমাণ দিন' }, { status: 400 });
        }
        const jNo = genReceipt('JRN');
        const r = await query(
          `INSERT INTO journal_entries (tenant_id, entry_no, entry_date, debit_account, credit_account, amount, narration, created_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
          [tid, jNo, payload.entry_date || new Date().toISOString().slice(0, 10), payload.debit_account, payload.credit_account, amt, payload.narration || '', user.full_name]
        );
        await logAudit('expenses', 'জার্নাল এন্ট্রি', `${jNo}: Dr ${payload.debit_account} / Cr ${payload.credit_account} (৳${amt})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_cash_closing': {
        const opening = Number(payload.opening_cash || 0);
        const cashIn = Number(payload.total_cash_in || 0);
        const cashOut = Number(payload.total_cash_out || 0);
        const closing = opening + cashIn - cashOut;
        const physical = Number(payload.physical_cash ?? closing);
        const variance = physical - closing;
        const r = await query(
          `INSERT INTO cash_closings (tenant_id, closing_date, opening_cash, total_cash_in, total_cash_out, closing_cash, physical_cash, variance, closed_by, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           ON CONFLICT (tenant_id, closing_date) DO UPDATE SET
             opening_cash=$3, total_cash_in=$4, total_cash_out=$5, closing_cash=$6, physical_cash=$7, variance=$8, closed_by=$9, note=$10
           RETURNING *`,
          [tid, payload.closing_date || new Date().toISOString().slice(0, 10), opening, cashIn, cashOut, closing, physical, variance, user.full_name, payload.note || '']
        );
        await logAudit('expenses', 'দৈনিক ক্যাশ ক্লোজিং', `তারিখ: ${r.rows[0].closing_date}, সমাপনী: ৳${closing}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }

      // ===== BANK (CREATE, TX, BANK-TO-BANK TRANSFER, RECONCILE) =====
      case 'create_bank_account': {
        const openBal = Number(payload.opening_balance || 0);
        const r = await query(
          `INSERT INTO bank_accounts (tenant_id, bank_name, branch_name, account_name, account_type, account_no, opening_balance, current_balance)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$7) RETURNING *`,
          [tid, payload.bank_name, payload.branch_name || '', payload.account_name, payload.account_type || 'চলতি হিসাব', payload.account_no, openBal]
        );
        await logAudit('bank', 'ব্যাংক একাউন্ট তৈরি', `${payload.bank_name} — ${payload.account_no}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'bank_transaction': {
        const accId = Number(payload.bank_account_id);
        const amt = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'deposit');
        if (!accId || amt <= 0) return NextResponse.json({ error: 'সঠিক ব্যাংক একাউন্ট ও টাকা দিন' }, { status: 400 });
        if (txType === 'deposit') await query('UPDATE bank_accounts SET current_balance = current_balance + $1 WHERE id = $2 AND tenant_id = $3', [amt, accId, tid]);
        else await query('UPDATE bank_accounts SET current_balance = current_balance - $1 WHERE id = $2 AND tenant_id = $3', [amt, accId, tid]);
        await query(
          `INSERT INTO bank_transactions (tenant_id, bank_account_id, tx_type, amount, reference_no, note)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [tid, accId, txType, amt, payload.reference_no || genReceipt('BNK'), payload.note || '']
        );
        await logAudit('bank', `ব্যাংক লেনদেন (${txType})`, `Account #${accId} — ৳${amt}`);
        return NextResponse.json({ ok: true });
      }
      case 'bank_transfer': {
        const fromId = Number(payload.from_bank_id);
        const toId = Number(payload.to_bank_id);
        const amt = Number(payload.amount || 0);
        if (!fromId || !toId || fromId === toId || amt <= 0) {
          return NextResponse.json({ error: 'সঠিক প্রেরক ব্যাংক, প্রাপক ব্যাংক ও টাকার পরিমাণ দিন' }, { status: 400 });
        }
        const ref = genReceipt('BTR');
        await query('UPDATE bank_accounts SET current_balance = current_balance - $1 WHERE id = $2 AND tenant_id = $3', [amt, fromId, tid]);
        await query('UPDATE bank_accounts SET current_balance = current_balance + $1 WHERE id = $2 AND tenant_id = $3', [amt, toId, tid]);
        await query(
          `INSERT INTO bank_transactions (tenant_id, bank_account_id, tx_type, amount, reference_no, note)
           VALUES ($1,$2,'withdraw',$3,$4,'অন্য ব্যাংকে ট্রান্সফার'), ($1,$5,'deposit',$3,$4,'ব্যাংক ট্রান্সফার প্রাপ্তি')`,
          [tid, fromId, amt, ref, toId]
        );
        await logAudit('bank', 'ব্যাংক-টু-ব্যাংক ট্রান্সফার', `Bank #${fromId} → Bank #${toId} (৳${amt})`);
        return NextResponse.json({ ok: true, referenceNo: ref });
      }
      case 'toggle_bank_reconcile': {
        await query('UPDATE bank_transactions SET reconciled = NOT COALESCE(reconciled, false) WHERE id = $1 AND tenant_id = $2', [Number(payload.id), tid]);
        return NextResponse.json({ ok: true });
      }

      // ===== EXTERNAL LOANS & KARJ =====
      case 'create_external_loan': {
        const r = await query(
          `INSERT INTO external_loans (tenant_id, party_name, party_phone, category, principal_amount, profit_amount, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [tid, payload.party_name, payload.party_phone || '', payload.category || 'borrow', Number(payload.principal_amount || 0), Number(payload.profit_amount || 0), payload.note || '']
        );
        await logAudit('external_loans', 'বহিরাগত ঋণ/কর্জ', `${payload.party_name} — ৳${payload.principal_amount}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'repay_external_loan': {
        await query('UPDATE external_loans SET paid_amount = paid_amount + $1 WHERE id = $2 AND tenant_id = $3', [Number(payload.amount || 0), Number(payload.id), tid]);
        await logAudit('external_loans', 'বহিরাগত ঋণ/কর্জ পরিশোধ', `ID #${payload.id} — ৳${payload.amount}`);
        return NextResponse.json({ ok: true });
      }

      // ===== STAFF =====
      case 'create_designation': {
        const r = await query('INSERT INTO designations (tenant_id, cid, name_bn, description) VALUES ($1,$2,$3,$4) RETURNING *', [tid, payload.cid || `DES-${Math.floor(10 + Math.random() * 89)}`, payload.name_bn, payload.description || '']);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_staff': {
        const hash = await bcrypt.hash(String(payload.password || '123456'), 10);
        const r = await query(
          `INSERT INTO users (tenant_id, username, password_hash, full_name, role, designation, phone, email, branch_id, nid, salary, permissions)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'{"dashboard":true,"members":true,"savings":true,"loans":true,"reports":true}'::jsonb)
           RETURNING id, username, full_name, role, designation, phone, email, branch_id, salary, status`,
          [tid, payload.username, hash, payload.full_name, payload.role || 'field_officer', payload.designation || 'মাঠকর্মী', payload.phone || '', payload.email || '', Number(payload.branch_id || 1), payload.nid || '', Number(payload.salary || 18000)]
        );
        await logAudit('staff', 'নতুন স্টাফ/ইউজার তৈরি', `${payload.full_name} (${payload.username})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'update_staff_permissions': {
        await query('UPDATE users SET permissions = $1::jsonb, edit_window_minutes = $2 WHERE id = $3 AND tenant_id = $4', [JSON.stringify(payload.permissions || {}), Number(payload.edit_window_minutes || 60), Number(payload.user_id), tid]);
        await logAudit('staff', 'পারমিশন আপডেট', `User #${payload.user_id}`);
        return NextResponse.json({ ok: true });
      }
      case 'mark_attendance': {
        await query(
          `INSERT INTO staff_attendance (tenant_id, user_id, attendance_date, status, check_in, note)
           VALUES ($1,$2, CURRENT_DATE, $3, $4, $5)
           ON CONFLICT (user_id, attendance_date) DO UPDATE SET status = $3, check_in = $4, note = $5`,
          [tid, Number(payload.user_id), payload.status || 'present', payload.check_in || '09:00 AM', payload.note || '']
        );
        return NextResponse.json({ ok: true });
      }

      // ===== SMS / STORE / OFFICE / SETTINGS / SUPPORT =====
      case 'send_notification': {
        const r = await query(
          `INSERT INTO sms_email_logs (tenant_id, channel, recipient, message, status, cost)
           VALUES ($1,$2,$3,$4,'sent',$5) RETURNING *`,
          [tid, payload.channel || 'sms', payload.recipient, payload.message, payload.channel === 'email' ? 0 : 0.35]
        );
        await logAudit('sms', `${payload.channel === 'email' ? 'ইমেইল' : 'SMS'} প্রেরণ`, `প্রাপক: ${payload.recipient}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'update_store_item': {
        await query(
          'UPDATE store_items SET stock_qty = GREATEST(0, stock_qty + $1 - $2), sold_qty = sold_qty + $2, updated_at = NOW() WHERE id = $3 AND tenant_id = $4',
          [Number(payload.add_stock || 0), Number(payload.sell_qty || 0), Number(payload.id), tid]
        );
        await logAudit('store', 'স্টোর স্টক আপডেট', `Item #${payload.id}`);
        return NextResponse.json({ ok: true });
      }
      case 'create_office_record': {
        const r = await query(
          `INSERT INTO notices_meetings (tenant_id, record_type, title, body, published_public, meeting_date, attendees, decisions)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
          [tid, payload.record_type || 'notice', payload.title, payload.body || '', Boolean(payload.published_public), payload.meeting_date || new Date().toISOString().slice(0, 10), payload.attendees || '', payload.decisions || '']
        );
        await logAudit('office', payload.record_type === 'meeting' ? 'মিটিং রেজুলেশন' : 'নোটিশ প্রকাশ', payload.title);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'save_settings': {
        await query(
          `INSERT INTO society_settings (key, value, tenant_id, updated_at)
           VALUES ($1, $2::jsonb, $3, NOW())
           ON CONFLICT (key) DO UPDATE SET value = $2::jsonb, updated_at = NOW()`,
          [`tenant_${tid}`, JSON.stringify(payload), tid]
        );
        if (payload.orgNameBn) {
          await query('UPDATE tenants SET name_bn = $1 WHERE id = $2', [String(payload.orgNameBn), tid]);
        }
        await logAudit('settings', 'সমিতি সেটিংস আপডেট', 'সমিতির প্রোফাইল, থিম ও নীতিমালা সংরক্ষণ করা হয়েছে');
        return NextResponse.json({ ok: true });
      }
      case 'create_ticket': {
        const tNo = `TKT-${Math.floor(200 + Math.random() * 8900)}`;
        const r = await query('INSERT INTO support_tickets (tenant_id, ticket_no, subject, message, priority) VALUES ($1,$2,$3,$4,$5) RETURNING *', [tid, tNo, payload.subject, payload.message || '', payload.priority || 'medium']);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }

      default:
        return NextResponse.json({ error: `অজানা অ্যাকশন: ${action}` }, { status: 400 });
    }
  } catch (err) {
    console.error('ERP action error:', err);
    return NextResponse.json({ error: 'অপারেশন ব্যর্থ হয়েছে — ইনপুট যাচাই করে আবার চেষ্টা করুন' }, { status: 500 });
  }
}
