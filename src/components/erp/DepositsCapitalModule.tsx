'use client';

import React, { useEffect, useState } from 'react';
import {
  Layers, Landmark, PieChart, TrendingUp, ShieldCheck, Calculator, Printer, Award,
} from 'lucide-react';
import { ModuleSharedProps, runErpAction } from './ErpTypes';
import { formatDateBn, formatMoney, formatNumber } from '@/lib/format';

export default function DepositsCapitalModule(props: ModuleSharedProps) {
  const { route, lang, bootstrap, onNotify, onRefreshBootstrap, onPrintReceipt } = props;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [members, setMembers] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>({});

  // DPS states
  const [dpsCalc, setDpsCalc] = useState({ years: '5', monthly: '1000', rate: '12' });
  const [dpsSchemeForm, setDpsSchemeForm] = useState({ name_bn: '', duration_years: '5', monthly_installment: '1000', dps_type: 'ফিক্সড লাভ', profit_rate: '12' });
  const [dpsOpenForm, setDpsOpenForm] = useState({ member_id: '', scheme_id: String(bootstrap.dpsSchemes[0]?.id || ''), initial_deposit: '500' });
  const [dpsTxForm, setDpsTxForm] = useState({ dps_account_id: '', tx_type: 'installment', amount: '500', note: '' });

  // FDR states
  const [fdrCalc, setFdrCalc] = useState({ principal: '100000', months: '12', rate: '10' });
  const [fdrSchemeForm, setFdrSchemeForm] = useState({ name_bn: '', duration_months: '12', profit_rate: '10', payout_frequency: 'monthly', min_amount: '50000' });
  const [fdrOpenForm, setFdrOpenForm] = useState({ member_id: '', scheme_id: String(bootstrap.fdrSchemes[0]?.id || ''), principal_amount: '100000', duration_months: '12', profit_rate: '10', note: '' });
  const [fdrTxForm, setFdrTxForm] = useState({ fdr_account_id: '', tx_type: 'profit_payout', amount: '', note: 'মাসিক মুনাফা প্রদান' });

  // Share states
  const [shareBuyForm, setShareBuyForm] = useState({ member_id: '', share_count: '10', unit_price: '500', payment_method: 'Cash', note: '' });
  const [shareWdForm, setShareWdForm] = useState({ share_account_id: '', share_count: '5', note: '' });
  const [shareTrfForm, setShareTrfForm] = useState({ from_share_account_id: '', to_member_id: '', share_count: '5' });
  const [shareDivRate, setShareDivRate] = useState('10');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [certHolder, setCertHolder] = useState<any | null>(null);

  // Investment states
  const [invForm, setInvForm] = useState({ project_name: '', inv_type: 'ব্যবসায়িক প্রকল্প', partner_name: '', capital_amount: '100000', duration_months: '12', expected_profit_rate: '15', note: '' });
  const [invTxForm, setInvTxForm] = useState({ investment_id: '', tx_type: 'collection', amount: '', note: '' });

  // Insurance states
  const [insForm, setInsForm] = useState({ member_id: '', amount: '500', note: 'বীমা ও নিরাপত্তা তহবিল জমা' });
  const [waiverForm, setWaiverForm] = useState({ loan_id: '', amount: '', note: 'মৃত্যু/দুর্ঘটনাজনিত ঋণ মওকুফ' });

  const entity = route.startsWith('dps')
    ? 'dps'
    : route.startsWith('fdr')
      ? 'fdr'
      : route.startsWith('shares')
        ? 'shares'
        : route.startsWith('investments')
          ? 'investments'
          : 'insurance';

  async function loadModule() {
    const [mRes, dRes] = await Promise.all([
      fetch('/api/erp/data?entity=members'),
      fetch(`/api/erp/data?entity=${entity}`),
    ]);
    const mJson = await mRes.json();
    const dJson = await dRes.json();
    setMembers(mJson.items || []);
    setData(dJson);
  }

  useEffect(() => {
    loadModule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  // ================= DPS =================
  if (entity === 'dps') {
    const accounts = data.accounts || [];
    const schemes = data.schemes || [];
    const txs = data.transactions || [];

    if (route === 'dps/calculator') {
      const totalDep = Number(dpsCalc.years) * 12 * Number(dpsCalc.monthly);
      const profit = Math.round((totalDep * Number(dpsCalc.rate)) / 100);
      return (
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title"><Calculator size={18} /> DPS ম্যাচিউরিটি ক্যালকুলেটর</div></div>
          <div className="erp-form-grid-3">
            <div className="erp-field"><label>সময়কাল (বছর)</label><input type="number" className="input" value={dpsCalc.years} onChange={(e) => setDpsCalc({ ...dpsCalc, years: e.target.value })} /></div>
            <div className="erp-field"><label>মাসিক কিস্তি (টাকা)</label><input type="number" className="input" value={dpsCalc.monthly} onChange={(e) => setDpsCalc({ ...dpsCalc, monthly: e.target.value })} /></div>
            <div className="erp-field"><label>লভ্যাংশ হার (%)</label><input type="number" className="input" value={dpsCalc.rate} onChange={(e) => setDpsCalc({ ...dpsCalc, rate: e.target.value })} /></div>
          </div>
          <div className="pub-grid-3" style={{ marginTop: 18 }}>
            <div style={{ background: '#f8fafc', padding: 16, borderRadius: 12 }}><small>মোট জমা টাকা</small><div style={{ fontSize: '1.35rem', fontWeight: 800 }}>{formatMoney(totalDep, lang)}</div></div>
            <div style={{ background: '#ecfdf5', padding: 16, borderRadius: 12 }}><small>অর্জিত লভ্যাংশ</small><div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#047857' }}>{formatMoney(profit, lang)}</div></div>
            <div style={{ background: '#eff6ff', padding: 16, borderRadius: 12 }}><small>ম্যাচিউরিটি টার্গেট টাকা</small><div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1d4ed8' }}>{formatMoney(totalDep + profit, lang)}</div></div>
          </div>
        </div>
      );
    }

    if (route === 'dps/schemes') {
      return (
        <div>
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title"><Layers size={18} /> নতুন DPS স্কিম তৈরি</div></div>
            <form
              className="erp-form-grid-3"
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('create_dps_scheme', dpsSchemeForm);
                onNotify('নতুন DPS স্কিম সফলভাবে তৈরি হয়েছে!');
                setDpsSchemeForm({ ...dpsSchemeForm, name_bn: '' });
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field"><label>স্কিমের নাম*</label><input className="input" required value={dpsSchemeForm.name_bn} onChange={(e) => setDpsSchemeForm({ ...dpsSchemeForm, name_bn: e.target.value })} placeholder="যেমন: ৫ বছর মেয়াদী DPS" /></div>
              <div className="erp-field"><label>সময়কাল (বছর)</label><input type="number" className="input" value={dpsSchemeForm.duration_years} onChange={(e) => setDpsSchemeForm({ ...dpsSchemeForm, duration_years: e.target.value })} /></div>
              <div className="erp-field"><label>মাসিক কিস্তি (টাকা)</label><input type="number" className="input" value={dpsSchemeForm.monthly_installment} onChange={(e) => setDpsSchemeForm({ ...dpsSchemeForm, monthly_installment: e.target.value })} /></div>
              <div className="erp-field"><label>ধরন</label><select className="select" value={dpsSchemeForm.dps_type} onChange={(e) => setDpsSchemeForm({ ...dpsSchemeForm, dps_type: e.target.value })}><option value="ফিক্সড লাভ">ফিক্সড লাভ</option><option value="লাভবিহীন">লাভবিহীন</option></select></div>
              <div className="erp-field"><label>লভ্যাংশ (%)</label><input type="number" className="input" value={dpsSchemeForm.profit_rate} onChange={(e) => setDpsSchemeForm({ ...dpsSchemeForm, profit_rate: e.target.value })} /></div>
              <div className="erp-field" style={{ display: 'flex', alignItems: 'flex-end' }}><button type="submit" className="btn btn-primary" style={{ width: '100%' }}>স্কিম তৈরি করুন</button></div>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">সকল DPS স্কিম ({schemes.length})</div></div>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>স্কিমের নাম</th><th>সময়কাল</th><th>মাসিক কিস্তি</th><th>লভ্যাংশ হার</th><th>মোট জমা</th><th>ম্যাচিউরিটি টাকা</th></tr></thead>
                <tbody>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {schemes.map((s: any) => (
                    <tr key={s.id}>
                      <td><strong>{s.name_bn}</strong></td>
                      <td>{s.duration_years} বছর</td>
                      <td>{formatMoney(s.monthly_installment, lang)}</td>
                      <td>{s.profit_rate}%</td>
                      <td>{formatMoney(s.total_deposit, lang)}</td>
                      <td><strong style={{ color: '#047857' }}>{formatMoney(s.maturity_amount, lang)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    if (route === 'dps/collection') {
      return (
        <div className="pub-grid-2">
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">নতুন DPS হিসাব খুলুন</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('open_dps_account', dpsOpenForm);
                onNotify('নতুন DPS হিসাব চালু হয়েছে!');
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field"><label>সদস্য নির্বাচন*</label><select className="select" required value={dpsOpenForm.member_id} onChange={(e) => setDpsOpenForm({ ...dpsOpenForm, member_id: e.target.value })}><option value="">— নির্বাচন —</option>{members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn}</option>)}</select></div>
              <div className="erp-field"><label>DPS স্কিম*</label><select className="select" value={dpsOpenForm.scheme_id} onChange={(e) => setDpsOpenForm({ ...dpsOpenForm, scheme_id: e.target.value })}>{schemes.map((s: { id: number; name_bn: string }) => <option key={s.id} value={s.id}>{s.name_bn}</option>)}</select></div>
              <div className="erp-field"><label>প্রথম কিস্তি জমা</label><input type="number" className="input" value={dpsOpenForm.initial_deposit} onChange={(e) => setDpsOpenForm({ ...dpsOpenForm, initial_deposit: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary">DPS হিসাব খুলুন</button>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">DPS কিস্তি আদায় / উত্তোলন</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await runErpAction('dps_transaction', dpsTxForm);
                onNotify(`DPS লেনদেন সফল! রসিদ: ${res.receiptNo}`);
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field">
                <label>DPS হিসাব নির্বাচন*</label>
                <select className="select" required value={dpsTxForm.dps_account_id} onChange={(e) => setDpsTxForm({ ...dpsTxForm, dps_account_id: e.target.value })}>
                  <option value="">— DPS হিসাব —</option>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {accounts.map((a: any) => <option key={a.id} value={a.id}>{a.account_no} — {a.member_name} (মাসিক: ৳{a.monthly_amount})</option>)}
                </select>
              </div>
              <div className="erp-field"><label>লেনদেনের ধরন</label><select className="select" value={dpsTxForm.tx_type} onChange={(e) => setDpsTxForm({ ...dpsTxForm, tx_type: e.target.value })}><option value="installment">মাসিক কিস্তি জমা</option><option value="profit">লভ্যাংশ যুক্ত</option><option value="withdraw">DPS উত্তোলন</option></select></div>
              <div className="erp-field"><label>টাকার পরিমাণ*</label><input type="number" className="input" required value={dpsTxForm.amount} onChange={(e) => setDpsTxForm({ ...dpsTxForm, amount: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary">সংরক্ষণ করুন</button>
            </form>
          </div>
        </div>
      );
    }

    if (route === 'dps/collections_list') {
      return (
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">সকল DPS লেনদেন রিপোর্ট ({txs.length})</div></div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>রসিদ</th><th>DPS হিসাব</th><th>সদস্য</th><th>ধরন</th><th>পরিমাণ</th><th>তারিখ</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {txs.map((t: any) => (
                  <tr key={t.id}>
                    <td><strong>{t.receipt_no}</strong></td>
                    <td>{t.account_no}</td>
                    <td>{t.member_name}</td>
                    <td><span className="badge badge-green">{t.tx_type}</span></td>
                    <td><strong>{formatMoney(t.amount, lang)}</strong></td>
                    <td>{formatDateBn(t.tx_date, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    const totalDps = accounts.reduce((a: number, x: { total_deposited: number }) => a + Number(x.total_deposited || 0), 0);
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title">DPS ব্যবস্থাপনা — মোট স্থিতি: {formatMoney(totalDps, lang)}</div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
        </div>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>হিসাব নং</th><th>সদস্য</th><th>স্কিম</th><th>মাসিক কিস্তি</th><th>মোট জমা</th><th>লভ্যাংশ</th><th>মোট ব্যালেন্স</th><th>অবস্থা</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {accounts.map((a: any) => (
                <tr key={a.id}>
                  <td><strong>{a.account_no}</strong></td>
                  <td>{a.member_name} ({a.member_code})</td>
                  <td>{a.scheme_name}</td>
                  <td>{formatMoney(a.monthly_amount, lang)}</td>
                  <td>{formatMoney(a.total_deposited, lang)}</td>
                  <td style={{ color: '#047857' }}>{formatMoney(a.profit_earned, lang)}</td>
                  <td><strong>{formatMoney(Number(a.total_deposited) + Number(a.profit_earned) - Number(a.withdrawn_amount), lang)}</strong></td>
                  <td><span className="badge badge-green">{a.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ================= FDR =================
  if (entity === 'fdr') {
    const accounts = data.accounts || [];
    const schemes = data.schemes || [];

    if (route === 'fdr/calculator') {
      const p = Number(fdrCalc.principal || 0);
      const m = Number(fdrCalc.months || 12);
      const r = Number(fdrCalc.rate || 10);
      const totalProfit = Math.round((p * (r / 100) * m) / 12);
      return (
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title"><Calculator size={18} /> FDR মুনাফা ক্যালকুলেটর</div></div>
          <div className="erp-form-grid-3">
            <div className="erp-field"><label>FDR মূলধন (টাকা)</label><input type="number" className="input" value={fdrCalc.principal} onChange={(e) => setFdrCalc({ ...fdrCalc, principal: e.target.value })} /></div>
            <div className="erp-field"><label>মেয়াদ (মাস)</label><input type="number" className="input" value={fdrCalc.months} onChange={(e) => setFdrCalc({ ...fdrCalc, months: e.target.value })} /></div>
            <div className="erp-field"><label>বার্ষিক মুনাফা (%)</label><input type="number" className="input" value={fdrCalc.rate} onChange={(e) => setFdrCalc({ ...fdrCalc, rate: e.target.value })} /></div>
          </div>
          <div className="pub-grid-3" style={{ marginTop: 18 }}>
            <div style={{ background: '#ecfdf5', padding: 16, borderRadius: 12 }}><small>মাসিক মুনাফা</small><div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#047857' }}>{formatMoney(totalProfit / Math.max(1, m), lang)}</div></div>
            <div style={{ background: '#eff6ff', padding: 16, borderRadius: 12 }}><small>মোট মুনাফা</small><div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1d4ed8' }}>{formatMoney(totalProfit, lang)}</div></div>
            <div style={{ background: '#fffbeb', padding: 16, borderRadius: 12 }}><small>মেয়াদপূর্তিতে মোট প্রদেয়</small><div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#b45309' }}>{formatMoney(p + totalProfit, lang)}</div></div>
          </div>
        </div>
      );
    }

    if (route === 'fdr/schemes') {
      return (
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title"><Landmark size={18} /> FDR স্কিম তৈরি ও তালিকা</div></div>
          <form
            className="erp-form-grid-3"
            style={{ marginBottom: 18 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await runErpAction('create_fdr_scheme', fdrSchemeForm);
              onNotify('নতুন FDR স্কিম তৈরি হয়েছে!');
              setFdrSchemeForm({ ...fdrSchemeForm, name_bn: '' });
              await loadModule();
              await onRefreshBootstrap();
            }}
          >
            <div className="erp-field"><label>স্কিমের নাম*</label><input className="input" required value={fdrSchemeForm.name_bn} onChange={(e) => setFdrSchemeForm({ ...fdrSchemeForm, name_bn: e.target.value })} /></div>
            <div className="erp-field"><label>মেয়াদ (মাস)</label><input type="number" className="input" value={fdrSchemeForm.duration_months} onChange={(e) => setFdrSchemeForm({ ...fdrSchemeForm, duration_months: e.target.value })} /></div>
            <div className="erp-field"><label>মুনাফার হার (%)</label><input type="number" className="input" value={fdrSchemeForm.profit_rate} onChange={(e) => setFdrSchemeForm({ ...fdrSchemeForm, profit_rate: e.target.value })} /></div>
            <div className="erp-field full"><button type="submit" className="btn btn-primary">FDR স্কিম সংরক্ষণ</button></div>
          </form>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>স্কিমের নাম</th><th>মেয়াদ</th><th>মুনাফার হার</th><th>প্রদান পদ্ধতি</th><th>সর্বনিম্ন জমা</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {schemes.map((s: any) => (
                  <tr key={s.id}><td><strong>{s.name_bn}</strong></td><td>{s.duration_months} মাস</td><td>{s.profit_rate}%</td><td>{s.payout_frequency}</td><td>{formatMoney(s.min_amount, lang)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (route === 'fdr/collection' || route === 'fdr/profit_payout') {
      return (
        <div className="pub-grid-2">
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">নতুন FDR হিসাব খোলা ও জমা</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('open_fdr_account', fdrOpenForm);
                onNotify('নতুন FDR হিসাব চালু হয়েছে!');
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field"><label>সদস্য নির্বাচন*</label><select className="select" required value={fdrOpenForm.member_id} onChange={(e) => setFdrOpenForm({ ...fdrOpenForm, member_id: e.target.value })}><option value="">— নির্বাচন —</option>{members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn}</option>)}</select></div>
              <div className="erp-field"><label>FDR স্কিম</label><select className="select" value={fdrOpenForm.scheme_id} onChange={(e) => setFdrOpenForm({ ...fdrOpenForm, scheme_id: e.target.value })}>{schemes.map((s: { id: number; name_bn: string }) => <option key={s.id} value={s.id}>{s.name_bn}</option>)}</select></div>
              <div className="erp-field"><label>FDR মূলধন (টাকা)*</label><input type="number" className="input" required value={fdrOpenForm.principal_amount} onChange={(e) => setFdrOpenForm({ ...fdrOpenForm, principal_amount: e.target.value })} /></div>
              <div className="erp-field"><label>বার্ষিক মুনাফা (%)</label><input type="number" className="input" value={fdrOpenForm.profit_rate} onChange={(e) => setFdrOpenForm({ ...fdrOpenForm, profit_rate: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary">FDR হিসাব সংরক্ষণ</button>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">FDR মুনাফা প্রদান / ভাঙানো (Encash)</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await runErpAction('fdr_transaction', fdrTxForm);
                onNotify(`FDR লেনদেন সম্পন্ন! রসিদ: ${res.receiptNo}`);
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field">
                <label>FDR হিসাব নির্বাচন*</label>
                <select className="select" required value={fdrTxForm.fdr_account_id} onChange={(e) => setFdrTxForm({ ...fdrTxForm, fdr_account_id: e.target.value })}>
                  <option value="">— নির্বাচন —</option>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {accounts.map((a: any) => <option key={a.id} value={a.id}>{a.account_no} — {a.member_name} (৳{a.principal_amount})</option>)}
                </select>
              </div>
              <div className="erp-field"><label>ধরন</label><select className="select" value={fdrTxForm.tx_type} onChange={(e) => setFdrTxForm({ ...fdrTxForm, tx_type: e.target.value })}><option value="profit_payout">মাসিক/মেয়াদী মুনাফা প্রদান</option><option value="withdraw">FDR ভাঙানো ও বন্ধ</option></select></div>
              <div className="erp-field"><label>টাকার পরিমাণ*</label><input type="number" className="input" required value={fdrTxForm.amount} onChange={(e) => setFdrTxForm({ ...fdrTxForm, amount: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary">সম্পন্ন করুন</button>
            </form>
          </div>
        </div>
      );
    }

    const totalFdr = accounts.reduce((a: number, x: { principal_amount: number }) => a + Number(x.principal_amount || 0), 0);
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title">FDR ব্যবস্থাপনা, নবায়ন ও রিপোর্ট — সর্বমোট মূলধন: {formatMoney(totalFdr, lang)}</div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
        </div>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>হিসাব নং</th><th>সদস্য</th><th>স্কিম</th><th>FDR মূলধন</th><th>মুনাফা হার</th><th>প্রদত্ত মুনাফা</th><th>মেয়াদপূর্তি</th><th>অবস্থা</th><th className="no-print">নবায়ন</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {accounts.map((a: any) => (
                <tr key={a.id}>
                  <td><strong>{a.account_no}</strong></td>
                  <td>{a.member_name} ({a.member_code})</td>
                  <td>{a.scheme_name}</td>
                  <td><strong style={{ color: '#047857' }}>{formatMoney(a.principal_amount, lang)}</strong></td>
                  <td>{a.profit_rate}%</td>
                  <td>{formatMoney(a.total_profit_paid, lang)}</td>
                  <td>{formatDateBn(a.maturity_date, lang)}</td>
                  <td><span className={`badge ${a.status === 'active' ? 'badge-green' : 'badge-slate'}`}>{a.status}</span></td>
                  <td className="no-print">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        await runErpAction('renew_fdr_account', { fdr_account_id: a.id, duration_months: 12 });
                        onNotify(`${a.account_no} সফলভাবে +১২ মাস নবায়ন (Renew) হয়েছে!`);
                        await loadModule();
                      }}
                    >
                      +১২ মাস নবায়ন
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

  // ================= SHARES =================
  if (entity === 'shares') {
    const accounts = data.accounts || [];
    const totalCap = accounts.reduce((a: number, x: { total_capital: number }) => a + Number(x.total_capital || 0), 0);
    const totalShares = accounts.reduce((a: number, x: { share_count: number }) => a + Number(x.share_count || 0), 0);

    return (
      <div>
        <div className="pub-grid-3">
          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title"><PieChart size={18} /> শেয়ার ক্রয় / ইস্যু</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 11 }}
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await runErpAction('share_buy', shareBuyForm);
                onNotify(`শেয়ার ইস্যু সফল! রসিদ: ${res.receiptNo}`);
                onPrintReceipt({
                  title: 'শেয়ার ক্রয় রসিদ',
                  receiptNo: res.receiptNo,
                  date: new Date().toISOString().slice(0, 10),
                  memberName: members.find((m) => String(m.id) === shareBuyForm.member_id)?.name_bn || '',
                  amount: Number(shareBuyForm.share_count) * Number(shareBuyForm.unit_price),
                  method: shareBuyForm.payment_method,
                  extraLines: [{ label: 'শেয়ার সংখ্যা', value: `${shareBuyForm.share_count} টি` }],
                });
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field"><label>সদস্য নির্বাচন*</label><select className="select" required value={shareBuyForm.member_id} onChange={(e) => setShareBuyForm({ ...shareBuyForm, member_id: e.target.value })}><option value="">— নির্বাচন —</option>{members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn}</option>)}</select></div>
              <div className="erp-form-grid">
                <div className="erp-field"><label>শেয়ার সংখ্যা*</label><input type="number" className="input" required value={shareBuyForm.share_count} onChange={(e) => setShareBuyForm({ ...shareBuyForm, share_count: e.target.value })} /></div>
                <div className="erp-field"><label>প্রতি শেয়ার*</label><input type="number" className="input" required value={shareBuyForm.unit_price} onChange={(e) => setShareBuyForm({ ...shareBuyForm, unit_price: e.target.value })} /></div>
              </div>
              <div style={{ fontWeight: 700, color: '#047857' }}>মোট মূলধন: {formatMoney(Number(shareBuyForm.share_count) * Number(shareBuyForm.unit_price), lang)}</div>
              <button type="submit" className="btn btn-primary">শেয়ার ইস্যু করুন</button>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">শেয়ার ট্রান্সফার (সদস্য → সদস্য)</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 11 }}
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await runErpAction('share_transfer', shareTrfForm);
                  onNotify(`শেয়ার ট্রান্সফার সফল! রসিদ: ${res.receiptNo}`);
                  await loadModule();
                  await onRefreshBootstrap();
                } catch (err) {
                  onNotify((err as Error).message, true);
                }
              }}
            >
              <div className="erp-field">
                <label>দাতা শেয়ারহোল্ডার*</label>
                <select className="select" required value={shareTrfForm.from_share_account_id} onChange={(e) => setShareTrfForm({ ...shareTrfForm, from_share_account_id: e.target.value })}>
                  <option value="">— শেয়ার হিসাব —</option>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {accounts.map((a: any) => <option key={a.id} value={a.id}>{a.account_no} — {a.member_name} ({a.share_count} শেয়ার)</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label>গ্রহীতা সদস্য*</label>
                <select className="select" required value={shareTrfForm.to_member_id} onChange={(e) => setShareTrfForm({ ...shareTrfForm, to_member_id: e.target.value })}>
                  <option value="">— সদস্য —</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn}</option>)}
                </select>
              </div>
              <div className="erp-field"><label>ট্রান্সফার শেয়ার সংখ্যা*</label><input type="number" className="input" required min="1" value={shareTrfForm.share_count} onChange={(e) => setShareTrfForm({ ...shareTrfForm, share_count: e.target.value })} /></div>
              <button type="submit" className="btn btn-blue">শেয়ার ট্রান্সফার</button>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">লভ্যাংশ বণ্টন ও সমর্পণ</div></div>
            <div style={{ marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid #e2e8f0' }}>
              <label style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem', marginBottom: 6 }}>সকল শেয়ারহোল্ডারকে লভ্যাংশ (%)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="number" className="input" value={shareDivRate} onChange={(e) => setShareDivRate(e.target.value)} />
                <button type="button" className="btn btn-amber" onClick={async () => { const r = await runErpAction('share_distribute_dividend', { rate: Number(shareDivRate) }); onNotify(`মোট ${formatMoney(r.total, lang)} লভ্যাংশ বণ্টন হয়েছে!`); await loadModule(); }}>
                  বণ্টন
                </button>
              </div>
            </div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('share_withdraw', shareWdForm);
                onNotify('শেয়ার সমর্পণ/উত্তোলন সম্পন্ন হয়েছে!');
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field">
                <label>শেয়ার সমর্পণ / উত্তোলন</label>
                <select className="select" required value={shareWdForm.share_account_id} onChange={(e) => setShareWdForm({ ...shareWdForm, share_account_id: e.target.value })}>
                  <option value="">— শেয়ার হিসাব —</option>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {accounts.map((a: any) => <option key={a.id} value={a.id}>{a.account_no} — {a.member_name} ({a.share_count} শেয়ার)</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="number" className="input" placeholder="সংখ্যা" value={shareWdForm.share_count} onChange={(e) => setShareWdForm({ ...shareWdForm, share_count: e.target.value })} />
                <button type="submit" className="btn btn-danger">উত্তোলন</button>
              </div>
            </form>
          </div>
        </div>

        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">শেয়ারহোল্ডার তালিকা — মোট {formatNumber(totalShares, lang)} শেয়ার · মূলধন: {formatMoney(totalCap, lang)}</div>
          </div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>হিসাব নং</th><th>সদস্যের নাম</th><th>মোবাইল</th><th>শেয়ার সংখ্যা</th><th>প্রতি শেয়ার</th><th>মোট মূলধন</th><th>লভ্যাংশ ব্যালেন্স</th><th>সার্টিফিকেট</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {accounts.map((a: any) => (
                  <tr key={a.id}>
                    <td><strong>{a.account_no}</strong></td>
                    <td>{a.member_name} ({a.member_code})</td>
                    <td>{a.mobile}</td>
                    <td><strong>{formatNumber(a.share_count, lang)} টি</strong></td>
                    <td>{formatMoney(a.unit_price, lang)}</td>
                    <td style={{ color: '#047857', fontWeight: 800 }}>{formatMoney(a.total_capital, lang)}</td>
                    <td>{formatMoney(a.dividend_balance, lang)}</td>
                    <td>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setCertHolder(a)}>
                        <Award size={14} /> সার্টিফিকেট
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {certHolder && (
          <div className="erp-modal-backdrop" onClick={() => setCertHolder(null)}>
            <div className="erp-modal" onClick={(e) => e.stopPropagation()}>
              <div style={{ border: '4px double #065f46', padding: 28, borderRadius: 12, textAlign: 'center' }}>
                <h2 style={{ color: '#064e3b', fontWeight: 800 }}>{bootstrap.settings.orgNameBn}</h2>
                <div style={{ fontSize: '0.84rem', color: '#475569' }}>{bootstrap.settings.regNo}</div>
                <div style={{ display: 'inline-block', margin: '14px 0', padding: '5px 18px', background: '#059669', color: '#fff', borderRadius: 999, fontWeight: 700 }}>শেয়ার সার্টিফিকেট</div>
                <p style={{ margin: '12px 0', fontSize: '1rem' }}>
                  এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <strong>{certHolder.member_name}</strong> (সদস্য নং: {certHolder.member_code}, শেয়ার হিসাব: {certHolder.account_no}) অত্র সমিতির{' '}
                  <strong>{formatNumber(certHolder.share_count, lang)} টি</strong> শেয়ারের বৈধ মালিক, যার মোট মূল্য <strong>{formatMoney(certHolder.total_capital, lang)}</strong>।
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 42, fontWeight: 700, fontSize: '0.86rem' }}>
                  <span>সম্পাদকের স্বাক্ষর</span>
                  <span>সভাপতির স্বাক্ষর ও সিল</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }} className="no-print">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setCertHolder(null)}>বন্ধ করুন</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= INVESTMENTS =================
  if (entity === 'investments') {
    const investments = data.investments || [];
    return (
      <div>
        <div className="pub-grid-2">
          <div className="erp-card">
            <div className="erp-card-head">
              <div className="erp-card-title"><TrendingUp size={18} /> নতুন বিনিয়োগ প্রকল্প এন্ট্রি</div>
              <span className="badge badge-green">হাতে নগদ: {formatMoney(bootstrap.kpi.cash_in_hand, lang)}</span>
            </div>
            <form
              className="erp-form-grid"
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('create_investment', invForm);
                onNotify('নতুন বিনিয়োগ প্রকল্প যুক্ত হয়েছে!');
                setInvForm({ ...invForm, project_name: '', partner_name: '' });
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field full"><label>প্রকল্পের নাম*</label><input className="input" required value={invForm.project_name} onChange={(e) => setInvForm({ ...invForm, project_name: e.target.value })} /></div>
              <div className="erp-field"><label>ধরন</label><select className="select" value={invForm.inv_type} onChange={(e) => setInvForm({ ...invForm, inv_type: e.target.value })}><option>ব্যবসায়িক প্রকল্প</option><option>কৃষি ও এগ্রো</option><option>জমি ও প্রপার্টি</option><option>যৌথ বাণিজ্য</option></select></div>
              <div className="erp-field"><label>অংশীদার / সদস্য</label><input className="input" value={invForm.partner_name} onChange={(e) => setInvForm({ ...invForm, partner_name: e.target.value })} /></div>
              <div className="erp-field"><label>বিনিয়োগ মূলধন*</label><input type="number" className="input" required value={invForm.capital_amount} onChange={(e) => setInvForm({ ...invForm, capital_amount: e.target.value })} /></div>
              <div className="erp-field"><label>প্রত্যাশিত লভ্যাংশ (%)</label><input type="number" className="input" value={invForm.expected_profit_rate} onChange={(e) => setInvForm({ ...invForm, expected_profit_rate: e.target.value })} /></div>
              <div className="erp-field full"><button type="submit" className="btn btn-primary">বিনিয়োগ সংরক্ষণ করুন</button></div>
            </form>
          </div>

          <div className="erp-card">
            <div className="erp-card-head"><div className="erp-card-title">প্রকল্প কিস্তি / লাভ আদায় বা মূলধন উত্তোলন</div></div>
            <form
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              onSubmit={async (e) => {
                e.preventDefault();
                await runErpAction('investment_transaction', invTxForm);
                onNotify('বিনিয়োগ আদায় সফলভাবে সংরক্ষিত হয়েছে!');
                setInvTxForm({ ...invTxForm, amount: '', note: '' });
                await loadModule();
                await onRefreshBootstrap();
              }}
            >
              <div className="erp-field">
                <label>প্রকল্প নির্বাচন*</label>
                <select className="select" required value={invTxForm.investment_id} onChange={(e) => setInvTxForm({ ...invTxForm, investment_id: e.target.value })}>
                  <option value="">— প্রকল্প —</option>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {investments.map((inv: any) => <option key={inv.id} value={inv.id}>{inv.inv_no} — {inv.project_name}</option>)}
                </select>
              </div>
              <div className="erp-field"><label>ধরন</label><select className="select" value={invTxForm.tx_type} onChange={(e) => setInvTxForm({ ...invTxForm, tx_type: e.target.value })}><option value="collection">কিস্তি / লাভ আদায়</option><option value="capital_withdraw">মূলধন উত্তোলন ও ক্লোজ</option></select></div>
              <div className="erp-field"><label>টাকার পরিমাণ*</label><input type="number" className="input" required value={invTxForm.amount} onChange={(e) => setInvTxForm({ ...invTxForm, amount: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary">সংরক্ষণ করুন</button>
            </form>
          </div>
        </div>

        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">বিনিয়োগ প্রকল্পসমূহ ({investments.length})</div></div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>নং</th><th>প্রকল্পের নাম</th><th>অংশীদার</th><th>মূলধন</th><th>মোট প্রদেয় (লাভসহ)</th><th>মোট আদায়</th><th>বকেয়া</th><th>অবস্থা</th></tr></thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {investments.map((inv: any) => (
                  <tr key={inv.id}>
                    <td><strong>{inv.inv_no}</strong></td>
                    <td><strong>{inv.project_name}</strong><div style={{ fontSize: '0.75rem', color: '#64748b' }}>{inv.inv_type}</div></td>
                    <td>{inv.partner_name}</td>
                    <td>{formatMoney(inv.capital_amount, lang)}</td>
                    <td>{formatMoney(inv.total_receivable, lang)}</td>
                    <td style={{ color: '#047857', fontWeight: 700 }}>{formatMoney(inv.total_collected, lang)}</td>
                    <td style={{ color: '#dc2626', fontWeight: 700 }}>{formatMoney(Math.max(0, Number(inv.total_receivable) - Number(inv.total_collected)), lang)}</td>
                    <td><span className={`badge ${inv.status === 'active' ? 'badge-green' : 'badge-slate'}`}>{inv.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // ================= INSURANCE / WELFARE FUND =================
  const insTxs = data.transactions || [];
  const activeLoans = data.activeLoans || [];
  const fundBal = insTxs.reduce((a: number, t: { tx_type: string; amount: number }) => a + (t.tx_type === 'deposit' ? Number(t.amount) : -Number(t.amount)), 0);

  return (
    <div>
      <div className="erp-hero-card" style={{ padding: '16px 22px' }}>
        <div>
          <div style={{ color: '#a7f3d0', fontSize: '0.86rem' }}>বীমা ও নিরাপত্তা কল্যাণ তহবিল ব্যালেন্স</div>
          <div className="erp-hero-gold">{formatMoney(fundBal, lang)}</div>
        </div>
        <div style={{ fontSize: '0.88rem', color: '#d1fae5' }}>সদস্যের মৃত্যু বা অক্ষমতায় এই তহবিল থেকে ঋণ মওকুফ করা হয়।</div>
      </div>

      <div className="pub-grid-2">
        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title"><ShieldCheck size={18} /> বীমা / নিরাপত্তা তহবিল জমা</div></div>
          <form
            style={{ display: 'flex', flexDirection: 'column', gap: 11 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await runErpAction('insurance_deposit', insForm);
              onNotify('বীমা তহবিলে জমা সফল!');
              await loadModule();
              await onRefreshBootstrap();
            }}
          >
            <div className="erp-field"><label>সদস্য (ঐচ্ছিক)</label><select className="select" value={insForm.member_id} onChange={(e) => setInsForm({ ...insForm, member_id: e.target.value })}><option value="">— সাধারণ তহবিল —</option>{members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn}</option>)}</select></div>
            <div className="erp-field"><label>জমার পরিমাণ*</label><input type="number" className="input" required value={insForm.amount} onChange={(e) => setInsForm({ ...insForm, amount: e.target.value })} /></div>
            <div className="erp-field"><label>মন্তব্য</label><input className="input" value={insForm.note} onChange={(e) => setInsForm({ ...insForm, note: e.target.value })} /></div>
            <button type="submit" className="btn btn-primary">বীমা জমা করুন</button>
          </form>
        </div>

        <div className="erp-card">
          <div className="erp-card-head"><div className="erp-card-title">বীমা তহবিল হতে ঋণ মওকুফ (Loan Waiver)</div></div>
          <form
            style={{ display: 'flex', flexDirection: 'column', gap: 11 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await runErpAction('insurance_loan_waiver', waiverForm);
              onNotify('নির্বাচিত লোনটি বীমা তহবিল হতে মওকুফ সম্পন্ন হয়েছে!');
              setWaiverForm({ loan_id: '', amount: '', note: 'মৃত্যু/দুর্ঘটনাজনিত ঋণ মওকুফ' });
              await loadModule();
              await onRefreshBootstrap();
            }}
          >
            <div className="erp-field">
              <label>সক্রিয় লোন নির্বাচন*</label>
              <select
                className="select"
                required
                value={waiverForm.loan_id}
                onChange={(e) => {
                  const ln = activeLoans.find((x: { id: number }) => String(x.id) === e.target.value);
                  setWaiverForm({ ...waiverForm, loan_id: e.target.value, amount: ln ? String(ln.due_amount) : '' });
                }}
              >
                <option value="">— লোন নির্বাচন —</option>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {activeLoans.map((l: any) => <option key={l.id} value={l.id}>{l.loan_no} — {l.member_name} (বকেয়া: ৳{l.due_amount})</option>)}
              </select>
            </div>
            <div className="erp-field"><label>মওকুফের পরিমাণ*</label><input type="number" className="input" required value={waiverForm.amount} onChange={(e) => setWaiverForm({ ...waiverForm, amount: e.target.value })} /></div>
            <div className="erp-field"><label>কারণ / মন্তব্য</label><input className="input" value={waiverForm.note} onChange={(e) => setWaiverForm({ ...waiverForm, note: e.target.value })} /></div>
            <button type="submit" className="btn btn-danger">ঋণ মওকুফ নিশ্চিত করুন</button>
          </form>
        </div>
      </div>

      <div className="erp-card">
        <div className="erp-card-head"><div className="erp-card-title">সকল বীমা লেনদেন</div></div>
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead><tr><th>রসিদ</th><th>ধরন</th><th>সদস্য / লোন</th><th>টাকা</th><th>মন্তব্য</th><th>তারিখ</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {insTxs.map((t: any) => (
                <tr key={t.id}>
                  <td><strong>{t.receipt_no}</strong></td>
                  <td><span className={`badge ${t.tx_type === 'deposit' ? 'badge-green' : 'badge-red'}`}>{t.tx_type}</span></td>
                  <td>{t.member_name || '—'} {t.loan_no ? `(${t.loan_no})` : ''}</td>
                  <td><strong>{formatMoney(t.amount, lang)}</strong></td>
                  <td>{t.note}</td>
                  <td>{formatDateBn(t.tx_date, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
