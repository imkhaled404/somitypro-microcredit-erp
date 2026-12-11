import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { getSessionUser } from '@/lib/auth';

function genReceipt(prefix: string): string {
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${Date.now().toString().slice(-4)}${rnd}`;
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'অনুমোদিত নয় — আগে লগইন করুন' }, { status: 401 });
    }
    await ensureDbInitialized();
    const body = await req.json();
    const { action, payload = {} } = body;

    const logAudit = async (mod: string, act: string, detail: string) => {
      await query(
        'INSERT INTO audit_logs (username, action, module, detail) VALUES ($1,$2,$3,$4)',
        [user.username, act, mod, detail]
      );
    };

    switch (action) {
      // ===== BRANCHES & CENTERS =====
      case 'create_branch': {
        const code = payload.code || `BR-${Math.floor(10 + Math.random() * 89)}`;
        const r = await query(
          `INSERT INTO branches (code, name_bn, name_en, address, phone, manager_name)
           VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
          [code, payload.name_bn, payload.name_en || '', payload.address || '', payload.phone || '', payload.manager_name || '']
        );
        await logAudit('branches', 'নতুন শাখা তৈরি', `${payload.name_bn} (${code})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_center': {
        const code = payload.code || `CEN-${Math.floor(10 + Math.random() * 89)}`;
        const r = await query(
          `INSERT INTO centers (branch_id, code, name_bn, area, collection_day, officer_id)
           VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
          [Number(payload.branch_id || 1), code, payload.name_bn, payload.area || '', payload.collection_day || 'রবিবার', payload.officer_id ? Number(payload.officer_id) : null]
        );
        await logAudit('centers', 'নতুন কেন্দ্র তৈরি', `${payload.name_bn} (${code})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }

      // ===== MEMBERS =====
      case 'create_member': {
        const memberCode = payload.member_code || `M-${Math.floor(1100 + Math.random() * 8800)}`;
        const passbookNo = payload.passbook_no || `PB-${Math.floor(200 + Math.random() * 799)}`;
        const admissionFee = Number(payload.admission_fee || 200);
        const initialSavings = Number(payload.initial_savings || 0);
        const r = await query(
          `INSERT INTO members (
            member_code, passbook_no, branch_id, center_id, officer_id, name_bn, name_en,
            category, mobile, father_or_husband, mother_name, nid, dob, occupation,
            present_address, permanent_address, photo_url, nominee_name, nominee_relation,
            nominee_mobile, nominee_nid, admission_fee, savings_balance, admission_date
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
          RETURNING *`,
          [
            memberCode, passbookNo, Number(payload.branch_id || 1),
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
            `INSERT INTO savings_transactions (member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by)
             VALUES ($1,'fee',$2,$3,'Cash',$4,'নতুন সদস্য ভর্তি ফি',$5)`,
            [member.id, admissionFee, initialSavings, genReceipt('ADM'), user.full_name]
          );
        }
        if (initialSavings > 0) {
          await query(
            `INSERT INTO savings_transactions (member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by)
             VALUES ($1,'deposit',$2,$3,'Cash',$4,'প্রারম্ভিক সঞ্চয় জমা',$5)`,
            [member.id, initialSavings, initialSavings, genReceipt('SAV'), user.full_name]
          );
        }
        await logAudit('members', 'নতুন সদস্য ভর্তি', `${member.name_bn} (${member.member_code})`);
        return NextResponse.json({ ok: true, item: member });
      }
      case 'toggle_member_status': {
        const nextStatus = payload.status === 'active' ? 'inactive' : 'active';
        await query('UPDATE members SET status = $1 WHERE id = $2', [nextStatus, Number(payload.id)]);
        await logAudit('members', 'সদস্য অবস্থা পরিবর্তন', `ID #${payload.id} → ${nextStatus}`);
        return NextResponse.json({ ok: true, status: nextStatus });
      }
      case 'transfer_member': {
        await query('UPDATE members SET center_id = $1 WHERE id = $2', [Number(payload.center_id), Number(payload.id)]);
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
            `INSERT INTO members (member_code, name_bn, mobile, father_or_husband, category, present_address, center_id, savings_balance)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (member_code) DO NOTHING`,
            [code, row.name_bn, row.mobile || '', row.father_or_husband || '', row.category || 'সাধারণ সদস্য', row.present_address || '', payload.center_id ? Number(payload.center_id) : null, Number(row.savings_balance || 0)]
          );
          imported++;
        }
        await logAudit('members', 'এক্সেল/CSV ইমপোর্ট', `${imported} জন সদস্য ইমপোর্ট করা হয়েছে`);
        return NextResponse.json({ ok: true, imported });
      }

      // ===== SAVINGS & FEES =====
      case 'savings_transaction': {
        const memberId = Number(payload.member_id);
        const amount = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'deposit');
        if (!memberId || amount <= 0) {
          return NextResponse.json({ error: 'সঠিক সদস্য এবং টাকার পরিমাণ দিন' }, { status: 400 });
        }
        const mRes = await query('SELECT id, name_bn, mobile, savings_balance, center_id FROM members WHERE id = $1', [memberId]);
        const mem = mRes.rows[0];
        if (!mem) return NextResponse.json({ error: 'সদস্য পাওয়া যায়নি' }, { status: 404 });

        let newBal = Number(mem.savings_balance || 0);
        if (txType === 'deposit' || txType === 'profit' || txType === 'transfer_in') {
          newBal += amount;
        } else if (txType === 'withdraw' || txType === 'transfer_out') {
          if (amount > newBal) {
            return NextResponse.json({ error: `অপর্যাপ্ত সঞ্চয় ব্যালেন্স! বর্তমান ব্যালেন্স: ৳${newBal}` }, { status: 400 });
          }
          newBal -= amount;
        }
        // fees, late_fee, service_charge don't alter member savings balance
        if (['deposit', 'withdraw', 'profit', 'transfer_in', 'transfer_out'].includes(txType)) {
          await query('UPDATE members SET savings_balance = $1 WHERE id = $2', [newBal, memberId]);
        }
        const receiptNo = genReceipt(txType === 'fee' ? 'FEE' : txType === 'late_fee' ? 'LTF' : txType === 'service_charge' ? 'SVC' : 'SAV');
        const ins = await query(
          `INSERT INTO savings_transactions (member_id, center_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by, tx_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
          [memberId, mem.center_id, txType, amount, newBal, payload.payment_method || 'Cash', receiptNo, payload.note || '', user.full_name, payload.tx_date || new Date().toISOString().slice(0, 10)]
        );
        if (payload.send_sms && mem.mobile) {
          await query(
            `INSERT INTO sms_email_logs (channel, recipient, message, status) VALUES ('sms',$1,$2,'sent')`,
            [mem.mobile, `সম্মানিত ${mem.name_bn}, আপনার ৳${amount} (${txType}) লেনদেন সফল। রসিদ: ${receiptNo}, স্থিতি: ৳${newBal}।`]
          );
        }
        await logAudit('savings', `সঞ্চয়/ফি (${txType})`, `${mem.name_bn} — ৳${amount} (${receiptNo})`);
        return NextResponse.json({ ok: true, transaction: ins.rows[0], receiptNo, balanceAfter: newBal, memberName: mem.name_bn });
      }
      case 'distribute_savings_profit': {
        const rate = Number(payload.rate || 0);
        if (rate <= 0) return NextResponse.json({ error: 'সঠিক লভ্যাংশের হার (%) দিন' }, { status: 400 });
        const members = await query("SELECT id, name_bn, savings_balance FROM members WHERE status = 'active' AND savings_balance > 0");
        let totalDistributed = 0;
        for (const m of members.rows) {
          const profit = Math.round(Number(m.savings_balance) * (rate / 100) * 100) / 100;
          if (profit <= 0) continue;
          const nextBal = Number(m.savings_balance) + profit;
          await query('UPDATE members SET savings_balance = $1 WHERE id = $2', [nextBal, m.id]);
          await query(
            `INSERT INTO savings_transactions (member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by)
             VALUES ($1,'profit',$2,$3,'System',$4,$5,$6)`,
            [m.id, profit, nextBal, genReceipt('PRF'), `বার্ষিক/মাসিক সঞ্চয় লভ্যাংশ (${rate}%)`, user.full_name]
          );
          totalDistributed += profit;
        }
        await logAudit('savings', 'সঞ্চয় লভ্যাংশ বণ্টন', `${rate}% হারে মোট ৳${totalDistributed.toFixed(2)} বণ্টন`);
        return NextResponse.json({ ok: true, count: members.rows.length, totalDistributed });
      }

      // ===== LOANS =====
      case 'create_loan_type': {
        const r = await query(
          `INSERT INTO loan_types (name_bn, interest_rate, interest_type, default_installments, frequency, late_fee_rate, max_amount)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [payload.name_bn, Number(payload.interest_rate || 12), payload.interest_type || 'flat', Number(payload.default_installments || 12), payload.frequency || 'monthly', Number(payload.late_fee_rate || 2), Number(payload.max_amount || 200000)]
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
        if (!memberId || principal <= 0) {
          return NextResponse.json({ error: 'সদস্য ও ঋণের পরিমাণ দিন' }, { status: 400 });
        }
        const profitAmount = profitType === 'fixed' ? profitRate : Math.round((principal * profitRate) / 100);
        const totalPayable = principal + profitAmount;
        const installmentAmount = Math.round((totalPayable / totalInstallments) * 100) / 100;
        const loanNo = `LN-${Math.floor(2700 + Math.random() * 7200)}`;
        const status = payload.direct_disburse ? 'active' : 'pending';

        const r = await query(
          `INSERT INTO loans (
            loan_no, member_id, loan_type_id, loan_type_name, principal_amount, profit_rate, profit_type,
            profit_amount, total_payable, paid_amount, due_amount, frequency, total_installments,
            paid_installments, installment_amount, status, guarantor_name, guarantor_mobile,
            guarantor_father, guarantor_nid, stamp_100, stamp_50, stamp_20, note, disburse_date, next_due_date, officer_name
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,$9,$10,$11,0,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22, CURRENT_DATE + INTERVAL '30 days', $23)
          RETURNING *`,
          [
            loanNo, memberId, payload.loan_type_id ? Number(payload.loan_type_id) : null,
            payload.loan_type_name || 'ক্ষুদ্র ব্যবসা লোন', principal, profitRate, profitType,
            profitAmount, totalPayable, payload.frequency || 'monthly', totalInstallments,
            installmentAmount, status, payload.guarantor_name || '', payload.guarantor_mobile || '',
            payload.guarantor_father || '', payload.guarantor_nid || '',
            Number(payload.stamp_100 || 0), Number(payload.stamp_50 || 0), Number(payload.stamp_20 || 0),
            payload.note || '', payload.disburse_date || new Date().toISOString().slice(0, 10), user.full_name,
          ]
        );
        // Deduct stamps from store if used
        for (const [stype, qty] of [['stamp_100', Number(payload.stamp_100 || 0)], ['stamp_50', Number(payload.stamp_50 || 0)], ['stamp_20', Number(payload.stamp_20 || 0)]] as const) {
          if (qty > 0) {
            await query('UPDATE store_items SET stock_qty = GREATEST(0, stock_qty - $1), sold_qty = sold_qty + $1 WHERE item_type = $2', [qty, stype]);
          }
        }
        await logAudit('loans', status === 'active' ? 'লোন বিতরণ' : 'লোন আবেদন', `${loanNo} — মূলধন ৳${principal}, মোট প্রদেয় ৳${totalPayable}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'update_loan_status': {
        const loanId = Number(payload.id);
        const status = String(payload.status);
        await query('UPDATE loans SET status = $1 WHERE id = $2', [status, loanId]);
        await logAudit('loans', 'লোন স্ট্যাটাস পরিবর্তন', `Loan #${loanId} → ${status}`);
        return NextResponse.json({ ok: true });
      }
      case 'collect_loan_repayment': {
        const loanId = Number(payload.loan_id);
        const amount = Number(payload.amount || 0);
        const lateFee = Number(payload.late_fee || 0);
        if (!loanId || amount <= 0) {
          return NextResponse.json({ error: 'সঠিক লোন ও আদায়ের পরিমাণ দিন' }, { status: 400 });
        }
        const lRes = await query(
          'SELECT l.*, m.name_bn AS member_name, m.mobile FROM loans l JOIN members m ON m.id = l.member_id WHERE l.id = $1',
          [loanId]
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
           next_due_date = CURRENT_DATE + INTERVAL '30 days' WHERE id = $6`,
          [nextPaid, nextDue, nextInst, lateFee, nextStatus, loanId]
        );
        const rep = await query(
          `INSERT INTO loan_repayments (loan_id, member_id, installment_no, amount, late_fee, payment_method, receipt_no, collector_name, note, paid_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
          [loanId, loan.member_id, nextInst, amount, lateFee, payload.payment_method || 'Cash', receiptNo, payload.collector_name || user.full_name, payload.note || '', payload.paid_date || new Date().toISOString().slice(0, 10)]
        );
        if (payload.savings_amount && Number(payload.savings_amount) > 0) {
          const savAmt = Number(payload.savings_amount);
          await query('UPDATE members SET savings_balance = savings_balance + $1 WHERE id = $2', [savAmt, loan.member_id]);
          await query(
            `INSERT INTO savings_transactions (member_id, tx_type, amount, payment_method, receipt_no, note, collected_by)
             VALUES ($1,'deposit',$2,$3,$4,'লোন ও সঞ্চয় একসাথে কালেকশন',$5)`,
            [loan.member_id, savAmt, payload.payment_method || 'Cash', genReceipt('SAV'), user.full_name]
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
            await query('UPDATE members SET savings_balance = savings_balance + $1 WHERE id = $2', [savAmt, mid]);
            await query(
              `INSERT INTO savings_transactions (member_id, tx_type, amount, payment_method, receipt_no, note, collected_by)
               VALUES ($1,'deposit',$2,'Cash',$3,'বাল্ক কালেকশন শীট এন্ট্রি',$4)`,
              [mid, savAmt, genReceipt('BLK'), user.full_name]
            );
            saved++;
          }
          if (loanAmt > 0 && e.loan_id) {
            const lid = Number(e.loan_id);
            const lr = await query('SELECT * FROM loans WHERE id = $1', [lid]);
            const ln = lr.rows[0];
            if (ln) {
              const np = Number(ln.paid_amount) + loanAmt;
              const nd = Math.max(0, Number(ln.total_payable) - np);
              await query('UPDATE loans SET paid_amount=$1, due_amount=$2, paid_installments=paid_installments+1, status=$3 WHERE id=$4', [np, nd, nd <= 1 ? 'closed' : 'active', lid]);
              await query(
                `INSERT INTO loan_repayments (loan_id, member_id, installment_no, amount, payment_method, receipt_no, collector_name, note)
                 VALUES ($1,$2,$3,$4,'Cash',$5,$6,'বাল্ক কালেকশন শীট')`,
                [lid, mid, Number(ln.paid_installments) + 1, loanAmt, genReceipt('BLKL'), user.full_name]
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
        const lr = await query('SELECT * FROM loans WHERE id = $1', [loanId]);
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
          `INSERT INTO dps_schemes (name_bn, duration_years, monthly_installment, dps_type, profit_rate, total_deposit, profit_amount, maturity_amount)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
          [payload.name_bn, years, monthly, payload.dps_type || 'ফিক্সড লাভ', rate, totalDep, profit, maturity]
        );
        await logAudit('dps', 'DPS স্কিম তৈরি', payload.name_bn);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'open_dps_account': {
        const sRes = await query('SELECT * FROM dps_schemes WHERE id = $1', [Number(payload.scheme_id)]);
        const sc = sRes.rows[0];
        const accNo = `DPS-${Math.floor(600 + Math.random() * 9300)}`;
        const monthly = Number(payload.monthly_amount || sc?.monthly_installment || 500);
        const firstDeposit = Number(payload.initial_deposit || monthly);
        const r = await query(
          `INSERT INTO dps_accounts (account_no, member_id, scheme_id, scheme_name, monthly_amount, duration_years, profit_rate, total_deposited)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
          [accNo, Number(payload.member_id), sc?.id || null, sc?.name_bn || 'সাধারণ DPS', monthly, sc?.duration_years || 5, sc?.profit_rate || 10, firstDeposit]
        );
        if (firstDeposit > 0) {
          await query(
            `INSERT INTO dps_transactions (dps_account_id, member_id, tx_type, amount, receipt_no, note)
             VALUES ($1,$2,'installment',$3,$4,'নতুন DPS হিসাব ও প্রথম কিস্তি')`,
            [r.rows[0].id, Number(payload.member_id), firstDeposit, genReceipt('DPS')]
          );
        }
        await logAudit('dps', 'নতুন DPS হিসাব', `${accNo} — মাসিক ৳${monthly}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'dps_transaction': {
        const accId = Number(payload.dps_account_id);
        const amount = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'installment');
        const aRes = await query('SELECT * FROM dps_accounts WHERE id = $1', [accId]);
        const acc = aRes.rows[0];
        if (!acc || amount <= 0) return NextResponse.json({ error: 'সঠিক DPS হিসাব ও টাকা দিন' }, { status: 400 });
        if (txType === 'installment') {
          await query('UPDATE dps_accounts SET total_deposited = total_deposited + $1 WHERE id = $2', [amount, accId]);
        } else if (txType === 'profit') {
          await query('UPDATE dps_accounts SET profit_earned = profit_earned + $1 WHERE id = $2', [amount, accId]);
        } else if (txType === 'withdraw') {
          await query('UPDATE dps_accounts SET withdrawn_amount = withdrawn_amount + $1, status = $2 WHERE id = $3', [amount, payload.close_account ? 'closed' : 'active', accId]);
        }
        const rcp = genReceipt('DPS');
        await query(
          `INSERT INTO dps_transactions (dps_account_id, member_id, tx_type, amount, payment_method, receipt_no, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [accId, acc.member_id, txType, amount, payload.payment_method || 'Cash', rcp, payload.note || '']
        );
        await logAudit('dps', `DPS (${txType})`, `${acc.account_no} — ৳${amount}`);
        return NextResponse.json({ ok: true, receiptNo: rcp });
      }

      // ===== FDR =====
      case 'create_fdr_scheme': {
        const r = await query(
          `INSERT INTO fdr_schemes (name_bn, duration_months, profit_rate, payout_frequency, min_amount)
           VALUES ($1,$2,$3,$4,$5) RETURNING *`,
          [payload.name_bn, Number(payload.duration_months || 12), Number(payload.profit_rate || 10), payload.payout_frequency || 'monthly', Number(payload.min_amount || 10000)]
        );
        await logAudit('fdr', 'FDR স্কিম তৈরি', payload.name_bn);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'open_fdr_account': {
        const sRes = await query('SELECT * FROM fdr_schemes WHERE id = $1', [Number(payload.scheme_id)]);
        const sc = sRes.rows[0];
        const principal = Number(payload.principal_amount || 0);
        if (principal <= 0) return NextResponse.json({ error: 'সঠিক FDR জমার পরিমাণ দিন' }, { status: 400 });
        const accNo = `FDR-${Math.floor(800 + Math.random() * 9100)}`;
        const months = Number(payload.duration_months || sc?.duration_months || 12);
        const rate = Number(payload.profit_rate || sc?.profit_rate || 10);
        const r = await query(
          `INSERT INTO fdr_accounts (account_no, member_id, scheme_id, scheme_name, principal_amount, duration_months, profit_rate, maturity_date, officer_name, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7, CURRENT_DATE + ($6 || ' months')::interval, $8, $9) RETURNING *`,
          [accNo, Number(payload.member_id), sc?.id || null, sc?.name_bn || 'সাধারণ FDR', principal, months, rate, user.full_name, payload.note || '']
        );
        await query(
          `INSERT INTO fdr_transactions (fdr_account_id, member_id, tx_type, amount, receipt_no, note)
           VALUES ($1,$2,'deposit',$3,$4,'নতুন FDR জমা')`,
          [r.rows[0].id, Number(payload.member_id), principal, genReceipt('FDR')]
        );
        await logAudit('fdr', 'নতুন FDR হিসাব', `${accNo} — ৳${principal}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'fdr_transaction': {
        const accId = Number(payload.fdr_account_id);
        const amount = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'profit_payout');
        const aRes = await query('SELECT * FROM fdr_accounts WHERE id = $1', [accId]);
        const acc = aRes.rows[0];
        if (!acc || amount <= 0) return NextResponse.json({ error: 'সঠিক FDR হিসাব ও টাকা দিন' }, { status: 400 });
        if (txType === 'profit_payout') {
          await query('UPDATE fdr_accounts SET total_profit_paid = total_profit_paid + $1 WHERE id = $2', [amount, accId]);
        } else if (txType === 'withdraw') {
          await query("UPDATE fdr_accounts SET status = 'closed' WHERE id = $1", [accId]);
        }
        const rcp = genReceipt('FDR');
        await query(
          `INSERT INTO fdr_transactions (fdr_account_id, member_id, tx_type, amount, payment_method, receipt_no, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [accId, acc.member_id, txType, amount, payload.payment_method || 'Cash', rcp, payload.note || '']
        );
        await logAudit('fdr', `FDR (${txType})`, `${acc.account_no} — ৳${amount}`);
        return NextResponse.json({ ok: true, receiptNo: rcp });
      }

      // ===== SHARES =====
      case 'share_buy': {
        const memberId = Number(payload.member_id);
        const count = Number(payload.share_count || 0);
        const unitPrice = Number(payload.unit_price || 500);
        const capital = count * unitPrice;
        if (!memberId || count <= 0) return NextResponse.json({ error: 'সদস্য ও শেয়ার সংখ্যা দিন' }, { status: 400 });
        const existing = await query('SELECT * FROM share_accounts WHERE member_id = $1 LIMIT 1', [memberId]);
        let shareAccId: number;
        if (existing.rows[0]) {
          shareAccId = existing.rows[0].id;
          await query(
            'UPDATE share_accounts SET share_count = share_count + $1, total_capital = total_capital + $2, status = \'active\' WHERE id = $3',
            [count, capital, shareAccId]
          );
        } else {
          const ins = await query(
            `INSERT INTO share_accounts (account_no, member_id, share_count, unit_price, total_capital)
             VALUES ($1,$2,$3,$4,$5) RETURNING id`,
            [`SH-${Math.floor(200 + Math.random() * 8900)}`, memberId, count, unitPrice, capital]
          );
          shareAccId = ins.rows[0].id;
        }
        await query('UPDATE members SET share_balance = share_balance + $1 WHERE id = $2', [capital, memberId]);
        const rcp = genReceipt('SHR');
        await query(
          `INSERT INTO share_transactions (share_account_id, member_id, tx_type, share_count, amount, payment_method, receipt_no, note)
           VALUES ($1,$2,'buy',$3,$4,$5,$6,$7)`,
          [shareAccId, memberId, count, capital, payload.payment_method || 'Cash', rcp, payload.note || 'শেয়ার ক্রয়']
        );
        await logAudit('shares', 'শেয়ার ক্রয়/ইস্যু', `Member #${memberId} — ${count} শেয়ার (৳${capital})`);
        return NextResponse.json({ ok: true, receiptNo: rcp });
      }
      case 'share_withdraw': {
        const accId = Number(payload.share_account_id);
        const count = Number(payload.share_count || 0);
        const res = await query('SELECT * FROM share_accounts WHERE id = $1', [accId]);
        const acc = res.rows[0];
        if (!acc || count <= 0 || count > Number(acc.share_count)) {
          return NextResponse.json({ error: 'অবৈধ শেয়ার সংখ্যা' }, { status: 400 });
        }
        const amount = count * Number(acc.unit_price);
        await query(
          'UPDATE share_accounts SET share_count = share_count - $1, total_capital = total_capital - $2 WHERE id = $3',
          [count, amount, accId]
        );
        await query('UPDATE members SET share_balance = GREATEST(0, share_balance - $1) WHERE id = $2', [amount, acc.member_id]);
        await query(
          `INSERT INTO share_transactions (share_account_id, member_id, tx_type, share_count, amount, receipt_no, note)
           VALUES ($1,$2,'withdraw',$3,$4,$5,$6)`,
          [accId, acc.member_id, count, amount, genReceipt('SHW'), payload.note || 'শেয়ার সমর্পণ']
        );
        await logAudit('shares', 'শেয়ার উত্তোলন', `${acc.account_no} — ${count} শেয়ার (৳${amount})`);
        return NextResponse.json({ ok: true });
      }
      case 'share_distribute_dividend': {
        const rate = Number(payload.rate || 0);
        if (rate <= 0) return NextResponse.json({ error: 'লভ্যাংশের হার (%) দিন' }, { status: 400 });
        const accs = await query("SELECT * FROM share_accounts WHERE status = 'active' AND total_capital > 0");
        let total = 0;
        for (const a of accs.rows) {
          const div = Math.round((Number(a.total_capital) * rate) / 100);
          await query('UPDATE share_accounts SET dividend_balance = dividend_balance + $1 WHERE id = $2', [div, a.id]);
          await query(
            `INSERT INTO share_transactions (share_account_id, member_id, tx_type, share_count, amount, receipt_no, note)
             VALUES ($1,$2,'dividend',0,$3,$4,$5)`,
            [a.id, a.member_id, div, genReceipt('DIV'), `শেয়ার লভ্যাংশ (${rate}%)`]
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
          `INSERT INTO investments (inv_no, project_name, inv_type, partner_name, capital_amount, duration_months, expected_profit_rate, expected_profit, total_receivable, note)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
          [invNo, payload.project_name, payload.inv_type || 'ব্যবসায়িক প্রকল্প', payload.partner_name || '', cap, Number(payload.duration_months || 12), rate, profit, cap + profit, payload.note || '']
        );
        await logAudit('investments', 'নতুন বিনিয়োগ প্রকল্প', `${payload.project_name} — ৳${cap}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'investment_transaction': {
        const invId = Number(payload.investment_id);
        const amt = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'collection');
        if (!invId || amt <= 0) return NextResponse.json({ error: 'সঠিক প্রকল্প ও টাকা দিন' }, { status: 400 });
        if (txType === 'collection') {
          await query('UPDATE investments SET total_collected = total_collected + $1 WHERE id = $2', [amt, invId]);
        } else if (txType === 'capital_withdraw') {
          await query("UPDATE investments SET total_collected = total_collected + $1, status = 'closed' WHERE id = $2", [amt, invId]);
        }
        await query(
          `INSERT INTO investment_transactions (investment_id, tx_type, amount, receipt_no, note)
           VALUES ($1,$2,$3,$4,$5)`,
          [invId, txType, amt, genReceipt('INV'), payload.note || '']
        );
        await logAudit('investments', `বিনিয়োগ (${txType})`, `Investment #${invId} — ৳${amt}`);
        return NextResponse.json({ ok: true });
      }

      // ===== INSURANCE =====
      case 'insurance_deposit': {
        const amt = Number(payload.amount || 0);
        await query(
          `INSERT INTO insurance_transactions (member_id, tx_type, amount, receipt_no, note)
           VALUES ($1,'deposit',$2,$3,$4)`,
          [payload.member_id ? Number(payload.member_id) : null, amt, genReceipt('INS'), payload.note || 'নিরাপত্তা তহবিল জমা']
        );
        await logAudit('insurance', 'বীমা জমা', `৳${amt}`);
        return NextResponse.json({ ok: true });
      }
      case 'insurance_loan_waiver': {
        const loanId = Number(payload.loan_id);
        const lr = await query('SELECT * FROM loans WHERE id = $1', [loanId]);
        const ln = lr.rows[0];
        if (!ln) return NextResponse.json({ error: 'লোন পাওয়া যায়নি' }, { status: 404 });
        const waiveAmt = Number(payload.amount || ln.due_amount);
        await query("UPDATE loans SET due_amount = 0, status = 'waived', note = COALESCE(note,'') || ' | বীমা তহবিল হতে মওকুফ' WHERE id = $1", [loanId]);
        await query(
          `INSERT INTO insurance_transactions (member_id, loan_id, tx_type, amount, receipt_no, note)
           VALUES ($1,$2,'loan_waiver',$3,$4,$5)`,
          [ln.member_id, loanId, waiveAmt, genReceipt('WAV'), payload.note || `লোন ${ln.loan_no} বীমা তহবিল থেকে মওকুফ`]
        );
        await logAudit('insurance', 'ঋণ মওকুফ', `${ln.loan_no} — ৳${waiveAmt} মওকুফ`);
        return NextResponse.json({ ok: true });
      }

      // ===== EXPENSES & VOUCHERS =====
      case 'create_expense_head': {
        const r = await query(
          'INSERT INTO expense_heads (name_bn, head_type) VALUES ($1,$2) RETURNING *',
          [payload.name_bn, payload.head_type || 'expense']
        );
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_voucher': {
        const amt = Number(payload.amount || 0);
        if (amt <= 0) return NextResponse.json({ error: 'সঠিক টাকার পরিমাণ দিন' }, { status: 400 });
        const vNo = genReceipt('VCH');
        let headName = payload.head_name || 'সাধারণ খাত';
        if (payload.head_id) {
          const hr = await query('SELECT name_bn FROM expense_heads WHERE id = $1', [Number(payload.head_id)]);
          if (hr.rows[0]) headName = hr.rows[0].name_bn;
        }
        const r = await query(
          `INSERT INTO vouchers (voucher_no, head_id, head_name, voucher_type, amount, recipient_name, designation, payment_method, note, tx_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
          [vNo, payload.head_id ? Number(payload.head_id) : null, headName, payload.voucher_type || 'expense', amt, payload.recipient_name || '', payload.designation || '', payload.payment_method || 'Cash', payload.note || '', payload.tx_date || new Date().toISOString().slice(0, 10)]
        );
        await logAudit('expenses', `ভাউচার (${payload.voucher_type})`, `${vNo} — ${headName} (৳${amt})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }

      // ===== BANK =====
      case 'create_bank_account': {
        const openBal = Number(payload.opening_balance || 0);
        const r = await query(
          `INSERT INTO bank_accounts (bank_name, branch_name, account_name, account_type, account_no, opening_balance, current_balance)
           VALUES ($1,$2,$3,$4,$5,$6,$6) RETURNING *`,
          [payload.bank_name, payload.branch_name || '', payload.account_name, payload.account_type || 'চলতি হিসাব', payload.account_no, openBal]
        );
        await logAudit('bank', 'ব্যাংক একাউন্ট তৈরি', `${payload.bank_name} — ${payload.account_no}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'bank_transaction': {
        const accId = Number(payload.bank_account_id);
        const amt = Number(payload.amount || 0);
        const txType = String(payload.tx_type || 'deposit');
        if (!accId || amt <= 0) return NextResponse.json({ error: 'সঠিক ব্যাংক একাউন্ট ও টাকা দিন' }, { status: 400 });
        if (txType === 'deposit') {
          await query('UPDATE bank_accounts SET current_balance = current_balance + $1 WHERE id = $2', [amt, accId]);
        } else {
          await query('UPDATE bank_accounts SET current_balance = current_balance - $1 WHERE id = $2', [amt, accId]);
        }
        await query(
          `INSERT INTO bank_transactions (bank_account_id, tx_type, amount, reference_no, note)
           VALUES ($1,$2,$3,$4,$5)`,
          [accId, txType, amt, payload.reference_no || genReceipt('BNK'), payload.note || '']
        );
        await logAudit('bank', `ব্যাংক লেনদেন (${txType})`, `Account #${accId} — ৳${amt}`);
        return NextResponse.json({ ok: true });
      }

      // ===== EXTERNAL LOANS & KARJ =====
      case 'create_external_loan': {
        const r = await query(
          `INSERT INTO external_loans (party_name, party_phone, category, principal_amount, profit_amount, note)
           VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
          [payload.party_name, payload.party_phone || '', payload.category || 'borrow', Number(payload.principal_amount || 0), Number(payload.profit_amount || 0), payload.note || '']
        );
        await logAudit('external_loans', 'বহিরাগত ঋণ/কর্জ', `${payload.party_name} — ৳${payload.principal_amount}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'repay_external_loan': {
        const id = Number(payload.id);
        const amt = Number(payload.amount || 0);
        await query('UPDATE external_loans SET paid_amount = paid_amount + $1 WHERE id = $2', [amt, id]);
        await logAudit('external_loans', 'বহিরাগত ঋণ/কর্জ পরিশোধ', `ID #${id} — ৳${amt}`);
        return NextResponse.json({ ok: true });
      }

      // ===== STAFF, DESIGNATIONS, ATTENDANCE, PERMISSIONS =====
      case 'create_designation': {
        const r = await query(
          'INSERT INTO designations (cid, name_bn, description) VALUES ($1,$2,$3) RETURNING *',
          [payload.cid || `DES-${Math.floor(10 + Math.random() * 89)}`, payload.name_bn, payload.description || '']
        );
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'create_staff': {
        const hash = await bcrypt.hash(String(payload.password || '123456'), 10);
        const r = await query(
          `INSERT INTO users (username, password_hash, full_name, role, designation, phone, email, branch_id, nid, salary, permissions)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'{"dashboard":true,"members":true,"savings":true,"loans":true,"reports":true}'::jsonb)
           RETURNING id, username, full_name, role, designation, phone, email, branch_id, salary, status`,
          [payload.username, hash, payload.full_name, payload.role || 'field_officer', payload.designation || 'মাঠকর্মী', payload.phone || '', payload.email || '', Number(payload.branch_id || 1), payload.nid || '', Number(payload.salary || 18000)]
        );
        await logAudit('staff', 'নতুন স্টাফ/ইউজার তৈরি', `${payload.full_name} (${payload.username})`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }
      case 'update_staff_permissions': {
        await query(
          'UPDATE users SET permissions = $1::jsonb, edit_window_minutes = $2 WHERE id = $3',
          [JSON.stringify(payload.permissions || {}), Number(payload.edit_window_minutes || 60), Number(payload.user_id)]
        );
        await logAudit('staff', 'পারমিশন আপডেট', `User #${payload.user_id}`);
        return NextResponse.json({ ok: true });
      }
      case 'mark_attendance': {
        await query(
          `INSERT INTO staff_attendance (user_id, attendance_date, status, check_in, note)
           VALUES ($1, CURRENT_DATE, $2, $3, $4)
           ON CONFLICT (user_id, attendance_date) DO UPDATE SET status = $2, check_in = $3, note = $4`,
          [Number(payload.user_id), payload.status || 'present', payload.check_in || '09:00 AM', payload.note || '']
        );
        return NextResponse.json({ ok: true });
      }

      // ===== SMS / EMAIL =====
      case 'send_notification': {
        const r = await query(
          `INSERT INTO sms_email_logs (channel, recipient, message, status, cost)
           VALUES ($1,$2,$3,'sent',$4) RETURNING *`,
          [payload.channel || 'sms', payload.recipient, payload.message, payload.channel === 'email' ? 0 : 0.35]
        );
        await logAudit('sms', `${payload.channel === 'email' ? 'ইমেইল' : 'SMS'} প্রেরণ`, `প্রাপক: ${payload.recipient}`);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }

      // ===== STORE =====
      case 'update_store_item': {
        const id = Number(payload.id);
        const addStock = Number(payload.add_stock || 0);
        const sellQty = Number(payload.sell_qty || 0);
        await query(
          `UPDATE store_items SET stock_qty = GREATEST(0, stock_qty + $1 - $2), sold_qty = sold_qty + $2, updated_at = NOW() WHERE id = $3`,
          [addStock, sellQty, id]
        );
        await logAudit('store', 'স্টোর স্টক আপডেট', `Item #${id} (+${addStock} / বিক্রয় ${sellQty})`);
        return NextResponse.json({ ok: true });
      }

      // ===== NOTICES & MEETINGS =====
      case 'create_office_record': {
        const r = await query(
          `INSERT INTO notices_meetings (record_type, title, body, published_public, meeting_date, attendees, decisions)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
          [payload.record_type || 'notice', payload.title, payload.body || '', Boolean(payload.published_public), payload.meeting_date || new Date().toISOString().slice(0, 10), payload.attendees || '', payload.decisions || '']
        );
        await logAudit('office', payload.record_type === 'meeting' ? 'মিটিং রেজুলেশন' : 'নোটিশ প্রকাশ', payload.title);
        return NextResponse.json({ ok: true, item: r.rows[0] });
      }

      // ===== SETTINGS =====
      case 'save_settings': {
        await query(
          `INSERT INTO society_settings (key, value, updated_at)
           VALUES ('main', $1::jsonb, NOW())
           ON CONFLICT (key) DO UPDATE SET value = $1::jsonb, updated_at = NOW()`,
          [JSON.stringify(payload)]
        );
        await logAudit('settings', 'সমিতি সেটিংস আপডেট', 'সমিতির প্রোফাইল, থিম বা নীতিমালা সংরক্ষণ করা হয়েছে');
        return NextResponse.json({ ok: true });
      }

      // ===== SUPPORT =====
      case 'create_ticket': {
        const tNo = `TKT-${Math.floor(200 + Math.random() * 8900)}`;
        const r = await query(
          `INSERT INTO support_tickets (ticket_no, subject, message, priority) VALUES ($1,$2,$3,$4) RETURNING *`,
          [tNo, payload.subject, payload.message || '', payload.priority || 'medium']
        );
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
