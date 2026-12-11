'use client';

import React, { useEffect, useState } from 'react';
import {
  PiggyBank, HandCoins, Printer, Download, Calculator, CheckCircle2, XCircle,
  AlertTriangle, RefreshCw, FileSpreadsheet, Zap, Calendar, ArrowRightLeft,
} from 'lucide-react';
import { ModuleSharedProps, runErpAction } from './ErpTypes';
import { exportToExcelCSV, formatDateBn, formatMoney, formatNumber } from '@/lib/format';

export default function SavingsLoansModule(props: ModuleSharedProps) {
  const { route, lang, bootstrap, onNavigate, onNotify, onRefreshBootstrap, onPrintReceipt } = props;
  const isSavings = route.startsWith('savings');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [members, setMembers] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [savTxs, setSavTxs] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [savSchemes, setSavSchemes] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [loans, setLoans] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [repayments, setRepayments] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [loanTypes, setLoanTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Savings forms
  const [savForm, setSavForm] = useState({ tx_date: new Date().toISOString().slice(0, 10), member_id: '', amount: '', payment_method: 'Cash', note: '', send_sms: true });
  const [savSchemeForm, setSavSchemeForm] = useState({ name_bn: '', frequency: 'monthly', min_deposit: '500', profit_rate: '7' });
  const [savTrfForm, setSavTrfForm] = useState({ from_member_id: '', to_member_id: '', amount: '' });
  const [closeMemberId, setCloseMemberId] = useState('');
  const [calcAmt, setCalcAmt] = useState('100000');
  const [calcRate, setCalcRate] = useState('8');
  const [profitRate, setProfitRate] = useState('6');

  // Loan disburse / apply form
  const [loanForm, setLoanForm] = useState({
    disburse_date: new Date().toISOString().slice(0, 10),
    member_id: '',
    loan_type_id: String(bootstrap.loanTypes[0]?.id || ''),
    loan_type_name: bootstrap.loanTypes[0]?.name_bn || 'ক্ষুদ্র ব্যবসা লোন',
    principal_amount: '50000',
    profit_rate: '12',
    profit_type: 'percent',
    frequency: 'monthly',
    total_installments: '12',
    guarantor_name: '',
    guarantor_mobile: '',
    guarantor_father: '',
    guarantor_nid: '',
    guarantor_photo_url: '',
    guarantor_nid_photo_url: '',
    stamp_100: '1',
    stamp_50: '1',
    stamp_20: '0',
    note: '',
    direct_disburse: true,
  });

  // Smart Loan Collection & Schedule Modal
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [colAmt, setColAmt] = useState('');
  const [colLateFee, setColLateFee] = useState('0');
  const [colSavingsAmt, setColSavingsAmt] = useState('0');
  const [colMethod, setColMethod] = useState('Cash');
  const [colNote, setColNote] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [scheduleLoan, setScheduleLoan] = useState<any | null>(null);

  // Loan Type form
  const [ltForm, setLtForm] = useState({ name_bn: '', interest_rate: '12', default_installments: '12', frequency: 'monthly', late_fee_rate: '2', max_amount: '300000' });

  // Loan filters
  const [statusTab, setStatusTab] = useState<'active' | 'pending' | 'overdue' | 'closed' | 'all'>('all');
  const [search, setSearch] = useState('');

  // Bulk collection sheet state
  const [sheetCenter, setSheetCenter] = useState('all');
  const [bulkInputs, setBulkInputs] = useState<Record<number, { sav: string; ln: string; loan_id?: number }>>({});

  async function loadData() {
    setLoading(true);
    try {
      const [sRes, lRes] = await Promise.all([
        fetch('/api/erp/data?entity=savings'),
        fetch('/api/erp/data?entity=loans'),
      ]);
      const sJson = await sRes.json();
      const lJson = await lRes.json();
      setMembers(sJson.members || []);
      setSavTxs(sJson.transactions || []);
      setSavSchemes(sJson.schemes || []);
      setLoans(lJson.loans || []);
      setRepayments(lJson.repayments || []);
      setLoanTypes(lJson.types || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [route]);

  const selectedMember = members.find((m) => String(m.id) === savForm.member_id);
  const activeLoans = loans.filter((l) => l.status === 'active' || l.status === 'overdue');
  const selectedLoan = loans.find((l) => String(l.id) === selectedLoanId);

  // ================= SAVINGS SECTION =================
  if (isSavings) {
    if (route === 'savings/schemes') {
      return (
        <div>
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title"><PiggyBank size={18} /> নতুন সঞ্চয় স্কিম তৈরি</div></div>
            <form
              className="erp-form-grid-3"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await runErpAction('create_savings_scheme', savSchemeForm);
                  onNotify('নতুন সঞ্চয় স্কিম তৈরি হয়েছে!');
                  setSavSchemeForm({ name_bn: '', frequency: 'monthly', min_deposit: '500', profit_rate: '7' });
                  await loadData();
                  await onRefreshBootstrap();
                } catch (err) {
                  onNotify((err as Error).message, true);
                }
              }}
            >
              <div className="erp-field"><label>স্কিমের নাম*</label><input className="input" required value={savSchemeForm.name_bn} onChange={(e) => setSavSchemeForm({ ...savSchemeForm, name_bn: e.target.value })} placeholder="যেমন: দৈনিক ক্ষুদ্র সঞ্চয়" /></div>
              <div className="erp-field">
                <label>জমার ধরন</label>
                <select className="select" value={savSchemeForm.frequency} onChange={(e) => setSavSchemeForm({ ...savSchemeForm, frequency: e.target.value })}>
                  <option value="daily">দৈনিক</option>
                  <option value="weekly">সাপ্তাহিক</option>
                  <option value="monthly">মাসিক</option>
                </select>
              </div>
              <div className="erp-field"><label>সর্বনিম্ন জমা (টাকা)</label><input type="number" className="input" value={savSchemeForm.min_deposit} onChange={(e) => setSavSchemeForm({ ...savSchemeForm, min_deposit: e.target.value })} /></div>
              <div className="erp-field"><label>বার্ষিক লভ্যাংশ (%)</label><input type="number" step="0.5" className="input" value={savSchemeForm.profit_rate} onChange={(e) => setSavSchemeForm({ ...savSchemeForm, profit_rate: e.target.value })} /></div>
              <div className="erp-field" style={{ display: 'flex', alignItems: 'flex-end' }}><button type="submit" className="btn btn-primary" style={{ width: '100%' }}>স্কিম সংরক্ষণ</button></div>
            </form>
          </div>
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">সকল সঞ্চয় স্কিম ({savSchemes.length})</div></div>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>স্কিমের নাম</th><th>জমার ধরন</th><th>সর্বনিম্ন জমা</th><th>লভ্যাংশ হার</th><th>অবস্থা</th></tr></thead>
                <tbody>
                  {savSchemes.map((sc) => (
                    <tr key={sc.id}><td><strong>{sc.name_bn}</strong></td><td><span className="badge badge-blue">{sc.frequency}</span></td><td>{formatMoney(sc.min_deposit, lang)}</td><td>{sc.profit_rate}%</td><td><span className="badge badge-green">সক্রিয়</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    if (route === 'savings/transfer') {
      return (
        <div className="pub-grid-2">
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title"><ArrowRightLeft size={18} /> সঞ্চয় ট্রান্সফার (সদস্য → সদস্য)</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await runErpAction('savings_transfer', savTrfForm);
                  onNotify(`সঞ্চয় ট্রান্সফার সফল! রসিদ নং: ${res.receiptNo}`);
                  setSavTrfForm({ from_member_id: '', to_member_id: '', amount: '' });
                  await loadData();
                  await onRefreshBootstrap();
                } catch (err) {
                  onNotify((err as Error).message, true);
                }
              }}
            >
              <div className="erp-field"><label>প্রেরক সদস্য (যার হিসাব থেকে যাবে)*</label><select className="select" required value={savTrfForm.from_member_id} onChange={(e) => setSavTrfForm({ ...savTrfForm, from_member_id: e.target.value })}><option value="">— নির্বাচন —</option>{members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn} (৳{m.savings_balance})</option>)}</select></div>
              <div className="erp-field"><label>প্রাপক সদস্য (যার হিসাবে জমা হবে)*</label><select className="select" required value={savTrfForm.to_member_id} onChange={(e) => setSavTrfForm({ ...savTrfForm, to_member_id: e.target.value })}><option value="">— নির্বাচন —</option>{members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn}</option>)}</select></div>
              <div className="erp-field"><label>ট্রান্সফার পরিমাণ (টাকা)*</label><input type="number" className="input" required min="1" value={savTrfForm.amount} onChange={(e) => setSavTrfForm({ ...savTrfForm, amount: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary">সঞ্চয় ট্রান্সফার সম্পন্ন করুন</button>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">সঞ্চয় হিসাব চূড়ান্ত বন্ধ (Account Closing)</div></div>
            <p style={{ fontSize: '0.86rem', color: '#475569', marginBottom: 14 }}>
              হিসাব বন্ধ করলে সদস্যের সম্পূর্ণ অবশিষ্ট সঞ্চয় ব্যালেন্স চূড়ান্ত উত্তোলন ভাউচার হিসেবে পরিশোধ হবে এবং সঞ্চয় হিসাব ক্লোজড হিসেবে চিহ্নিত হবে।
            </p>
            <div className="erp-field" style={{ marginBottom: 12 }}>
              <label>সদস্য নির্বাচন*</label>
              <select className="select" value={closeMemberId} onChange={(e) => setCloseMemberId(e.target.value)}>
                <option value="">— নির্বাচন —</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn} (স্থিতি: ৳{m.savings_balance})</option>)}
              </select>
            </div>
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                if (!closeMemberId) return;
                try {
                  const res = await runErpAction('close_savings_account', { member_id: closeMemberId });
                  onNotify(`সঞ্চয় হিসাব বন্ধ হয়েছে! পরিশোধিত: ${formatMoney(res.paidAmount, lang)}`);
                  onPrintReceipt({
                    title: 'সঞ্চয় হিসাব চূড়ান্ত বন্ধ ভাউচার',
                    receiptNo: res.receiptNo,
                    date: new Date().toISOString().slice(0, 10),
                    memberName: res.memberName,
                    amount: Number(res.paidAmount),
                    method: 'Cash',
                    note: 'চূড়ান্ত সঞ্চয় স্থিতি পরিশোধ ও হিসাব বন্ধ',
                  });
                  setCloseMemberId('');
                  await loadData();
                  await onRefreshBootstrap();
                } catch (err) {
                  onNotify((err as Error).message, true);
                }
              }}
            >
              সঞ্চয় হিসাব চূড়ান্ত বন্ধ ও রসিদ প্রিন্ট
            </button>
          </div>
        </div>
      );
    }

    if (route === 'savings/collection' || route === 'savings/withdraw') {
      const isWithdraw = route === 'savings/withdraw';
      return (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">
              <PiggyBank size={18} /> {isWithdraw ? 'সঞ্চয় উত্তোলন (Savings Withdrawal)' : 'সঞ্চয়ের কিস্তি কালেকশন (Savings Deposit)'}
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('savings/collections_list')}>
              সকল কালেকশন তালিকা
            </button>
          </div>

          <form
            className="erp-form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const res = await runErpAction('savings_transaction', {
                  ...savForm,
                  tx_type: isWithdraw ? 'withdraw' : 'deposit',
                });
                onNotify(`${isWithdraw ? 'সঞ্চয় উত্তোলন' : 'সঞ্চয় জমা'} সফল! রসিদ নং: ${res.receiptNo}`);
                onPrintReceipt({
                  title: isWithdraw ? 'সঞ্চয় উত্তোলন ভাউচার' : 'সঞ্চয় জমা রসিদ',
                  receiptNo: res.receiptNo,
                  date: savForm.tx_date,
                  memberName: res.memberName,
                  amount: Number(savForm.amount),
                  method: savForm.payment_method,
                  note: savForm.note,
                  extraLines: [{ label: 'বর্তমান সঞ্চয় স্থিতি', value: formatMoney(res.balanceAfter, lang) }],
                });
                setSavForm({ ...savForm, amount: '', note: '' });
                await loadData();
                await onRefreshBootstrap();
              } catch (err) {
                onNotify((err as Error).message, true);
              }
            }}
          >
            <div className="erp-field"><label>তারিখ*</label><input type="date" className="input" required value={savForm.tx_date} onChange={(e) => setSavForm({ ...savForm, tx_date: e.target.value })} /></div>
            <div className="erp-field">
              <label>সদস্য নির্বাচন*</label>
              <select className="select" required value={savForm.member_id} onChange={(e) => setSavForm({ ...savForm, member_id: e.target.value })}>
                <option value="">— সদস্য নির্বাচন করুন —</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.member_code} — {m.name_bn} ({m.mobile})
                  </option>
                ))}
              </select>
            </div>
            <div className="erp-field">
              <label>বর্তমান সঞ্চয় স্থিতি</label>
              <input className="input" readOnly value={selectedMember ? formatMoney(selectedMember.savings_balance, lang) : 'সদস্য সিলেক্ট করুন'} style={{ background: '#f1f5f9', fontWeight: 700 }} />
            </div>
            <div className="erp-field">
              <label>{isWithdraw ? 'উত্তোলনের পরিমাণ (টাকা)*' : 'সঞ্চয় জমার পরিমাণ (টাকা)*'}</label>
              <input type="number" className="input" required min="1" value={savForm.amount} onChange={(e) => setSavForm({ ...savForm, amount: e.target.value })} />
            </div>
            <div className="erp-field">
              <label>পেমেন্ট মাধ্যম</label>
              <select className="select" value={savForm.payment_method} onChange={(e) => setSavForm({ ...savForm, payment_method: e.target.value })}>
                {['Cash', 'bKash', 'Nagad', 'Bank Transfer'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="erp-field"><label>বর্ণনা / মন্তব্য</label><input className="input" value={savForm.note} onChange={(e) => setSavForm({ ...savForm, note: e.target.value })} placeholder="যেমন: নিয়মিত মাসিক সঞ্চয়" /></div>
            <div className="erp-field full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={savForm.send_sms} onChange={(e) => setSavForm({ ...savForm, send_sms: e.target.checked })} />
                সদস্যের মোবাইলে অটোমেটিক SMS কনফার্মেশন পাঠান
              </label>
            </div>
            <div className="erp-field full">
              <button type="submit" className={isWithdraw ? 'btn btn-danger' : 'btn btn-primary'}>
                {isWithdraw ? 'উত্তোলন নিশ্চিত ও ভাউচার প্রিন্ট' : 'সঞ্চয় জমা সংরক্ষণ ও রসিদ প্রিন্ট'}
              </button>
            </div>
          </form>
        </div>
      );
    }

    if (route === 'savings/calculator') {
      const principal = Number(calcAmt || 0);
      const rate = Number(calcRate || 0);
      const annualProfit = (principal * rate) / 100;
      return (
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title"><Calculator size={18} /> সঞ্চয় লাভ ক্যালকুলেটর</div></div>
          <div className="erp-form-grid">
            <div className="erp-field"><label>মোট সঞ্চয় ব্যালেন্স (টাকা)</label><input type="number" className="input" value={calcAmt} onChange={(e) => setCalcAmt(e.target.value)} /></div>
            <div className="erp-field"><label>বার্ষিক লভ্যাংশের হার (%)</label><input type="number" className="input" value={calcRate} onChange={(e) => setCalcRate(e.target.value)} /></div>
          </div>
          <div className="pub-grid-3" style={{ marginTop: 18 }}>
            <div style={{ background: '#ecfdf5', padding: 16, borderRadius: 12 }}>
              <small>মাসিক সম্ভাব্য লভ্যাংশ</small>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#047857' }}>{formatMoney(annualProfit / 12, lang)}</div>
            </div>
            <div style={{ background: '#eff6ff', padding: 16, borderRadius: 12 }}>
              <small>বার্ষিক মোট লভ্যাংশ</small>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1d4ed8' }}>{formatMoney(annualProfit, lang)}</div>
            </div>
            <div style={{ background: '#fffbeb', padding: 16, borderRadius: 12 }}>
              <small>লভ্যাংশসহ মোট ব্যালেন্স</small>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#b45309' }}>{formatMoney(principal + annualProfit, lang)}</div>
            </div>
          </div>
        </div>
      );
    }

    if (route === 'savings/set_profit') {
      return (
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">সকল সক্রিয় সঞ্চয়কারীর মাঝে লভ্যাংশ বণ্টন</div></div>
          <p style={{ color: '#475569', marginBottom: 14 }}>
            নির্ধারিত শতকরা (%) হারে সকল সক্রিয় সদস্যের বর্তমান সঞ্চয় ব্যালেন্সে স্বয়ংক্রিয়ভাবে লভ্যাংশ যোগ হবে এবং লেজারে লিপিবদ্ধ হবে।
          </p>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="erp-field" style={{ minWidth: 220 }}>
              <label>লভ্যাংশের হার (%)</label>
              <input type="number" step="0.5" className="input" value={profitRate} onChange={(e) => setProfitRate(e.target.value)} />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                try {
                  const res = await runErpAction('distribute_savings_profit', { rate: Number(profitRate) });
                  onNotify(`${res.count} জন সদস্যের মাঝে মোট ${formatMoney(res.totalDistributed, lang)} লভ্যাংশ বণ্টন সম্পন্ন!`);
                  await loadData();
                  await onRefreshBootstrap();
                } catch (err) {
                  onNotify((err as Error).message, true);
                }
              }}
            >
              সকল সদস্যকে লভ্যাংশ প্রদান করুন
            </button>
          </div>
        </div>
      );
    }

    if (route === 'savings/collections_list') {
      return (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">সকল সঞ্চয় ও ফি লেনদেন তালিকা ({formatNumber(savTxs.length, lang)})</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('savings/collection')}>+ সঞ্চয় জমা</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => exportToExcelCSV('savings-transactions', ['রসিদ', 'তারিখ', 'সদস্য', 'ধরন', 'টাকা', 'মাধ্যম', 'কালেক্টর'], savTxs.map((t) => [t.receipt_no, t.tx_date, t.member_name, t.tx_type, t.amount, t.payment_method, t.collected_by]))}>
                <Download size={14} /> এক্সেল
              </button>
            </div>
          </div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>রসিদ নং</th><th>তারিখ</th><th>সদস্য</th><th>ধরন</th><th>পরিমাণ</th><th>স্থিতি (পরে)</th><th>মাধ্যম</th><th>কালেক্টর</th></tr></thead>
              <tbody>
                {savTxs.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.receipt_no}</strong></td>
                    <td>{formatDateBn(t.tx_date, lang)}</td>
                    <td>{t.member_name} <small>({t.member_code})</small></td>
                    <td><span className={`badge ${t.tx_type === 'withdraw' ? 'badge-red' : 'badge-green'}`}>{t.tx_type}</span></td>
                    <td><strong>{formatMoney(t.amount, lang)}</strong></td>
                    <td>{formatMoney(t.balance_after, lang)}</td>
                    <td>{t.payment_method}</td>
                    <td>{t.collected_by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    // Default: savings/management
    const totalBal = members.reduce((acc, m) => acc + Number(m.savings_balance || 0), 0);
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title">সঞ্চয় ব্যবস্থাপনা — মোট স্থিতি: {formatMoney(totalBal, lang)}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('savings/collection')}>+ সঞ্চয় আদায়</button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onNavigate('savings/withdraw')}>- সঞ্চয় উত্তোলন</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
          </div>
        </div>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>#</th><th>সদস্য নম্বর</th><th>সঞ্চয়কারীর নাম</th><th>মোবাইল</th><th>কেন্দ্র</th><th>সঞ্চয় ব্যালেন্স</th><th>অ্যাকশন</th></tr></thead>
            <tbody>
              {members.map((m, i) => (
                <tr key={m.id}>
                  <td>{formatNumber(i + 1, lang)}</td>
                  <td><strong>{m.member_code}</strong></td>
                  <td>{m.name_bn}</td>
                  <td>{m.mobile}</td>
                  <td>{m.center_name || '—'}</td>
                  <td><strong style={{ color: '#047857' }}>{formatMoney(m.savings_balance, lang)}</strong></td>
                  <td>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => { setSavForm((f) => ({ ...f, member_id: String(m.id) })); onNavigate('savings/collection'); }}>
                      টাকা গ্রহণ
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

  // ================= LOANS & COLLECTIONS SECTION =================

  // 1. Loan Types
  if (route === 'loans/types') {
    return (
      <div>
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">নতুন লোনের ধরন / স্কিম তৈরি</div></div>
          <form
            className="erp-form-grid-3"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await runErpAction('create_loan_type', ltForm);
                onNotify('নতুন লোন স্কিম যুক্ত হয়েছে!');
                setLtForm({ name_bn: '', interest_rate: '12', default_installments: '12', frequency: 'monthly', late_fee_rate: '2', max_amount: '300000' });
                await loadData();
                await onRefreshBootstrap();
              } catch (err) {
                onNotify((err as Error).message, true);
              }
            }}
          >
            <div className="erp-field"><label>লোনের নাম*</label><input className="input" required value={ltForm.name_bn} onChange={(e) => setLtForm({ ...ltForm, name_bn: e.target.value })} placeholder="যেমন: এসএমই ব্যবসা লোন" /></div>
            <div className="erp-field"><label>লভ্যাংশ / সুদের হার (%)</label><input type="number" step="0.5" className="input" value={ltForm.interest_rate} onChange={(e) => setLtForm({ ...ltForm, interest_rate: e.target.value })} /></div>
            <div className="erp-field"><label>ডিফল্ট কিস্তি সংখ্যা</label><input type="number" className="input" value={ltForm.default_installments} onChange={(e) => setLtForm({ ...ltForm, default_installments: e.target.value })} /></div>
            <div className="erp-field">
              <label>কিস্তির ধরন</label>
              <select className="select" value={ltForm.frequency} onChange={(e) => setLtForm({ ...ltForm, frequency: e.target.value })}>
                <option value="monthly">মাসিক</option>
                <option value="weekly">সাপ্তাহিক</option>
                <option value="daily">দৈনিক</option>
                <option value="biweekly">পাক্ষিক</option>
              </select>
            </div>
            <div className="erp-field"><label>লেট ফি (%)</label><input type="number" step="0.5" className="input" value={ltForm.late_fee_rate} onChange={(e) => setLtForm({ ...ltForm, late_fee_rate: e.target.value })} /></div>
            <div className="erp-field"><label>সর্বোচ্চ ঋণ সীমা</label><input type="number" className="input" value={ltForm.max_amount} onChange={(e) => setLtForm({ ...ltForm, max_amount: e.target.value })} /></div>
            <div className="erp-field full"><button type="submit" className="btn btn-primary">লোন স্কিম সংরক্ষণ করুন</button></div>
          </form>
        </div>

        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">সকল লোনের ধরন ({formatNumber(loanTypes.length, lang)})</div></div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>নাম</th><th>মুনাফার হার</th><th>কিস্তি</th><th>কিস্তির ধরন</th><th>লেট ফি</th><th>সর্বোচ্চ সীমা</th></tr></thead>
              <tbody>
                {loanTypes.map((lt) => (
                  <tr key={lt.id}>
                    <td><strong>{lt.name_bn}</strong></td>
                    <td>{lt.interest_rate}%</td>
                    <td>{lt.default_installments} টি</td>
                    <td><span className="badge badge-blue">{lt.frequency}</span></td>
                    <td>{lt.late_fee_rate}%</td>
                    <td>{formatMoney(lt.max_amount, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 2. Loan Apply / Disburse
  if (route === 'loans/disburse') {
    const p = Number(loanForm.principal_amount || 0);
    const r = Number(loanForm.profit_rate || 0);
    const instCount = Math.max(1, Number(loanForm.total_installments || 1));
    const calcProfit = loanForm.profit_type === 'fixed' ? r : Math.round((p * r) / 100);
    const totalPay = p + calcProfit;
    const perInst = Math.round((totalPay / instCount) * 100) / 100;

    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title"><HandCoins size={18} /> নতুন লোন আবেদন ও বিতরণ (জামিনদার ও স্ট্যাম্পসহ)</div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('loans/management')}>লোন ব্যবস্থাপনা</button>
        </div>
        <form
          className="erp-form-grid-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await runErpAction('create_loan', loanForm);
              onNotify(`লোন ${res.item.loan_no} সফলভাবে ${loanForm.direct_disburse ? 'বিতরণ' : 'আবেদন'} হয়েছে!`);
              await loadData();
              await onRefreshBootstrap();
              onNavigate('loans/management');
            } catch (err) {
              onNotify((err as Error).message, true);
            }
          }}
        >
          <div className="erp-field"><label>বিতরণের তারিখ*</label><input type="date" className="input" required value={loanForm.disburse_date} onChange={(e) => setLoanForm({ ...loanForm, disburse_date: e.target.value })} /></div>
          <div className="erp-field">
            <label>সদস্য নির্বাচন*</label>
            <select className="select" required value={loanForm.member_id} onChange={(e) => setLoanForm({ ...loanForm, member_id: e.target.value })}>
              <option value="">— সদস্য নির্বাচন করুন —</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn} (সঞ্চয়: ৳{m.savings_balance})</option>)}
            </select>
          </div>
          <div className="erp-field">
            <label>লোনের ধরন*</label>
            <select
              className="select"
              value={loanForm.loan_type_id}
              onChange={(e) => {
                const lt = loanTypes.find((x) => String(x.id) === e.target.value);
                setLoanForm({
                  ...loanForm,
                  loan_type_id: e.target.value,
                  loan_type_name: lt?.name_bn || 'ক্ষুদ্র ব্যবসা লোন',
                  profit_rate: String(lt?.interest_rate || 12),
                  total_installments: String(lt?.default_installments || 12),
                  frequency: lt?.frequency || 'monthly',
                });
              }}
            >
              {loanTypes.map((lt) => <option key={lt.id} value={lt.id}>{lt.name_bn} ({lt.interest_rate}%)</option>)}
            </select>
          </div>
          <div className="erp-field"><label>মূল ঋণের পরিমাণ (টাকা)*</label><input type="number" className="input" required value={loanForm.principal_amount} onChange={(e) => setLoanForm({ ...loanForm, principal_amount: e.target.value })} /></div>
          <div className="erp-field">
            <label>লভ্যাংশ (% বা ফিক্সড টাকা)*</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input type="number" step="0.5" className="input" value={loanForm.profit_rate} onChange={(e) => setLoanForm({ ...loanForm, profit_rate: e.target.value })} />
              <select className="select" style={{ width: 95 }} value={loanForm.profit_type} onChange={(e) => setLoanForm({ ...loanForm, profit_type: e.target.value })}>
                <option value="percent">%</option>
                <option value="fixed">টাকা</option>
              </select>
            </div>
          </div>
          <div className="erp-field">
            <label>কিস্তির ধরন ও সংখ্যা*</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <select className="select" value={loanForm.frequency} onChange={(e) => setLoanForm({ ...loanForm, frequency: e.target.value })}>
                <option value="monthly">মাসিক</option>
                <option value="weekly">সাপ্তাহিক</option>
                <option value="daily">দৈনিক</option>
                <option value="biweekly">পাক্ষিক</option>
                <option value="onetime">এককালীন</option>
              </select>
              <input type="number" className="input" style={{ width: 80 }} value={loanForm.total_installments} onChange={(e) => setLoanForm({ ...loanForm, total_installments: e.target.value })} />
            </div>
          </div>

          {/* Live Calculated Summary */}
          <div className="erp-field full" style={{ background: '#ecfdf5', padding: 14, borderRadius: 12, border: '1px solid #a7f3d0', display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 12 }}>
            <div><small>মোট মুনাফা</small><div style={{ fontWeight: 800 }}>{formatMoney(calcProfit, lang)}</div></div>
            <div><small>মোট পরিশোধযোগ্য লোন</small><div style={{ fontWeight: 800, color: '#047857', fontSize: '1.1rem' }}>{formatMoney(totalPay, lang)}</div></div>
            <div><small>প্রতি কিস্তির পরিমাণ</small><div style={{ fontWeight: 800, color: '#1d4ed8', fontSize: '1.1rem' }}>{formatMoney(perInst, lang)}</div></div>
          </div>

          <div className="erp-field"><label>জামিনদারের নাম</label><input className="input" value={loanForm.guarantor_name} onChange={(e) => setLoanForm({ ...loanForm, guarantor_name: e.target.value })} /></div>
          <div className="erp-field"><label>জামিনদারের মোবাইল</label><input className="input" value={loanForm.guarantor_mobile} onChange={(e) => setLoanForm({ ...loanForm, guarantor_mobile: e.target.value })} /></div>
          <div className="erp-field"><label>জামিনদারের এনআইডি</label><input className="input" value={loanForm.guarantor_nid} onChange={(e) => setLoanForm({ ...loanForm, guarantor_nid: e.target.value })} /></div>
          <div className="erp-field">
            <label>জামিনদারের ছবি আপলোড</label>
            <input
              type="file"
              accept="image/*"
              className="input"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.append('file', f);
                fd.append('category', 'guarantor');
                const res = await fetch('/api/media', { method: 'POST', body: fd });
                const j = await res.json();
                if (res.ok && j.item?.url) {
                  setLoanForm((prev) => ({ ...prev, guarantor_photo_url: j.item.url }));
                  onNotify('জামিনদারের ছবি আপলোড হয়েছে!');
                }
              }}
            />
          </div>
          <div className="erp-field">
            <label>জামিনদারের NID ছবি আপলোড</label>
            <input
              type="file"
              accept="image/*"
              className="input"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fd = new FormData();
                fd.append('file', f);
                fd.append('category', 'guarantor_nid');
                const res = await fetch('/api/media', { method: 'POST', body: fd });
                const j = await res.json();
                if (res.ok && j.item?.url) {
                  setLoanForm((prev) => ({ ...prev, guarantor_nid_photo_url: j.item.url }));
                  onNotify('জামিনদারের NID আপলোড হয়েছে!');
                }
              }}
            />
          </div>
          <div className="erp-field"><label>মন্তব্য / শর্তাবলী</label><input className="input" value={loanForm.note} onChange={(e) => setLoanForm({ ...loanForm, note: e.target.value })} /></div>
          <div className="erp-field"><label>১০০ টাকার স্ট্যাম্প (সংখ্যা)</label><input type="number" className="input" value={loanForm.stamp_100} onChange={(e) => setLoanForm({ ...loanForm, stamp_100: e.target.value })} /></div>
          <div className="erp-field"><label>৫০ টাকার স্ট্যাম্প (সংখ্যা)</label><input type="number" className="input" value={loanForm.stamp_50} onChange={(e) => setLoanForm({ ...loanForm, stamp_50: e.target.value })} /></div>
          <div className="erp-field"><label>২০ টাকার স্ট্যাম্প (সংখ্যা)</label><input type="number" className="input" value={loanForm.stamp_20} onChange={(e) => setLoanForm({ ...loanForm, stamp_20: e.target.value })} /></div>
          <div className="erp-field full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={loanForm.direct_disburse} onChange={(e) => setLoanForm({ ...loanForm, direct_disburse: e.target.checked })} />
              সরাসরি অনুমোদন ও বিতরণ করুন (আনচেক করলে অ্যাপ্রুভাল কিউ-তে &quot;অপেক্ষমাণ&quot; হিসেবে থাকবে)
            </label>
          </div>
          <div className="erp-field full">
            <button type="submit" className="btn btn-primary">লোন সংরক্ষণ করুন</button>
          </div>
        </form>
      </div>
    );
  }

  // 3. Smart Loan Collection Entry (Loan + Optional Savings combo)
  if (route === 'loans/collection_entry') {
    const loanHistory = repayments.filter((r) => String(r.loan_id) === selectedLoanId);
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title"><Zap size={18} /> স্মার্ট লোন ও সঞ্চয় কালেকশন এন্ট্রি</div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('loans/repayments_list')}>সকল কিস্তি তালিকা</button>
        </div>

        <form
          className="erp-form-grid-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await runErpAction('collect_loan_repayment', {
                loan_id: selectedLoanId,
                amount: Number(colAmt),
                late_fee: Number(colLateFee || 0),
                savings_amount: Number(colSavingsAmt || 0),
                payment_method: colMethod,
                note: colNote,
              });
              onNotify(`কিস্তি আদায় সফল! রসিদ নং: ${res.receiptNo}`);
              onPrintReceipt({
                title: 'ঋণ কিস্তি আদায় রসিদ',
                receiptNo: res.receiptNo,
                date: new Date().toISOString().slice(0, 10),
                memberName: res.memberName,
                amount: Number(colAmt) + Number(colLateFee || 0) + Number(colSavingsAmt || 0),
                method: colMethod,
                note: colNote,
                extraLines: [
                  { label: 'লোন নম্বর', value: res.loanNo },
                  { label: 'কিস্তি আদায়', value: formatMoney(colAmt, lang) },
                  { label: 'অবশিষ্ট বকেয়া লোন', value: formatMoney(res.nextDue, lang) },
                ],
              });
              setColAmt('');
              setColLateFee('0');
              setColSavingsAmt('0');
              setColNote('');
              await loadData();
              await onRefreshBootstrap();
            } catch (err) {
              onNotify((err as Error).message, true);
            }
          }}
        >
          <div className="erp-field full">
            <label>চলমান লোন / সদস্য নির্বাচন করুন*</label>
            <select
              className="select"
              required
              value={selectedLoanId}
              onChange={(e) => {
                setSelectedLoanId(e.target.value);
                const ln = loans.find((x) => String(x.id) === e.target.value);
                if (ln) {
                  setColAmt(String(ln.installment_amount));
                  setColLateFee(String(ln.late_fee_due || 0));
                }
              }}
            >
              <option value="">— লোন নম্বর / সদস্যের নাম নির্বাচন করুন —</option>
              {activeLoans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.loan_no} — {l.member_name} ({l.member_code}) · কিস্তি: ৳{l.installment_amount} · বকেয়া: ৳{l.due_amount}
                </option>
              ))}
            </select>
          </div>

          {selectedLoan && (
            <div className="erp-field full" style={{ background: '#f8fcfa', padding: 14, borderRadius: 12, border: '1px solid #cce3d8', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
              <div><small>লোনের ধরন</small><div style={{ fontWeight: 700 }}>{selectedLoan.loan_type_name}</div></div>
              <div><small>কিস্তি অগ্রগতি</small><div style={{ fontWeight: 700 }}>{selectedLoan.paid_installments} / {selectedLoan.total_installments}</div></div>
              <div><small>বকেয়া লোন</small><div style={{ fontWeight: 800, color: '#dc2626' }}>{formatMoney(selectedLoan.due_amount, lang)}</div></div>
              <div><small>বকেয়া লেট ফি</small><div style={{ fontWeight: 800, color: '#d97706' }}>{formatMoney(selectedLoan.late_fee_due, lang)}</div></div>
            </div>
          )}

          <div className="erp-field"><label>আজকের লোন কিস্তি জমা*</label><input type="number" step="0.01" className="input" required value={colAmt} onChange={(e) => setColAmt(e.target.value)} /></div>
          <div className="erp-field"><label>লেট ফি আদায় (যদি থাকে)</label><input type="number" step="0.01" className="input" value={colLateFee} onChange={(e) => setColLateFee(e.target.value)} /></div>
          <div className="erp-field"><label>সাথে সঞ্চয় জমা (ঐচ্ছিক)</label><input type="number" step="0.01" className="input" value={colSavingsAmt} onChange={(e) => setColSavingsAmt(e.target.value)} /></div>
          <div className="erp-field">
            <label>পেমেন্ট মাধ্যম</label>
            <select className="select" value={colMethod} onChange={(e) => setColMethod(e.target.value)}>
              {['Cash', 'bKash', 'Nagad', 'Bank Transfer'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="erp-field" style={{ gridColumn: 'span 2' }}><label>মন্তব্য</label><input className="input" value={colNote} onChange={(e) => setColNote(e.target.value)} placeholder="কিস্তি আদায়ের মন্তব্য" /></div>
          <div className="erp-field full"><button type="submit" className="btn btn-primary">কিস্তি আদায় সংরক্ষণ ও রসিদ প্রিন্ট</button></div>
        </form>

        {selectedLoan && (
          <div style={{ marginTop: 22 }}>
            <h4 style={{ marginBottom: 10 }}>এই লোনের কিস্তি লেজার ({loanHistory.length} টি আদায়)</h4>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>কিস্তি নং</th><th>তারিখ</th><th>রসিদ নং</th><th>আদায়ের পরিমাণ</th><th>লেট ফি</th><th>মাধ্যম</th><th>কালেক্টর</th></tr></thead>
                <tbody>
                  {loanHistory.map((h) => (
                    <tr key={h.id}>
                      <td>#{h.installment_no}</td>
                      <td>{formatDateBn(h.paid_date, lang)}</td>
                      <td><strong>{h.receipt_no}</strong></td>
                      <td><strong>{formatMoney(h.amount, lang)}</strong></td>
                      <td>{formatMoney(h.late_fee, lang)}</td>
                      <td>{h.payment_method}</td>
                      <td>{h.collector_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 4. Daily Collection Sheet & Bulk Entry
  if (route === 'collections/sheet' || route === 'collections/bulk') {
    const isBulk = route === 'collections/bulk';
    const sheetMembers = members.filter((m) => sheetCenter === 'all' || m.center_name === sheetCenter);
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title">
            <FileSpreadsheet size={18} /> {isBulk ? 'বাল্ক কালেকশন এন্ট্রি (এক ক্লিকে পুরো কেন্দ্র)' : 'দৈনিক মাঠকর্মী কালেকশন শীট (প্রিন্টযোগ্য)'}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <select className="select" style={{ width: 220 }} value={sheetCenter} onChange={(e) => setSheetCenter(e.target.value)}>
              <option value="all">সকল কেন্দ্র</option>
              {bootstrap.centers.map((c) => <option key={c.id} value={c.name_bn}>{c.name_bn}</option>)}
            </select>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
          </div>
        </div>

        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>সদস্য</th>
                <th>কেন্দ্র</th>
                <th>সঞ্চয় স্থিতি</th>
                <th>চলমান লোন / কিস্তি</th>
                <th>আজকের সঞ্চয় আদায়</th>
                <th>আজকের কিস্তি আদায়</th>
              </tr>
            </thead>
            <tbody>
              {sheetMembers.map((m) => {
                const memLoan = activeLoans.find((l) => l.member_id === m.id);
                const cur = bulkInputs[m.id] || { sav: '', ln: '', loan_id: memLoan?.id };
                return (
                  <tr key={m.id}>
                    <td><strong>{m.name_bn}</strong><div style={{ fontSize: '0.75rem', color: '#64748b' }}>{m.member_code} · {m.mobile}</div></td>
                    <td>{m.center_name || '—'}</td>
                    <td>{formatMoney(m.savings_balance, lang)}</td>
                    <td>{memLoan ? `${memLoan.loan_no} (কিস্তি: ৳${memLoan.installment_amount})` : '—'}</td>
                    <td>
                      {isBulk ? (
                        <input
                          type="number"
                          className="input"
                          style={{ width: 115 }}
                          placeholder="0"
                          value={cur.sav}
                          onChange={(e) => setBulkInputs({ ...bulkInputs, [m.id]: { ...cur, sav: e.target.value, loan_id: memLoan?.id } })}
                        />
                      ) : (
                        '____________'
                      )}
                    </td>
                    <td>
                      {isBulk ? (
                        <input
                          type="number"
                          className="input"
                          style={{ width: 115 }}
                          disabled={!memLoan}
                          placeholder={memLoan ? String(memLoan.installment_amount) : '—'}
                          value={cur.ln}
                          onChange={(e) => setBulkInputs({ ...bulkInputs, [m.id]: { ...cur, ln: e.target.value, loan_id: memLoan?.id } })}
                        />
                      ) : (
                        '____________'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {isBulk && (
          <div style={{ marginTop: 14 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={async () => {
                const entries = Object.entries(bulkInputs).map(([mid, v]) => ({
                  member_id: Number(mid),
                  savings_amount: Number(v.sav || 0),
                  loan_amount: Number(v.ln || 0),
                  loan_id: v.loan_id,
                })).filter((e) => e.savings_amount > 0 || e.loan_amount > 0);
                if (entries.length === 0) {
                  onNotify('কমপক্ষে একজন সদস্যের আদায়ের টাকা লিখুন', true);
                  return;
                }
                try {
                  const res = await runErpAction('bulk_collection_save', { entries });
                  onNotify(`বাল্ক কালেকশন সফল! মোট ${res.saved} টি লেনদেন সংরক্ষিত হয়েছে।`);
                  setBulkInputs({});
                  await loadData();
                  await onRefreshBootstrap();
                } catch (err) {
                  onNotify((err as Error).message, true);
                }
              }}
            >
              সকল বাল্ক কালেকশন একসাথে সংরক্ষণ করুন
            </button>
          </div>
        )}
      </div>
    );
  }

  // 5. Repayments List
  if (route === 'loans/repayments_list') {
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title">সকল লোন কিস্তি আদায় তালিকা ({formatNumber(repayments.length, lang)})</div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => exportToExcelCSV('loan-repayments', ['রসিদ', 'লোন নং', 'সদস্য', 'কিস্তি নং', 'টাকা', 'লেট ফি', 'মাধ্যম', 'তারিখ'], repayments.map((r) => [r.receipt_no, r.loan_no, r.member_name, r.installment_no, r.amount, r.late_fee, r.payment_method, r.paid_date]))}>
            <Download size={14} /> এক্সেল ডাউনলোড
          </button>
        </div>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>রসিদ নং</th><th>লোন নং</th><th>সদস্য</th><th>কিস্তি নং</th><th>আদায়</th><th>লেট ফি</th><th>মাধ্যম</th><th>কালেক্টর</th><th>তারিখ</th></tr></thead>
            <tbody>
              {repayments.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.receipt_no}</strong></td>
                  <td>{r.loan_no}</td>
                  <td>{r.member_name} ({r.member_code})</td>
                  <td>#{r.installment_no}</td>
                  <td><strong style={{ color: '#047857' }}>{formatMoney(r.amount, lang)}</strong></td>
                  <td>{formatMoney(r.late_fee, lang)}</td>
                  <td>{r.payment_method}</td>
                  <td>{r.collector_name}</td>
                  <td>{formatDateBn(r.paid_date, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 6. Loan Management / Applications / Overdue / Due Today / Schedule
  const effectiveTab = route === 'loans/applications' ? 'pending' : route === 'loans/overdue' ? 'overdue' : route === 'loans/due_today' ? 'active' : statusTab;
  const visibleLoans = loans.filter((l) => {
    const matchTab = effectiveTab === 'all' || l.status === effectiveTab;
    const matchS = !search || `${l.loan_no} ${l.member_name} ${l.member_code} ${l.mobile}`.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchS;
  });

  function buildScheduleRows(ln: { disburse_date: string; total_installments: number; paid_installments: number; installment_amount: number; frequency: string }) {
    const start = new Date(ln.disburse_date || new Date());
    const count = Math.min(60, Math.max(1, Number(ln.total_installments || 12)));
    const stepDays = ln.frequency === 'daily' ? 1 : ln.frequency === 'weekly' ? 7 : ln.frequency === 'biweekly' ? 15 : 30;
    const today = new Date();
    const rows = [];
    for (let i = 1; i <= count; i++) {
      const dueDate = new Date(start.getTime() + i * stepDays * 86400000);
      const isPaid = i <= Number(ln.paid_installments || 0);
      const isOverdue = !isPaid && dueDate < today;
      rows.push({ no: i, dueDate: dueDate.toISOString().slice(0, 10), amount: ln.installment_amount, status: isPaid ? 'পরিশোধিত' : isOverdue ? 'বকেয়া (Overdue)' : 'আসন্ন' });
    }
    return rows;
  }

  return (
    <div className="erp-card">
      <div className="erp-card-head">
        <div className="erp-card-title">
          {route === 'loans/overdue'
            ? <><AlertTriangle size={18} color="#dc2626" /> মেয়াদোত্তীর্ণ লোন ও PAR তালিকা</>
            : route === 'loans/due_today'
              ? <><Calendar size={18} color="#059669" /> আজকের লোন কিস্তির তারিখ ও আদায়যোগ্য তালিকা</>
              : route === 'loans/applications'
                ? 'অপেক্ষমাণ লোন আবেদন ও অনুমোদন'
                : 'লোন ব্যবস্থাপনা, কিস্তি শিডিউল ও রিশিডিউল'}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('loans/disburse')}>+ নতুন লোন</button>
          <button type="button" className="btn btn-blue btn-sm" onClick={() => onNavigate('loans/collection_entry')}>কিস্তি আদায়</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
        </div>
      </div>

      {route !== 'loans/applications' && route !== 'loans/overdue' && route !== 'loans/due_today' && (
        <div className="erp-tabs">
          {(['all', 'active', 'pending', 'overdue', 'closed'] as const).map((st) => (
            <button key={st} type="button" className={`erp-tab ${statusTab === st ? 'active' : ''}`} onClick={() => setStatusTab(st)}>
              {st === 'all' ? `সকল (${loans.length})` : st === 'active' ? 'সক্রিয়' : st === 'pending' ? 'অপেক্ষমাণ' : st === 'overdue' ? 'বকেয়া/মেয়াদোত্তীর্ণ' : 'পরিশোধিত'}
            </button>
          ))}
        </div>
      )}

      <div style={{ marginBottom: 12 }}>
        <input className="input" style={{ maxWidth: 340 }} placeholder="লোন নং / সদস্যের নাম / মোবাইল..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? <p>লোড হচ্ছে...</p> : (
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>লোন নং</th>
                <th>সদস্য</th>
                <th>ধরন ও কিস্তি</th>
                <th>মোট প্রদেয়</th>
                <th>আদায়</th>
                <th>বকেয়া লোন</th>
                <th>অবস্থা</th>
                <th className="no-print">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody>
              {visibleLoans.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.loan_no}</strong></td>
                  <td><div style={{ fontWeight: 700 }}>{l.member_name}</div><small>{l.member_code} · {l.mobile}</small></td>
                  <td>{l.loan_type_name}<div style={{ fontSize: '0.75rem', color: '#64748b' }}>{l.paid_installments}/{l.total_installments} ({l.frequency})</div></td>
                  <td>{formatMoney(l.total_payable, lang)}</td>
                  <td style={{ color: '#047857', fontWeight: 700 }}>{formatMoney(l.paid_amount, lang)}</td>
                  <td style={{ color: '#dc2626', fontWeight: 800 }}>{formatMoney(l.due_amount, lang)}</td>
                  <td>
                    <span className={`badge ${l.status === 'active' ? 'badge-green' : l.status === 'overdue' ? 'badge-red' : l.status === 'pending' ? 'badge-amber' : 'badge-slate'}`}>
                      {l.status} {l.overdue_days > 0 ? `(${l.overdue_days} দিন)` : ''}
                    </span>
                  </td>
                  <td className="no-print">
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" title="কিস্তি শিডিউল টেবিল" onClick={() => setScheduleLoan(l)}>
                        <Calendar size={13} /> শিডিউল
                      </button>
                      {l.status === 'pending' && (
                        <>
                          <button type="button" className="btn btn-primary btn-sm" onClick={async () => { await runErpAction('update_loan_status', { id: l.id, status: 'active' }); onNotify(`${l.loan_no} অনুমোদন ও বিতরণ সম্পন্ন!`); await loadData(); await onRefreshBootstrap(); }}>
                            <CheckCircle2 size={14} /> অনুমোদন
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={async () => { await runErpAction('update_loan_status', { id: l.id, status: 'rejected' }); onNotify(`${l.loan_no} বাতিল করা হয়েছে`); await loadData(); }}>
                            <XCircle size={14} /> বাতিল
                          </button>
                        </>
                      )}
                      {(l.status === 'active' || l.status === 'overdue') && (
                        <>
                          <button type="button" className="btn btn-blue btn-sm" onClick={() => { setSelectedLoanId(String(l.id)); setColAmt(String(l.installment_amount)); onNavigate('loans/collection_entry'); }}>
                            আদায়
                          </button>
                          <button type="button" className="btn btn-outline btn-sm" title="রিশিডিউল (+৩ কিস্তি)" onClick={async () => { await runErpAction('reschedule_loan', { loan_id: l.id, extra_installments: 3 }); onNotify(`${l.loan_no} +৩ কিস্তি রিশিডিউল হয়েছে!`); await loadData(); }}>
                            <RefreshCw size={13} /> রিশিডিউল
                          </button>
                          <button type="button" className="btn btn-amber btn-sm" onClick={async () => { await runErpAction('update_loan_status', { id: l.id, status: 'closed' }); onNotify(`${l.loan_no} ক্লোজ করা হয়েছে!`); await loadData(); await onRefreshBootstrap(); }}>
                            ক্লোজ
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* AUTO LOAN INSTALLMENT SCHEDULE MODAL */}
      {scheduleLoan && (
        <div className="erp-modal-backdrop" onClick={() => setScheduleLoan(null)}>
          <div className="erp-modal" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ fontWeight: 800 }}>কিস্তি পরিশোধের শিডিউল — {scheduleLoan.loan_no} ({scheduleLoan.member_name})</h3>
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  মোট প্রদেয়: {formatMoney(scheduleLoan.total_payable, lang)} · প্রতি কিস্তি: {formatMoney(scheduleLoan.installment_amount, lang)} ({scheduleLoan.frequency})
                </div>
              </div>
              <button type="button" className="btn btn-primary btn-sm no-print" onClick={() => window.print()}>
                <Printer size={14} /> শিডিউল প্রিন্ট
              </button>
            </div>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>কিস্তি নং</th><th>নির্ধারিত তারিখ</th><th>কিস্তির পরিমাণ</th><th>অবস্থা</th></tr></thead>
                <tbody>
                  {buildScheduleRows(scheduleLoan).map((row) => (
                    <tr key={row.no}>
                      <td><strong>কিস্তি #{formatNumber(row.no, lang)}</strong></td>
                      <td>{formatDateBn(row.dueDate, lang)}</td>
                      <td><strong>{formatMoney(row.amount, lang)}</strong></td>
                      <td>
                        <span className={`badge ${row.status === 'পরিশোধিত' ? 'badge-green' : row.status.includes('Overdue') ? 'badge-red' : 'badge-blue'}`}>
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 14, textAlign: 'right' }} className="no-print">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setScheduleLoan(null)}>বন্ধ করুন</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
