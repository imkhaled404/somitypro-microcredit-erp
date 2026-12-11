'use client';

import React, { useEffect, useState } from 'react';
import {
  Receipt, Building2, Repeat, BarChart3, UserCheck, Bell, Package, Megaphone,
  Settings, CreditCard, LifeBuoy, Printer, Download, Save, BadgeCheck, Upload,
} from 'lucide-react';
import { ModuleSharedProps, runErpAction } from './ErpTypes';
import { exportToExcelCSV, formatDateBn, formatMoney, formatNumber } from '@/lib/format';

export default function FinanceReportsAdminModule(props: ModuleSharedProps) {
  const { route, lang, bootstrap, onNotify, onRefreshBootstrap, onPrintReceipt } = props;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>({});

  // Expenses / Vouchers / Journal / Cash Closing
  const [headForm, setHeadForm] = useState({ name_bn: '', head_type: 'expense' });
  const [voucherForm, setVoucherForm] = useState({ head_id: '', voucher_type: 'expense', amount: '', recipient_name: '', designation: '', payment_method: 'Cash', note: '' });
  const [journalForm, setJournalForm] = useState({ entry_date: new Date().toISOString().slice(0, 10), debit_account: 'হাতে নগদ (Cash in Hand)', credit_account: 'সদস্য সাধারণ সঞ্চয় তহবিল', amount: '', narration: '' });
  const [closingForm, setClosingForm] = useState({ closing_date: new Date().toISOString().slice(0, 10), opening_cash: String(bootstrap.kpi.cash_in_hand || 0), total_cash_in: String((bootstrap.kpi.today_savings || 0) + (bootstrap.kpi.today_loan_collection || 0)), total_cash_out: '0', physical_cash: String(bootstrap.kpi.cash_in_hand || 0), note: '' });

  // Bank & Bank-to-Bank Transfer
  const [bankForm, setBankForm] = useState({ bank_name: '', branch_name: '', account_name: '', account_type: 'চলতি হিসাব', account_no: '', opening_balance: '0' });
  const [bankTxForm, setBankTxForm] = useState({ bank_account_id: '', tx_type: 'deposit', amount: '', reference_no: '', note: '' });
  const [bankTrfForm, setBankTrfForm] = useState({ from_bank_id: '', to_bank_id: '', amount: '' });
  const [dateFilter, setDateFilter] = useState('');

  // External Loans / Karj
  const [extForm, setExtForm] = useState({ party_name: '', party_phone: '', category: route.includes('karj') ? 'karj' : 'borrow', principal_amount: '', profit_amount: '0', note: '' });

  // Staff
  const [desForm, setDesForm] = useState({ cid: '', name_bn: '', description: '' });
  const [staffForm, setStaffForm] = useState({ full_name: '', username: '', password: '123456', role: 'field_officer', designation: 'মাঠকর্মী', phone: '', email: '', branch_id: String(bootstrap.branches[0]?.id || 1), nid: '', salary: '20000' });
  const [permUserId, setPermUserId] = useState('');
  const [permMap, setPermMap] = useState<Record<string, boolean>>({});
  const [permWindow, setPermWindow] = useState('60');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [idCardStaff, setIdCardStaff] = useState<any | null>(null);

  // SMS / Email
  const [notifForm, setNotifForm] = useState({ channel: 'sms', recipient: '', message: '' });

  // Office Notice / Meeting
  const [officeForm, setOfficeForm] = useState({ record_type: 'notice', title: '', body: '', published_public: true, meeting_date: new Date().toISOString().slice(0, 10), attendees: '', decisions: '' });

  // Society Settings
  const [settingsForm, setSettingsForm] = useState<Record<string, unknown>>(bootstrap.settings);

  // Support ticket
  const [ticketForm, setTicketForm] = useState({ subject: '', message: '', priority: 'medium' });

  const entity = route.startsWith('expenses')
    ? 'expenses'
    : route.startsWith('bank')
      ? 'bank'
      : route.startsWith('external_loans')
        ? 'external_loans'
        : route.startsWith('reports')
          ? 'reports'
          : route.startsWith('staff')
            ? 'staff'
            : route.startsWith('sms')
              ? 'sms'
              : route.startsWith('store')
                ? 'store'
                : route.startsWith('office')
                  ? 'office'
                  : route.startsWith('support')
                    ? 'support'
                    : 'settings';

  async function loadModule() {
    if (entity === 'settings' || route === 'billing') return;
    const res = await fetch(`/api/erp/data?entity=${entity}`);
    const json = await res.json();
    setData(json);
    if (entity === 'staff' && json.users?.length && !permUserId) {
      setPermUserId(String(json.users[0].id));
      setPermMap(json.users[0].permissions || {});
      setPermWindow(String(json.users[0].edit_window_minutes || 60));
    }
  }

  useEffect(() => {
    setSettingsForm(bootstrap.settings);
    loadModule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  // ================= 1. EXPENSES, VOUCHERS, JOURNAL & DAILY CASH CLOSING =================
  if (entity === 'expenses') {
    const heads = data.heads || [];
    const vouchers = data.vouchers || [];
    const journals = data.journals || [];
    const closings = data.closings || [];

    if (route === 'expenses/journal') {
      const sysClosing = Number(closingForm.opening_cash || 0) + Number(closingForm.total_cash_in || 0) - Number(closingForm.total_cash_out || 0);
      const variance = Number(closingForm.physical_cash || 0) - sysClosing;
      return (
        <div>
          <div className="pub-grid-2">
            <div className="erp-card">
              <div className="erp-card-head"><div className="erp-card-title">ডাবল-এন্ট্রি জার্নাল এন্ট্রি (Debit = Credit)</div></div>
              <form
                style={{ display: 'flex', flexDirection: 'column', gap: 11 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  await runErpAction('create_journal_entry', journalForm);
                  onNotify('জার্নাল এন্ট্রি সফলভাবে সংরক্ষিত হয়েছে!');
                  setJournalForm({ ...journalForm, amount: '', narration: '' });
                  await loadModule();
                }}
              >
                <div className="erp-field"><label>তারিখ</label><input type="date" className="input" value={journalForm.entry_date} onChange={(e) => setJournalForm({ ...journalForm, entry_date: e.target.value })} /></div>
                <div className="erp-field"><label>ডেবিট হিসাব (Debit Account)*</label><input className="input" required value={journalForm.debit_account} onChange={(e) => setJournalForm({ ...journalForm, debit_account: e.target.value })} /></div>
                <div className="erp-field"><label>ক্রেডিট হিসাব (Credit Account)*</label><input className="input" required value={journalForm.credit_account} onChange={(e) => setJournalForm({ ...journalForm, credit_account: e.target.value })} /></div>
                <div className="erp-field"><label>টাকার পরিমাণ*</label><input type="number" className="input" required min="1" value={journalForm.amount} onChange={(e) => setJournalForm({ ...journalForm, amount: e.target.value })} /></div>
                <div className="erp-field"><label>বিবরণ (Narration)</label><input className="input" value={journalForm.narration} onChange={(e) => setJournalForm({ ...journalForm, narration: e.target.value })} /></div>
                <button type="submit" className="btn btn-primary">জার্নাল পোস্টিং করুন</button>
              </form>
            </div>

            <div className="erp-card">
              <div className="erp-card-head"><div className="erp-card-title">দৈনিক ক্যাশ ক্লোজিং (Daily Cash Closing)</div></div>
              <form
                className="erp-form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  await runErpAction('create_cash_closing', closingForm);
                  onNotify('আজকের দৈনিক ক্যাশ ক্লোজিং সফলভাবে সম্পন্ন হয়েছে!');
                  await loadModule();
                }}
              >
                <div className="erp-field"><label>তারিখ</label><input type="date" className="input" value={closingForm.closing_date} onChange={(e) => setClosingForm({ ...closingForm, closing_date: e.target.value })} /></div>
                <div className="erp-field"><label>প্রারম্ভিক ক্যাশ</label><input type="number" className="input" value={closingForm.opening_cash} onChange={(e) => setClosingForm({ ...closingForm, opening_cash: e.target.value })} /></div>
                <div className="erp-field"><label>আজকের মোট ক্যাশ ইন</label><input type="number" className="input" value={closingForm.total_cash_in} onChange={(e) => setClosingForm({ ...closingForm, total_cash_in: e.target.value })} /></div>
                <div className="erp-field"><label>আজকের মোট ক্যাশ আউট</label><input type="number" className="input" value={closingForm.total_cash_out} onChange={(e) => setClosingForm({ ...closingForm, total_cash_out: e.target.value })} /></div>
                <div className="erp-field"><label>হাতে গণনাকৃত নগদ (Physical)</label><input type="number" className="input" value={closingForm.physical_cash} onChange={(e) => setClosingForm({ ...closingForm, physical_cash: e.target.value })} /></div>
                <div className="erp-field">
                  <label>সিস্টেম সমাপনী / পার্থক্য</label>
                  <div style={{ padding: '8px 10px', borderRadius: 9, background: variance === 0 ? '#dcfce7' : '#fee2e2', fontWeight: 700, fontSize: '0.84rem' }}>
                    {formatMoney(sysClosing, lang)} (পার্থক্য: {formatMoney(variance, lang)})
                  </div>
                </div>
                <div className="erp-field full"><button type="submit" className="btn btn-primary">দৈনিক ক্যাশ ক্লোজ করুন</button></div>
              </form>
            </div>
          </div>

          <div className="pub-grid-2">
            <div className="erp-card">
              <div className="erp-card-head"><div className="erp-card-title">জার্নাল লেজার ({journals.length})</div></div>
              <div className="erp-table-wrap">
                <table className="erp-table">
                  <thead><tr><th>নং</th><th>তারিখ</th><th>ডেবিট (Dr)</th><th>ক্রেডিট (Cr)</th><th>টাকা</th></tr></thead>
                  <tbody>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {journals.map((j: any) => (
                      <tr key={j.id}><td><strong>{j.entry_no}</strong></td><td>{formatDateBn(j.entry_date, lang)}</td><td>{j.debit_account}</td><td>{j.credit_account}</td><td><strong>{formatMoney(j.amount, lang)}</strong></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="erp-card">
              <div className="erp-card-head"><div className="erp-card-title">দৈনিক ক্যাশ ক্লোজিং হিস্ট্রি ({closings.length})</div></div>
              <div className="erp-table-wrap">
                <table className="erp-table">
                  <thead><tr><th>তারিখ</th><th>প্রারম্ভিক</th><th>ক্যাশ ইন</th><th>ক্যাশ আউট</th><th>সমাপনী</th><th>পার্থক্য</th></tr></thead>
                  <tbody>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {closings.map((c: any) => (
                      <tr key={c.id}><td>{formatDateBn(c.closing_date, lang)}</td><td>{formatMoney(c.opening_cash, lang)}</td><td style={{ color: '#047857' }}>{formatMoney(c.total_cash_in, lang)}</td><td style={{ color: '#dc2626' }}>{formatMoney(c.total_cash_out, lang)}</td><td><strong>{formatMoney(c.closing_cash, lang)}</strong></td><td>{formatMoney(c.variance, lang)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div>
        <div className="pub-grid-2">
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title"><Receipt size={18} /> নতুন আয় / ব্যয় / বেতন / প্রারম্ভিক ক্যাশ ভাউচার</div></div>
            <form
              className="erp-form-grid"
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await runErpAction('create_voucher', voucherForm);
                onNotify(`ভাউচার ${res.item.voucher_no} সফলভাবে সংরক্ষিত হয়েছে!`);
                onPrintReceipt({
                  title: `ক্যাশ ভাউচার (${voucherForm.voucher_type})`,
                  receiptNo: res.item.voucher_no,
                  date: new Date().toISOString().slice(0, 10),
                  memberName: voucherForm.recipient_name || 'সমিতি অফিস',
                  amount: Number(voucherForm.amount),
                  method: voucherForm.payment_method,
                  note: voucherForm.note,
                });
                setVoucherForm({ ...voucherForm, amount: '', recipient_name: '', note: '' });
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field">
                <label>ভাউচারের ধরন</label>
                <select className="select" value={voucherForm.voucher_type} onChange={(e) => setVoucherForm({ ...voucherForm, voucher_type: e.target.value })}>
                  <option value="expense">ব্যয় ভাউচার (Expense)</option>
                  <option value="income">অন্যান্য আয় (Income)</option>
                  <option value="salary">স্টাফ বেতন প্রদান (Salary)</option>
                  <option value="opening_cash">প্রারম্ভিক ক্যাশ জমা (Opening Cash)</option>
                </select>
              </div>
              <div className="erp-field">
                <label>খাত নির্বাচন</label>
                <select className="select" value={voucherForm.head_id} onChange={(e) => setVoucherForm({ ...voucherForm, head_id: e.target.value })}>
                  <option value="">— সাধারণ খাত —</option>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {heads.map((h: any) => <option key={h.id} value={h.id}>{h.name_bn} ({h.head_type})</option>)}
                </select>
              </div>
              <div className="erp-field"><label>টাকার পরিমাণ*</label><input type="number" className="input" required value={voucherForm.amount} onChange={(e) => setVoucherForm({ ...voucherForm, amount: e.target.value })} /></div>
              <div className="erp-field"><label>প্রাপক / প্রদানের নাম</label><input className="input" value={voucherForm.recipient_name} onChange={(e) => setVoucherForm({ ...voucherForm, recipient_name: e.target.value })} /></div>
              <div className="erp-field"><label>মাধ্যম</label><select className="select" value={voucherForm.payment_method} onChange={(e) => setVoucherForm({ ...voucherForm, payment_method: e.target.value })}><option>Cash</option><option>bKash</option><option>Bank Transfer</option></select></div>
              <div className="erp-field"><label>বিস্তারিত বিবরণ</label><input className="input" value={voucherForm.note} onChange={(e) => setVoucherForm({ ...voucherForm, note: e.target.value })} /></div>
              <div className="erp-field full"><button type="submit" className="btn btn-primary">ভাউচার সংরক্ষণ ও প্রিন্ট</button></div>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">নতুন আয়-ব্যয়ের খাত তৈরি</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 11, marginBottom: 16 }}
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('create_expense_head', headForm);
                onNotify('নতুন খাত তৈরি হয়েছে!');
                setHeadForm({ name_bn: '', head_type: 'expense' });
                await loadModule();
              }}
            >
              <div className="erp-field"><label>খাতের নাম*</label><input className="input" required value={headForm.name_bn} onChange={(e) => setHeadForm({ ...headForm, name_bn: e.target.value })} placeholder="যেমন: আপ্যায়ন খরচ" /></div>
              <div className="erp-field"><label>খাতের ধরন</label><select className="select" value={headForm.head_type} onChange={(e) => setHeadForm({ ...headForm, head_type: e.target.value })}><option value="expense">খরচের খাত</option><option value="income">আয়ের খাত</option></select></div>
              <button type="submit" className="btn btn-outline">খাত সংরক্ষণ</button>
            </form>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>খাতের নাম</th><th>ধরন</th><th>মোট টাকা</th></tr></thead>
                <tbody>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {heads.map((h: any) => (
                    <tr key={h.id}><td><strong>{h.name_bn}</strong></td><td><span className={`badge ${h.head_type === 'income' ? 'badge-green' : 'badge-amber'}`}>{h.head_type}</span></td><td>{formatMoney(h.total_amount, lang)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">সাম্প্রতিক ভাউচারসমূহ ({vouchers.length})</div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => exportToExcelCSV('vouchers', ['ভাউচার নং', 'তারিখ', 'খাত', 'ধরন', 'প্রাপক', 'টাকা'], vouchers.map((v: Record<string, string | number>) => [v.voucher_no, v.tx_date, v.head_name, v.voucher_type, v.recipient_name, v.amount]))}>
              <Download size={14} /> এক্সেল
            </button>
          </div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>ভাউচার নং</th><th>তারিখ</th><th>খাত</th><th>ধরন</th><th>প্রাপক</th><th>মাধ্যম</th><th>পরিমাণ</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {vouchers.map((v: any) => (
                  <tr key={v.id}>
                    <td><strong>{v.voucher_no}</strong></td>
                    <td>{formatDateBn(v.tx_date, lang)}</td>
                    <td>{v.head_name}</td>
                    <td><span className={`badge ${v.voucher_type === 'income' || v.voucher_type === 'opening_cash' ? 'badge-green' : 'badge-red'}`}>{v.voucher_type}</span></td>
                    <td>{v.recipient_name}</td>
                    <td>{v.payment_method}</td>
                    <td><strong>{formatMoney(v.amount, lang)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ================= 2. BANK ACCOUNTS, TRANSFER & RECONCILIATION =================
  if (entity === 'bank') {
    const accounts = data.accounts || [];
    const txs = data.transactions || [];
    const totalBank = accounts.reduce((a: number, b: { current_balance: number }) => a + Number(b.current_balance || 0), 0);
    return (
      <div>
        <div className="pub-grid-3">
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title"><Building2 size={18} /> নতুন ব্যাংক একাউন্ট</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('create_bank_account', bankForm);
                onNotify('ব্যাংক একাউন্ট সফলভাবে যুক্ত হয়েছে!');
                setBankForm({ bank_name: '', branch_name: '', account_name: '', account_type: 'চলতি হিসাব', account_no: '', opening_balance: '0' });
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <input className="input" required placeholder="ব্যাংকের নাম*" value={bankForm.bank_name} onChange={(e) => setBankForm({ ...bankForm, bank_name: e.target.value })} />
              <input className="input" placeholder="শাখার নাম" value={bankForm.branch_name} onChange={(e) => setBankForm({ ...bankForm, branch_name: e.target.value })} />
              <input className="input" required placeholder="একাউন্টের নাম*" value={bankForm.account_name} onChange={(e) => setBankForm({ ...bankForm, account_name: e.target.value })} />
              <input className="input" required placeholder="একাউন্ট নম্বর*" value={bankForm.account_no} onChange={(e) => setBankForm({ ...bankForm, account_no: e.target.value })} />
              <input type="number" className="input" placeholder="প্রারম্ভিক ব্যালেন্স" value={bankForm.opening_balance} onChange={(e) => setBankForm({ ...bankForm, opening_balance: e.target.value })} />
              <button type="submit" className="btn btn-primary">একাউন্ট সংরক্ষণ</button>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">ব্যাংক জমা / উত্তোলন</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('bank_transaction', bankTxForm);
                onNotify('ব্যাংক লেনদেন সফল!');
                setBankTxForm({ ...bankTxForm, amount: '', note: '' });
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <select className="select" required value={bankTxForm.bank_account_id} onChange={(e) => setBankTxForm({ ...bankTxForm, bank_account_id: e.target.value })}><option value="">— ব্যাংক একাউন্ট —</option>{accounts.map((a: { id: number; bank_name: string; account_no: string }) => <option key={a.id} value={a.id}>{a.bank_name} ({a.account_no})</option>)}</select>
              <select className="select" value={bankTxForm.tx_type} onChange={(e) => setBankTxForm({ ...bankTxForm, tx_type: e.target.value })}><option value="deposit">ব্যাংকে জমা (Deposit)</option><option value="withdraw">উত্তোলন (Withdraw)</option></select>
              <input type="number" className="input" required placeholder="টাকার পরিমাণ*" value={bankTxForm.amount} onChange={(e) => setBankTxForm({ ...bankTxForm, amount: e.target.value })} />
              <input className="input" placeholder="চেক / রেফারেন্স ও মন্তব্য" value={bankTxForm.note} onChange={(e) => setBankTxForm({ ...bankTxForm, note: e.target.value })} />
              <button type="submit" className="btn btn-primary">লেনদেন সংরক্ষণ</button>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">ব্যাংক-টু-ব্যাংক ট্রান্সফার</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await runErpAction('bank_transfer', bankTrfForm);
                  onNotify(`ব্যাংক ট্রান্সফার সফল! রেফ: ${res.referenceNo}`);
                  setBankTrfForm({ from_bank_id: '', to_bank_id: '', amount: '' });
                  await loadModule();
                  await onRefreshBootstrap();
                } catch (err) {
                  onNotify((err as Error).message, true);
                }
              }}
            >
              <select className="select" required value={bankTrfForm.from_bank_id} onChange={(e) => setBankTrfForm({ ...bankTrfForm, from_bank_id: e.target.value })}><option value="">— প্রেরক ব্যাংক —</option>{accounts.map((a: { id: number; bank_name: string; current_balance: number }) => <option key={a.id} value={a.id}>{a.bank_name} (৳{a.current_balance})</option>)}</select>
              <select className="select" required value={bankTrfForm.to_bank_id} onChange={(e) => setBankTrfForm({ ...bankTrfForm, to_bank_id: e.target.value })}><option value="">— প্রাপক ব্যাংক —</option>{accounts.map((a: { id: number; bank_name: string }) => <option key={a.id} value={a.id}>{a.bank_name}</option>)}</select>
              <input type="number" className="input" required min="1" placeholder="ট্রান্সফার টাকা*" value={bankTrfForm.amount} onChange={(e) => setBankTrfForm({ ...bankTrfForm, amount: e.target.value })} />
              <button type="submit" className="btn btn-blue">ব্যাংক ট্রান্সফার করুন</button>
            </form>
          </div>
        </div>

        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">সকল ব্যাংক একাউন্ট — মোট ব্যালেন্স: {formatMoney(totalBank, lang)}</div></div>
          <div className="erp-table-wrap" style={{ marginBottom: 18 }}>
            <table className="erp-table">
              <thead><tr><th>ব্যাংক ও শাখা</th><th>একাউন্টের নাম</th><th>একাউন্ট নং</th><th>ধরন</th><th>বর্তমান ব্যালেন্স</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {accounts.map((a: any) => (
                  <tr key={a.id}><td><strong>{a.bank_name}</strong> ({a.branch_name})</td><td>{a.account_name}</td><td>{a.account_no}</td><td>{a.account_type}</td><td><strong style={{ color: '#047857' }}>{formatMoney(a.current_balance, lang)}</strong></td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4 style={{ marginBottom: 8 }}>ব্যাংক লেনদেন ও রিকনসিলিয়েশন ({txs.length})</h4>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>তারিখ</th><th>ব্যাংক</th><th>ধরন</th><th>টাকা</th><th>রেফারেন্স</th><th>মন্তব্য</th><th>রিকনসিলিয়েশন</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {txs.map((t: any) => (
                  <tr key={t.id}>
                    <td>{formatDateBn(t.tx_date, lang)}</td>
                    <td>{t.bank_name}</td>
                    <td><span className={`badge ${t.tx_type === 'deposit' ? 'badge-green' : 'badge-red'}`}>{t.tx_type}</span></td>
                    <td><strong>{formatMoney(t.amount, lang)}</strong></td>
                    <td>{t.reference_no}</td>
                    <td>{t.note}</td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${t.reconciled ? 'btn-primary' : 'btn-outline'}`}
                        onClick={async () => {
                          await runErpAction('toggle_bank_reconcile', { id: t.id });
                          onNotify('ব্যাংক রিকনসিলিয়েশন স্ট্যাটাস আপডেট হয়েছে');
                          await loadModule();
                        }}
                      >
                        {t.reconciled ? '✓ রিকনসাইল্ড' : 'যাচাই করুন'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ================= 3. EXTERNAL LOANS & KARJ =================
  if (entity === 'external_loans') {
    const items = data.items || [];
    return (
      <div className="erp-card">
        <div className="erp-card-head"><div className="erp-card-title"><Repeat size={18} /> বহিরাগত ঋণ গ্রহণ ও কর্জ-ই-হাসানা ব্যবস্থাপনা</div></div>
        <form
          className="erp-form-grid-3"
          style={{ marginBottom: 18 }}
          onSubmit={async (e) => {
            e.preventDefault();
            await runErpAction('create_external_loan', extForm);
            onNotify('এন্ট্রি সফলভাবে সংরক্ষিত হয়েছে!');
            setExtForm({ ...extForm, party_name: '', principal_amount: '' });
            await loadModule();
          }}
        >
          <div className="erp-field"><label>ধরন</label><select className="select" value={extForm.category} onChange={(e) => setExtForm({ ...extForm, category: e.target.value })}><option value="borrow">ঋণ গ্রহণ (External Borrow)</option><option value="karj">কর্জ-ই-হাসানা (সুদমুক্ত)</option></select></div>
          <div className="erp-field"><label>ঋণদাতা / গ্রহীতার নাম*</label><input className="input" required value={extForm.party_name} onChange={(e) => setExtForm({ ...extForm, party_name: e.target.value })} /></div>
          <div className="erp-field"><label>মোবাইল</label><input className="input" value={extForm.party_phone} onChange={(e) => setExtForm({ ...extForm, party_phone: e.target.value })} /></div>
          <div className="erp-field"><label>মূল টাকা*</label><input type="number" className="input" required value={extForm.principal_amount} onChange={(e) => setExtForm({ ...extForm, principal_amount: e.target.value })} /></div>
          <div className="erp-field"><label>মুনাফা/সার্ভিস চার্জ</label><input type="number" className="input" value={extForm.profit_amount} onChange={(e) => setExtForm({ ...extForm, profit_amount: e.target.value })} /></div>
          <div className="erp-field" style={{ display: 'flex', alignItems: 'flex-end' }}><button type="submit" className="btn btn-primary" style={{ width: '100%' }}>সংরক্ষণ</button></div>
        </form>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>ধরন</th><th>নাম</th><th>মোবাইল</th><th>মূল টাকা</th><th>পরিশোধিত</th><th>বকেয়া</th><th>অ্যাকশন</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {items.map((it: any) => (
                <tr key={it.id}>
                  <td><span className={`badge ${it.category === 'borrow' ? 'badge-blue' : 'badge-amber'}`}>{it.category === 'borrow' ? 'ঋণ গ্রহণ' : 'কর্জ-ই-হাসানা'}</span></td>
                  <td><strong>{it.party_name}</strong></td>
                  <td>{it.party_phone}</td>
                  <td>{formatMoney(it.principal_amount, lang)}</td>
                  <td style={{ color: '#047857' }}>{formatMoney(it.paid_amount, lang)}</td>
                  <td style={{ color: '#dc2626', fontWeight: 700 }}>{formatMoney(Math.max(0, Number(it.principal_amount) + Number(it.profit_amount) - Number(it.paid_amount)), lang)}</td>
                  <td>
                    <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await runErpAction('repay_external_loan', { id: it.id, amount: 10000 }); onNotify('৳১০,০০০ পরিশোধ রেকর্ড হয়েছে!'); await loadModule(); }}>
                      +৳১০,০০০ পরিশোধ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ================= 4. ALL REPORTS, CASHBOOK, BANKBOOK & TRIAL BALANCE =================
  if (entity === 'reports') {
    const s = data.summary || {};

    if (route === 'reports/cashbook_bankbook') {
      const cashRows = [
        ...(data.dailySavings || []).map((x: { tx_date: string; receipt_no: string; member_name: string; tx_type: string; amount: number }) => ({
          date: x.tx_date, ref: x.receipt_no, desc: `সঞ্চয় (${x.tx_type}) — ${x.member_name}`,
          cashIn: x.tx_type === 'withdraw' ? 0 : Number(x.amount),
          cashOut: x.tx_type === 'withdraw' ? Number(x.amount) : 0,
        })),
        ...(data.dailyLoans || []).map((x: { paid_date: string; receipt_no: string; member_name: string; loan_no: string; amount: number }) => ({
          date: x.paid_date, ref: x.receipt_no, desc: `লোন কিস্তি (${x.loan_no}) — ${x.member_name}`,
          cashIn: Number(x.amount), cashOut: 0,
        })),
        ...(data.vouchers || []).map((v: { tx_date: string; voucher_no: string; head_name: string; voucher_type: string; amount: number }) => ({
          date: v.tx_date, ref: v.voucher_no, desc: `ভাউচার (${v.head_name})`,
          cashIn: v.voucher_type === 'income' || v.voucher_type === 'opening_cash' ? Number(v.amount) : 0,
          cashOut: v.voucher_type === 'expense' || v.voucher_type === 'salary' ? Number(v.amount) : 0,
        })),
      ].filter((r) => !dateFilter || String(r.date || '').startsWith(dateFilter));

      const trialRows = [
        { head: 'হাতে নগদ (Cash in Hand)', debit: Number(bootstrap.kpi.cash_in_hand || 0), credit: 0 },
        { head: 'ব্যাংক স্থিতি (Bank Accounts)', debit: Number(s.bank_balance || 0), credit: 0 },
        { head: 'ঋণ পোর্টফোলিও (Loan Receivable)', debit: Number(s.total_loan_due || 0), credit: 0 },
        { head: 'প্রকল্প বিনিয়োগ (Investments)', debit: Number(s.total_investments || 0), credit: 0 },
        { head: 'পরিচালনা ও বেতন ব্যয় (Expenses)', debit: Number(s.total_expenses || 0), credit: 0 },
        { head: 'সদস্য সঞ্চয় তহবিল (Savings Liability)', debit: 0, credit: Number(s.total_savings || 0) },
        { head: 'DPS ও FDR তহবিল (Term Deposits)', debit: 0, credit: Number(s.total_dps || 0) + Number(s.total_fdr || 0) },
        { head: 'শেয়ার মূলধন ও বীমা তহবিল (Equity)', debit: 0, credit: Number(s.total_shares || 0) + Number(s.insurance_balance || 0) },
        { head: 'বহিরাগত ঋণ ও কর্জ', debit: 0, credit: Number(s.ext_borrow_due || 0) },
        { head: 'মুনাফা ও বিবিধ আয় (Revenue)', debit: 0, credit: Number(s.projected_loan_profit || 0) + Number(s.other_income || 0) },
      ];
      const totDr = trialRows.reduce((a, r) => a + r.debit, 0);
      const totCr = trialRows.reduce((a, r) => a + r.credit, 0);
      const diff = totDr - totCr;
      if (Math.abs(diff) > 0.01) {
        trialRows.push({
          head: 'সংরক্ষিত তহবিল / সমন্বয় ব্যালেন্স (Reserve Equity)',
          debit: diff < 0 ? Math.abs(diff) : 0,
          credit: diff > 0 ? diff : 0,
        });
      }
      const balancedTotal = Math.max(totDr, totCr);

      return (
        <div>
          <div className="erp-card">
            <div className="erp-card-head">
              <div className="erp-card-title">ট্রায়াল ব্যালেন্স (Trial Balance — Debit = Credit)</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="date" className="input" style={{ width: 170 }} value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
                <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
              </div>
            </div>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>হিসাবের খাত (Account Head)</th><th>ডেবিট (Debit)</th><th>ক্রেডিট (Credit)</th></tr></thead>
                <tbody>
                  {trialRows.map((r, i) => (
                    <tr key={i}>
                      <td><strong>{r.head}</strong></td>
                      <td>{r.debit > 0 ? formatMoney(r.debit, lang) : '—'}</td>
                      <td>{r.credit > 0 ? formatMoney(r.credit, lang) : '—'}</td>
                    </tr>
                  ))}
                  <tr style={{ background: '#ecfdf5', fontWeight: 800 }}>
                    <td>সর্বমোট (Balanced Trial Balance)</td>
                    <td style={{ color: '#047857' }}>{formatMoney(balancedTotal, lang)}</td>
                    <td style={{ color: '#047857' }}>{formatMoney(balancedTotal, lang)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="pub-grid-2">
            <div className="erp-card">
              <div className="erp-card-head"><div className="erp-card-title">ক্যাশবুক (Cashbook — {cashRows.length} এন্ট্রি)</div></div>
              <div className="erp-table-wrap" style={{ maxHeight: 360 }}>
                <table className="erp-table">
                  <thead><tr><th>তারিখ</th><th>বিবরণ</th><th>জমা (In)</th><th>প্রদান (Out)</th></tr></thead>
                  <tbody>
                    {cashRows.slice(0, 40).map((c, idx) => (
                      <tr key={idx}><td>{formatDateBn(c.date, lang)}</td><td>{c.desc}</td><td style={{ color: '#047857' }}>{c.cashIn > 0 ? formatMoney(c.cashIn, lang) : '—'}</td><td style={{ color: '#dc2626' }}>{c.cashOut > 0 ? formatMoney(c.cashOut, lang) : '—'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="erp-card">
              <div className="erp-card-head"><div className="erp-card-title">ব্যাংকবুক (Bankbook — {(data.bankTxs || []).length} এন্ট্রি)</div></div>
              <div className="erp-table-wrap" style={{ maxHeight: 360 }}>
                <table className="erp-table">
                  <thead><tr><th>তারিখ</th><th>ব্যাংক</th><th>ধরন</th><th>টাকা</th></tr></thead>
                  <tbody>
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {(data.bankTxs || []).map((b: any) => (
                      <tr key={b.id}><td>{formatDateBn(b.tx_date, lang)}</td><td>{b.bank_name}</td><td><span className={`badge ${b.tx_type === 'deposit' ? 'badge-green' : 'badge-red'}`}>{b.tx_type}</span></td><td><strong>{formatMoney(b.amount, lang)}</strong></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      );
    }
    const totalAssets = Number(bootstrap.kpi.cash_in_hand || 0) + Number(s.bank_balance || 0) + Number(s.total_loan_due || 0) + Number(s.total_investments || 0);
    const totalLiabilities = Number(s.total_savings || 0) + Number(s.total_dps || 0) + Number(s.total_fdr || 0) + Number(s.total_shares || 0) + Number(s.insurance_balance || 0) + Number(s.ext_borrow_due || 0);
    const totalIncome = Number(s.projected_loan_profit || 0) + Number(s.other_income || 0) + Number(s.total_inv_collected || 0) * 0.15;
    const netProfit = totalIncome - Number(s.total_expenses || 0);

    return (
      <div>
        {/* Executive Summary */}
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title"><BarChart3 size={18} /> সমিতি সারসংক্ষেপ, একাউন্টস ও ব্যালেন্স শিট রিপোর্ট</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  exportToExcelCSV(
                    'member-balance-sheet',
                    ['সদস্য কোড', 'নাম', 'কেন্দ্র', 'সঞ্চয়', 'শেয়ার', 'DPS', 'FDR', 'ঋণ বকেয়া'],
                    (data.memberBalances || []).map((m: Record<string, string | number>) => [m.member_code, m.name_bn, m.center_name, m.savings_balance, m.share_balance, m.dps_total, m.fdr_total, m.loan_due])
                  )
                }
              >
                <Download size={14} /> এক্সেল ডাউনলোড
              </button>
            </div>
          </div>

          <div className="erp-kpi-grid">
            <div className="erp-kpi-card kpi-teal"><span>মোট সক্রিয় সদস্য</span><strong style={{ fontSize: '1.6rem' }}>{formatNumber(s.active_members, lang)} জন</strong></div>
            <div className="erp-kpi-card kpi-emerald"><span>মোট ডিপোজিট (সঞ্চয়+DPS+FDR)</span><strong style={{ fontSize: '1.25rem' }}>{formatMoney(Number(s.total_savings || 0) + Number(s.total_dps || 0) + Number(s.total_fdr || 0), lang)}</strong></div>
            <div className="erp-kpi-card kpi-indigo"><span>মোট ঋণ বিতরণ / বকেয়া</span><strong style={{ fontSize: '1.25rem' }}>{formatMoney(s.total_loan_due, lang)}</strong></div>
            <div className="erp-kpi-card kpi-coral"><span>নিট লাভ / উদ্বৃত্ত</span><strong style={{ fontSize: '1.25rem' }}>{formatMoney(netProfit, lang)}</strong></div>
          </div>

          {/* Financial Statements: Balance Sheet & Profit/Loss */}
          <div className="pub-grid-2" style={{ marginBottom: 18 }}>
            <div style={{ border: '1px solid #d5e6de', borderRadius: 12, padding: 16, background: '#f8fcfa' }}>
              <h4 style={{ color: '#064e3b', marginBottom: 10 }}>ব্যালেন্স শিট — সম্পদ (Assets)</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>হাতে নগদ (Cash in Hand)</span><strong>{formatMoney(bootstrap.kpi.cash_in_hand, lang)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>ব্যাংক স্থিতি (Bank Balance)</span><strong>{formatMoney(s.bank_balance, lang)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>সদস্যদের কাছে বকেয়া ঋণ</span><strong>{formatMoney(s.total_loan_due, lang)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>প্রকল্পে বিনিয়োগকৃত মূলধন</span><strong>{formatMoney(s.total_investments, lang)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #059669', paddingTop: 8, fontWeight: 800, color: '#047857' }}>
                  <span>মোট সম্পদ</span><span>{formatMoney(totalAssets, lang)}</span>
                </div>
              </div>
            </div>

            <div style={{ border: '1px solid #d5e6de', borderRadius: 12, padding: 16, background: '#f8fcfa' }}>
              <h4 style={{ color: '#1e3a8a', marginBottom: 10 }}>ব্যালেন্স শিট — দায় ও মূলধন (Liabilities & Equity)</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>সদস্যদের সাধারণ সঞ্চয়</span><strong>{formatMoney(s.total_savings, lang)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>DPS ও FDR তহবিল</span><strong>{formatMoney(Number(s.total_dps || 0) + Number(s.total_fdr || 0), lang)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>শেয়ার মূলধন ও বীমা তহবিল</span><strong>{formatMoney(Number(s.total_shares || 0) + Number(s.insurance_balance || 0), lang)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>বহিরাগত ঋণ বকেয়া</span><strong>{formatMoney(s.ext_borrow_due, lang)}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #2563eb', paddingTop: 8, fontWeight: 800, color: '#1d4ed8' }}>
                  <span>মোট দায় ও মূলধন</span><span>{formatMoney(totalLiabilities, lang)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Profit & Loss + Staff KPI */}
          {route === 'reports/staff_performance' ? (
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>স্টাফের নাম</th><th>পদবি</th><th>দায়িত্বপ্রাপ্ত সদস্য</th><th>সঞ্চয় আদায়</th><th>লোন কিস্তি আদায়</th><th>মোট কালেকশন</th></tr></thead>
                <tbody>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {(data.staffPerf || []).map((st: any) => (
                    <tr key={st.id}>
                      <td><strong>{st.full_name}</strong></td>
                      <td>{st.designation}</td>
                      <td>{formatNumber(st.assigned_members, lang)} জন</td>
                      <td>{formatMoney(st.savings_collected, lang)}</td>
                      <td>{formatMoney(st.loan_collected, lang)}</td>
                      <td><strong style={{ color: '#047857' }}>{formatMoney(Number(st.savings_collected) + Number(st.loan_collected), lang)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : route === 'reports/collection_due' ? (
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>লোন নং</th><th>সদস্য</th><th>মোবাইল</th><th>কেন্দ্র</th><th>বকেয়া টাকা</th><th>বকেয়া দিন (PAR)</th><th>লেট ফি</th></tr></thead>
                <tbody>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {(data.overdueLoans || []).map((l: any) => (
                    <tr key={l.id}>
                      <td><strong>{l.loan_no}</strong></td>
                      <td>{l.member_name} ({l.member_code})</td>
                      <td>{l.mobile}</td>
                      <td>{l.center_name}</td>
                      <td style={{ color: '#dc2626', fontWeight: 800 }}>{formatMoney(l.due_amount, lang)}</td>
                      <td><span className={`badge ${l.overdue_days > 60 ? 'badge-red' : l.overdue_days > 0 ? 'badge-amber' : 'badge-green'}`}>{l.overdue_days} দিন</span></td>
                      <td>{formatMoney(l.late_fee_due, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>সদস্য কোড</th><th>সদস্যের নাম</th><th>কেন্দ্র</th><th>সঞ্চয়</th><th>DPS</th><th>FDR</th><th>শেয়ার</th><th>বকেয়া ঋণ</th></tr></thead>
                <tbody>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {(data.memberBalances || []).map((m: any) => (
                    <tr key={m.id}>
                      <td><strong>{m.member_code}</strong></td>
                      <td>{m.name_bn}</td>
                      <td>{m.center_name || '—'}</td>
                      <td style={{ color: '#047857', fontWeight: 700 }}>{formatMoney(m.savings_balance, lang)}</td>
                      <td>{formatMoney(m.dps_total, lang)}</td>
                      <td>{formatMoney(m.fdr_total, lang)}</td>
                      <td>{formatMoney(m.share_balance, lang)}</td>
                      <td style={{ color: '#dc2626', fontWeight: 700 }}>{formatMoney(m.loan_due, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= 5. STAFF, DESIGNATIONS, PERMISSIONS, ATTENDANCE & ID CARD =================
  if (entity === 'staff') {
    const users = data.users || [];
    const designations = data.designations || [];
    const attendance = data.attendance || [];
    const permModules = [
      ['dashboard', 'ড্যাশবোর্ড'], ['centers', 'কেন্দ্র/শাখা'], ['members', 'সদস্য'], ['savings', 'সঞ্চয়'],
      ['loans', 'লোন'], ['dps', 'DPS'], ['fdr', 'FDR'], ['shares', 'শেয়ার'],
      ['investments', 'বিনিয়োগ'], ['insurance', 'বীমা'], ['expenses', 'জমা-খরচ'], ['bank', 'ব্যাংক'],
      ['external_loans', 'বহিরাগত ঋণ'], ['reports', 'রিপোর্ট'], ['staff', 'স্টাফ'], ['sms', 'SMS/ইমেইল'],
      ['store', 'স্টোর'], ['office', 'নোটিশ'], ['settings', 'সেটিংস'], ['cms', 'ওয়েবসাইট CMS'],
    ];

    if (route === 'staff/designations') {
      return (
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">স্টাফ পদবি তৈরি ও তালিকা</div></div>
          <form className="erp-form-grid-3" style={{ marginBottom: 16 }} onSubmit={async (e) => { e.preventDefault(); await runErpAction('create_designation', desForm); onNotify('নতুন পদবি তৈরি হয়েছে!'); setDesForm({ cid: '', name_bn: '', description: '' }); await loadModule(); }}>
            <div className="erp-field"><label>কোড (CID)</label><input className="input" value={desForm.cid} onChange={(e) => setDesForm({ ...desForm, cid: e.target.value })} placeholder="DES-06" /></div>
            <div className="erp-field"><label>পদবির নাম*</label><input className="input" required value={desForm.name_bn} onChange={(e) => setDesForm({ ...desForm, name_bn: e.target.value })} /></div>
            <div className="erp-field"><label>দায়িত্বের বিবরণ</label><input className="input" value={desForm.description} onChange={(e) => setDesForm({ ...desForm, description: e.target.value })} /></div>
            <div className="erp-field full"><button type="submit" className="btn btn-primary">পদবি সংরক্ষণ</button></div>
          </form>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>কোড</th><th>পদবির নাম</th><th>বিবরণ</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {designations.map((d: any) => <tr key={d.id}><td>{d.cid}</td><td><strong>{d.name_bn}</strong></td><td>{d.description}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (route === 'staff/permissions') {
      return (
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">স্টাফ রোল ও ২০-মডিউল পারমিশন ম্যাট্রিক্স</div></div>
          <div className="erp-form-grid" style={{ marginBottom: 16 }}>
            <div className="erp-field">
              <label>স্টাফ / ইউজার নির্বাচন করুন</label>
              <select
                className="select"
                value={permUserId}
                onChange={(e) => {
                  setPermUserId(e.target.value);
                  const u = users.find((x: { id: number }) => String(x.id) === e.target.value);
                  if (u) {
                    setPermMap(u.permissions || {});
                    setPermWindow(String(u.edit_window_minutes || 60));
                  }
                }}
              >
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {users.map((u: any) => <option key={u.id} value={u.id}>{u.full_name} ({u.username} — {u.designation})</option>)}
              </select>
            </div>
            <div className="erp-field">
              <label>লেনদেন এডিট সময়সীমা (মিনিট)</label>
              <select className="select" value={permWindow} onChange={(e) => setPermWindow(e.target.value)}>
                <option value="15">১৫ মিনিট</option>
                <option value="30">৩০ মিনিট</option>
                <option value="60">১ ঘণ্টা</option>
                <option value="360">৬ ঘণ্টা</option>
                <option value="720">১২ ঘণ্টা</option>
              </select>
            </div>
          </div>
          <div className="pub-grid-4" style={{ gap: 10, marginBottom: 16 }}>
            {permModules.map(([k, lbl]) => (
              <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', background: '#f8fcfa', borderRadius: 9, border: '1px solid #d5e6de', fontWeight: 600 }}>
                <input type="checkbox" checked={Boolean(permMap[k])} onChange={(e) => setPermMap({ ...permMap, [k]: e.target.checked })} />
                {lbl}
              </label>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              await runErpAction('update_staff_permissions', { user_id: permUserId, permissions: permMap, edit_window_minutes: Number(permWindow) });
              onNotify('স্টাফ পারমিশন সফলভাবে আপডেট হয়েছে!');
              await loadModule();
            }}
          >
            <Save size={15} /> পারমিশন সংরক্ষণ করুন
          </button>
        </div>
      );
    }

    return (
      <div>
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title"><UserCheck size={18} /> নতুন স্টাফ / ইউজার লগইন তৈরি</div></div>
          <form
            className="erp-form-grid-3"
            onSubmit={async (e) => {
              e.preventDefault();
              await runErpAction('create_staff', staffForm);
              onNotify('নতুন স্টাফ ও লগইন সফলভাবে তৈরি হয়েছে!');
              setStaffForm({ ...staffForm, full_name: '', username: '', phone: '' });
              await loadModule();
              await onRefreshBootstrap();
            }}
          >
            <div className="erp-field"><label>পূর্ণ নাম*</label><input className="input" required value={staffForm.full_name} onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} /></div>
            <div className="erp-field"><label>লগইন ইউজারনেম*</label><input className="input" required value={staffForm.username} onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })} /></div>
            <div className="erp-field"><label>পাসওয়ার্ড*</label><input className="input" required value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} /></div>
            <div className="erp-field"><label>পদবি</label><input className="input" value={staffForm.designation} onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })} /></div>
            <div className="erp-field"><label>মোবাইল</label><input className="input" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} /></div>
            <div className="erp-field"><label>মূল বেতন (টাকা)</label><input type="number" className="input" value={staffForm.salary} onChange={(e) => setStaffForm({ ...staffForm, salary: e.target.value })} /></div>
            <div className="erp-field full"><button type="submit" className="btn btn-primary">স্টাফ সংরক্ষণ করুন</button></div>
          </form>
        </div>

        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">স্টাফ তালিকা, আজকের উপস্থিতি ও আইডি কার্ড ({users.length})</div></div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>নাম ও ইউজারনেম</th><th>পদবি ও শাখা</th><th>মোবাইল</th><th>মূল বেতন</th><th>আজকের উপস্থিতি</th><th>আইডি কার্ড</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {users.map((u: any) => {
                  const att = attendance.find((a: { user_id: number }) => a.user_id === u.id);
                  return (
                    <tr key={u.id}>
                      <td><strong>{u.full_name}</strong><div style={{ fontSize: '0.76rem', color: '#64748b' }}>@{u.username}</div></td>
                      <td>{u.designation} · {u.branch_name}</td>
                      <td>{u.phone}</td>
                      <td>{formatMoney(u.salary, lang)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                          <span className={`badge ${att?.status === 'present' ? 'badge-green' : 'badge-amber'}`}>{att?.status || 'পেন্ডিং'}</span>
                          <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await runErpAction('mark_attendance', { user_id: u.id, status: 'present' }); onNotify(`${u.full_name} উপস্থিতি মার্ক হয়েছে`); await loadModule(); }}>
                            উপস্থিত
                          </button>
                        </div>
                      </td>
                      <td>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setIdCardStaff(u)}>
                          <BadgeCheck size={14} /> ID কার্ড
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {idCardStaff && (
          <div className="erp-modal-backdrop" onClick={() => setIdCardStaff(null)}>
            <div className="erp-modal" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ border: '2px solid #064e3b', borderRadius: 14, overflow: 'hidden', textAlign: 'center' }}>
                <div style={{ background: 'linear-gradient(135deg,#083c30,#059669)', color: '#fff', padding: 16 }}>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{bootstrap.settings.orgNameBn}</div>
                  <div style={{ fontSize: '0.75rem', color: '#a7f3d0' }}>স্টাফ পরিচয়পত্র (STAFF ID CARD)</div>
                </div>
                <div style={{ padding: 20 }}>
                  <div style={{ width: 68, height: 68, borderRadius: '50%', background: '#dcfce7', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontSize: '1.6rem', fontWeight: 800 }}>
                    {idCardStaff.full_name.charAt(0)}
                  </div>
                  <h3 style={{ fontWeight: 800 }}>{idCardStaff.full_name}</h3>
                  <div className="badge badge-green" style={{ margin: '6px 0 12px' }}>{idCardStaff.designation}</div>
                  <div style={{ fontSize: '0.84rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div><strong>ID:</strong> EMP-00{idCardStaff.id}</div>
                    <div><strong>শাখা:</strong> {idCardStaff.branch_name}</div>
                    <div><strong>মোবাইল:</strong> {idCardStaff.phone}</div>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'center' }} className="no-print">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setIdCardStaff(null)}>বন্ধ</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= 6. SMS & EMAIL GATEWAY =================
  if (entity === 'sms') {
    const logs = data.logs || [];
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title"><Bell size={18} /> SMS ও ইমেইল নোটিফিকেশন গেটওয়ে</div>
          <span className="badge badge-green">SMS ব্যালেন্স: {formatNumber(bootstrap.settings.smsBalance || 1640, lang)} টি</span>
        </div>
        <form
          className="erp-form-grid"
          style={{ marginBottom: 18 }}
          onSubmit={async (e) => {
            e.preventDefault();
            await runErpAction('send_notification', notifForm);
            onNotify('নোটিফিকেশন সফলভাবে প্রেরণ ও লগ করা হয়েছে!');
            setNotifForm({ ...notifForm, recipient: '', message: '' });
            await loadModule();
          }}
        >
          <div className="erp-field"><label>চ্যানেল</label><select className="select" value={notifForm.channel} onChange={(e) => setNotifForm({ ...notifForm, channel: e.target.value })}><option value="sms">SMS নোটিফিকেশন</option><option value="email">ইমেইল নোটিফিকেশন</option></select></div>
          <div className="erp-field"><label>প্রাপক (মোবাইল বা ইমেইল)*</label><input className="input" required value={notifForm.recipient} onChange={(e) => setNotifForm({ ...notifForm, recipient: e.target.value })} placeholder="017XXXXXXXX বা email@..." /></div>
          <div className="erp-field full"><label>মেসেজ*</label><textarea className="textarea" required value={notifForm.message} onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })} placeholder="বকেয়া কিস্তি বা লেনদেনের বার্তা লিখুন..." /></div>
          <div className="erp-field full"><button type="submit" className="btn btn-primary">পাঠান</button></div>
        </form>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>চ্যানেল</th><th>প্রাপক</th><th>বার্তা</th><th>অবস্থা</th><th>তারিখ</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {logs.map((l: any) => (
                <tr key={l.id}><td><span className="badge badge-blue">{l.channel.toUpperCase()}</span></td><td>{l.recipient}</td><td>{l.message}</td><td><span className="badge badge-green">{l.status}</span></td><td>{formatDateBn(l.created_at, lang)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ================= 7. STORE INVENTORY =================
  if (entity === 'store') {
    const items = data.items || [];
    return (
      <div className="erp-card">
        <div className="erp-card-head"><div className="erp-card-title"><Package size={18} /> স্টোর ব্যবস্থাপনা (পাসবই ও রেভিনিউ স্ট্যাম্প স্টক)</div></div>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>আইটেমের নাম</th><th>একক মূল্য</th><th>বর্তমান মজুদ</th><th>মোট বিক্রয়/ইস্যু</th><th>দ্রুত আপডেট</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {items.map((it: any) => (
                <tr key={it.id}>
                  <td><strong>{it.name_bn}</strong></td>
                  <td>{formatMoney(it.unit_price, lang)}</td>
                  <td><strong style={{ color: '#047857' }}>{formatNumber(it.stock_qty, lang)} পিস</strong></td>
                  <td>{formatNumber(it.sold_qty, lang)} পিস</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={async () => { await runErpAction('update_store_item', { id: it.id, add_stock: 20, sell_qty: 0 }); onNotify('+২০ স্টক যোগ হয়েছে'); await loadModule(); }}>+২০ স্টক</button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={async () => { await runErpAction('update_store_item', { id: it.id, add_stock: 0, sell_qty: 1 }); onNotify('১ পিস বিক্রয়/ইস্যু রেকর্ড হয়েছে'); await loadModule(); }}>-১ ইস্যু</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ================= 8. NOTICES & MEETINGS =================
  if (entity === 'office') {
    const items = data.items || [];
    return (
      <div className="erp-card">
        <div className="erp-card-head"><div className="erp-card-title"><Megaphone size={18} /> নোটিশ বোর্ড ও মিটিং রেজুলেশন</div></div>
        <form
          className="erp-form-grid"
          style={{ marginBottom: 18 }}
          onSubmit={async (e) => {
            e.preventDefault();
            await runErpAction('create_office_record', officeForm);
            onNotify(officeForm.published_public ? 'নোটিশ সংরক্ষিত হয়েছে ও পাবলিক ওয়েবসাইটে প্রকাশিত হয়েছে!' : 'রেকর্ড সংরক্ষিত হয়েছে!');
            setOfficeForm({ ...officeForm, title: '', body: '', decisions: '' });
            await loadModule();
          }}
        >
          <div className="erp-field"><label>ধরন</label><select className="select" value={officeForm.record_type} onChange={(e) => setOfficeForm({ ...officeForm, record_type: e.target.value })}><option value="notice">নোটিশ (Notice)</option><option value="meeting">মিটিং ও রেজুলেশন</option></select></div>
          <div className="erp-field"><label>তারিখ</label><input type="date" className="input" value={officeForm.meeting_date} onChange={(e) => setOfficeForm({ ...officeForm, meeting_date: e.target.value })} /></div>
          <div className="erp-field full"><label>শিরোনাম*</label><input className="input" required value={officeForm.title} onChange={(e) => setOfficeForm({ ...officeForm, title: e.target.value })} /></div>
          <div className="erp-field full"><label>বিস্তারিত বিবরণ / সিদ্ধান্ত</label><textarea className="textarea" value={officeForm.body} onChange={(e) => setOfficeForm({ ...officeForm, body: e.target.value })} /></div>
          <div className="erp-field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={officeForm.published_public} onChange={(e) => setOfficeForm({ ...officeForm, published_public: e.target.checked })} />
              এই নোটিশটি পাবলিক ওয়েবসাইটের নোটিশ বোর্ডে সরাসরি প্রকাশ করুন
            </label>
          </div>
          <div className="erp-field full"><button type="submit" className="btn btn-primary">প্রকাশ ও সংরক্ষণ করুন</button></div>
        </form>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>ধরন</th><th>শিরোনাম ও বিবরণ</th><th>পাবলিক সাইট</th><th>তারিখ</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {items.map((it: any) => (
                <tr key={it.id}>
                  <td><span className={`badge ${it.record_type === 'notice' ? 'badge-amber' : 'badge-blue'}`}>{it.record_type}</span></td>
                  <td><strong>{it.title}</strong><div style={{ fontSize: '0.82rem', color: '#475569' }}>{it.body}</div></td>
                  <td>{it.published_public ? <span className="badge badge-green">পাবলিক লাইভ</span> : <span className="badge badge-slate">অভ্যন্তরীণ</span>}</td>
                  <td>{formatDateBn(it.meeting_date, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ================= 9. BILLING & TENANT SUBSCRIPTION =================
  if (route === 'billing') {
    const t = bootstrap.tenant;
    const pct = Math.min(100, Math.round((bootstrap.kpi.total_members / Math.max(1, t.max_members)) * 100));
    return (
      <div className="erp-card">
        <div className="erp-card-head"><div className="erp-card-title"><CreditCard size={18} /> সাবস্ক্রিপশন ও বিলিং (Multi-Tenant Plan)</div></div>
        <div className="erp-hero-card" style={{ padding: 20 }}>
          <div>
            <span className="badge badge-amber">{t.plan_name} প্ল্যান (সক্রিয়)</span>
            <h3 style={{ marginTop: 8 }}>{t.name_bn} — ডেডিকেটেড লিংক: /app/{t.slug}/dashboard</h3>
            <p style={{ color: '#a7f3d0', fontSize: '0.88rem' }}>Neon PostgreSQL আইসোলেটেড টেন্যান্ট ডেটাবেজ + Vercel গ্লোবাল হোস্টিং সংযুক্ত</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 800, fontSize: '1.25rem', color: '#fbbf24' }}>
              সদস্য ব্যবহার: {formatNumber(bootstrap.kpi.total_members, lang)} / {formatNumber(t.max_members, lang)}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#d1fae5' }}>মেয়াদ: {formatDateBn(t.expires_at, lang)}</div>
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 6 }}>সদস্য কোটা ব্যবহার ({pct}%)</div>
          <div style={{ height: 12, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg,#059669,#10b981)' }} />
          </div>
        </div>
      </div>
    );
  }

  // ================= 10. SUPPORT & AUDIT LOG =================
  if (entity === 'support') {
    const tickets = data.tickets || [];
    const audit = data.audit || [];
    return (
      <div className="pub-grid-2">
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title"><LifeBuoy size={18} /> সাপোর্ট টিকিট তৈরি</div></div>
          <form style={{ display: 'flex', flexDirection: 'column', gap: 11, marginBottom: 16 }} onSubmit={async (e) => { e.preventDefault(); await runErpAction('create_ticket', ticketForm); onNotify('সাপোর্ট টিকিট জমা হয়েছে!'); setTicketForm({ subject: '', message: '', priority: 'medium' }); await loadModule(); }}>
            <div className="erp-field"><label>বিষয়*</label><input className="input" required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} /></div>
            <div className="erp-field"><label>বিবরণ</label><textarea className="textarea" value={ticketForm.message} onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} /></div>
            <button type="submit" className="btn btn-primary">টিকিট পাঠান</button>
          </form>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {tickets.map((t: any) => (
            <div key={t.id} style={{ padding: 10, borderRadius: 10, background: '#f8fcfa', border: '1px solid #d5e6de', marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><strong>{t.ticket_no}: {t.subject}</strong><span className="badge badge-amber">{t.status}</span></div>
              <div style={{ fontSize: '0.82rem', color: '#475569' }}>{t.message}</div>
            </div>
          ))}
        </div>

        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">সিস্টেম অডিট লগ ({audit.length})</div></div>
          <div className="erp-table-wrap" style={{ maxHeight: 420 }}>
            <table className="erp-table">
              <thead><tr><th>ইউজার</th><th>অ্যাকশন</th><th>মডিউল</th><th>বিস্তারিত</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {audit.map((a: any) => (
                  <tr key={a.id}><td><strong>{a.username}</strong></td><td>{a.action}</td><td><span className="badge badge-slate">{a.module}</span></td><td style={{ fontSize: '0.82rem' }}>{a.detail}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ================= 11. SETTINGS & RULES =================
  return (
    <div className="erp-card">
      <div className="erp-card-head">
        <div className="erp-card-title"><Settings size={18} /> সমিতি সেটিংস, থিম কাস্টমাইজেশন, নীতিমালা ও লেট ফি</div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={async () => {
            await runErpAction('save_settings', settingsForm);
            onNotify('সমিতির সেটিংস ও নীতিমালা সফলভাবে সংরক্ষিত হয়েছে!');
            await onRefreshBootstrap();
          }}
        >
          <Save size={15} /> সেটিংস সংরক্ষণ করুন
        </button>
      </div>
      <div className="erp-form-grid">
        <div className="erp-field"><label>সমিতির নাম (বাংলা)</label><input className="input" value={String(settingsForm.orgNameBn || '')} onChange={(e) => setSettingsForm({ ...settingsForm, orgNameBn: e.target.value })} /></div>
        <div className="erp-field"><label>সমিতির নাম (ইংরেজি)</label><input className="input" value={String(settingsForm.orgNameEn || '')} onChange={(e) => setSettingsForm({ ...settingsForm, orgNameEn: e.target.value })} /></div>
        <div className="erp-field"><label>রেজিস্ট্রেশন নম্বর</label><input className="input" value={String(settingsForm.regNo || '')} onChange={(e) => setSettingsForm({ ...settingsForm, regNo: e.target.value })} /></div>
        <div className="erp-field"><label>ফোন নম্বর</label><input className="input" value={String(settingsForm.phone || '')} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} /></div>
        <div className="erp-field"><label>প্যানেল প্রাইমারি কালার</label><input type="color" className="input" style={{ height: 42, padding: 4 }} value={String(settingsForm.brandPrimary || '#059669')} onChange={(e) => setSettingsForm({ ...settingsForm, brandPrimary: e.target.value })} /></div>
        <div className="erp-field"><label>সাইডবার ডিপ কালার</label><input type="color" className="input" style={{ height: 42, padding: 4 }} value={String(settingsForm.brandDeep || '#083c30')} onChange={(e) => setSettingsForm({ ...settingsForm, brandDeep: e.target.value })} /></div>
        <div className="erp-field">
          <label>সমিতির লোগো আপলোড</label>
          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} /> লোগো আপলোড
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.append('file', f);
                fd.append('category', 'logo');
                const res = await fetch('/api/media', { method: 'POST', body: fd });
                const j = await res.json();
                if (res.ok && j.item?.url) {
                  setSettingsForm({ ...settingsForm, logoUrl: j.item.url });
                  onNotify('সমিতির লোগো আপলোড হয়েছে — এখন সেভ করুন');
                }
              }}
            />
          </label>
        </div>
        <div className="erp-field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 22 }}>
            <input type="checkbox" checked={Boolean(settingsForm.transactionsEnabled)} onChange={(e) => setSettingsForm({ ...settingsForm, transactionsEnabled: e.target.checked })} />
            দৈনিক লেনদেন চালু রাখুন (Transaction ON/OFF Switch)
          </label>
        </div>
        <div className="erp-field"><label>লেট ফি গ্রেস পিরিয়ড (দিন)</label><input type="number" className="input" value={String(settingsForm.lateFeeGraceDays || 5)} onChange={(e) => setSettingsForm({ ...settingsForm, lateFeeGraceDays: Number(e.target.value) })} /></div>
        <div className="erp-field"><label>বিলম্ব জরিমানার হার (%)</label><input type="number" className="input" value={String(settingsForm.lateFeeRatePercent || 2)} onChange={(e) => setSettingsForm({ ...settingsForm, lateFeeRatePercent: Number(e.target.value) })} /></div>
        <div className="erp-field full"><label>সাধারণ নীতিমালা</label><textarea className="textarea" value={String(settingsForm.generalRules || '')} onChange={(e) => setSettingsForm({ ...settingsForm, generalRules: e.target.value })} /></div>
        <div className="erp-field full"><label>সঞ্চয় উত্তোলনের নিয়ম ও শর্ত</label><textarea className="textarea" value={String(settingsForm.savingsWithdrawRules || '')} onChange={(e) => setSettingsForm({ ...settingsForm, savingsWithdrawRules: e.target.value })} /></div>
        <div className="erp-field full"><label>ঋণ গ্রহণের শর্তাবলী</label><textarea className="textarea" value={String(settingsForm.loanRules || '')} onChange={(e) => setSettingsForm({ ...settingsForm, loanRules: e.target.value })} /></div>
      </div>
    </div>
  );
}
