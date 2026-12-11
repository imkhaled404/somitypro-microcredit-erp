'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2, MapPin, UserPlus, Printer, Download, Upload, Search, Eye, ArrowRightLeft,
  CheckCircle2, XCircle, CreditCard, Pencil, Trash2, BadgeCheck, FileText,
} from 'lucide-react';
import { ModuleSharedProps, runErpAction } from './ErpTypes';
import { exportToExcelCSV, formatDateBn, formatMoney, formatNumber } from '@/lib/format';

export default function BranchesCentersMembersModule(props: ModuleSharedProps) {
  const { route, lang, bootstrap, onNavigate, onNotify, onRefreshBootstrap, onPrintReceipt } = props;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Branch form
  const [brForm, setBrForm] = useState({ code: '', name_bn: '', name_en: '', address: '', phone: '', manager_name: '' });
  // Center form
  const [cenForm, setCenForm] = useState({ branch_id: String(bootstrap.branches[0]?.id || 1), code: '', name_bn: '', area: '', collection_day: 'রবিবার', officer_id: String(bootstrap.staff[0]?.id || '') });

  // Member filters & modals
  const [search, setSearch] = useState('');
  const [centerFilter, setCenterFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [viewMember, setViewMember] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [editMember, setEditMember] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [idCardMember, setIdCardMember] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [ledgerData, setLedgerData] = useState<{ member: any; transactions: any[] } | null>(null);
  const [transferTarget, setTransferTarget] = useState<{ id: number; center_id: string } | null>(null);

  // 2-step Member Creation Wizard
  const [step, setStep] = useState<1 | 2>(1);
  const [memForm, setMemForm] = useState({
    admission_date: new Date().toISOString().slice(0, 10),
    member_code: `M-${Math.floor(1100 + Math.random() * 8800)}`,
    passbook_no: `PB-${Math.floor(200 + Math.random() * 799)}`,
    name_bn: '',
    name_en: '',
    category: 'সাধারণ সদস্য',
    mobile: '',
    center_id: String(bootstrap.centers[0]?.id || ''),
    branch_id: String(bootstrap.branches[0]?.id || 1),
    officer_id: String(bootstrap.staff[0]?.id || ''),
    present_address: '',
    father_or_husband: '',
    mother_name: '',
    nid: '',
    dob: '',
    occupation: '',
    nominee_name: '',
    nominee_relation: 'স্ত্রী/স্বামী',
    nominee_mobile: '',
    nominee_nid: '',
    admission_fee: '200',
    initial_savings: '500',
    photo_url: '',
  });

  // Bulk CSV Import
  const [csvText, setCsvText] = useState('M-2051,আব্দুর রহিম,01711000111,মোঃ করিম মিয়া,সাধারণ সদস্য,টাঙ্গাইল সদর,1000\nM-2052,সুমাইয়া আক্তার,01811000222,মোঃ জসিম উদ্দিন,মাসিক সঞ্চয় সদস্য,রূপসী বাজার,1500');

  // Fee / Late Fee / Service Charge form
  const [feeForm, setFeeForm] = useState({
    member_id: '',
    tx_type: route.includes('late_fee') ? 'late_fee' : route.includes('service_charge') ? 'service_charge' : 'fee',
    amount: '200',
    payment_method: 'Cash',
    note: '',
    send_sms: true,
  });

  async function loadMembers() {
    setLoading(true);
    try {
      const res = await fetch('/api/erp/data?entity=members');
      const data = await res.json();
      setMembers(data.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
  }, [route]);

  useEffect(() => {
    if (route.includes('late_fee')) setFeeForm((f) => ({ ...f, tx_type: 'late_fee' }));
    else if (route.includes('service_charge')) setFeeForm((f) => ({ ...f, tx_type: 'service_charge' }));
    else if (route.includes('fee_collection')) setFeeForm((f) => ({ ...f, tx_type: 'fee' }));
  }, [route]);

  // === BRANCHES ===
  if (route === 'branches') {
    return (
      <div>
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title"><Building2 size={18} /> নতুন শাখা / ব্রাঞ্চ তৈরি</div>
          </div>
          <form
            className="erp-form-grid-3"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await runErpAction('create_branch', brForm);
                onNotify('নতুন শাখা সফলভাবে তৈরি হয়েছে!');
                setBrForm({ code: '', name_bn: '', name_en: '', address: '', phone: '', manager_name: '' });
                await onRefreshBootstrap();
              } catch (err) {
                onNotify((err as Error).message, true);
              }
            }}
          >
            <div className="erp-field"><label>শাখা কোড</label><input className="input" placeholder="BR-04" value={brForm.code} onChange={(e) => setBrForm({ ...brForm, code: e.target.value })} /></div>
            <div className="erp-field"><label>শাখার নাম (বাংলা)*</label><input className="input" required value={brForm.name_bn} onChange={(e) => setBrForm({ ...brForm, name_bn: e.target.value })} /></div>
            <div className="erp-field"><label>শাখার নাম (ইংরেজি)</label><input className="input" value={brForm.name_en} onChange={(e) => setBrForm({ ...brForm, name_en: e.target.value })} /></div>
            <div className="erp-field"><label>শাখা ব্যবস্থাপক</label><input className="input" value={brForm.manager_name} onChange={(e) => setBrForm({ ...brForm, manager_name: e.target.value })} /></div>
            <div className="erp-field"><label>মোবাইল নম্বর</label><input className="input" value={brForm.phone} onChange={(e) => setBrForm({ ...brForm, phone: e.target.value })} /></div>
            <div className="erp-field"><label>ঠিকানা</label><input className="input" value={brForm.address} onChange={(e) => setBrForm({ ...brForm, address: e.target.value })} /></div>
            <div className="erp-field full"><button type="submit" className="btn btn-primary">শাখা সংরক্ষণ করুন</button></div>
          </form>
        </div>

        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">সকল শাখার তালিকা ({formatNumber(bootstrap.branches.length, lang)})</div>
          </div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>কোড</th><th>শাখার নাম</th><th>ম্যানেজার</th><th>ফোন</th><th>ঠিকানা</th><th>অবস্থা</th></tr></thead>
              <tbody>
                {bootstrap.branches.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.code}</strong></td>
                    <td>{b.name_bn}</td>
                    <td>{b.manager_name}</td>
                    <td>{b.phone}</td>
                    <td>{b.address}</td>
                    <td><span className="badge badge-green">সক্রিয়</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // === CENTERS ===
  if (route === 'centers' || route === 'centers/create') {
    return (
      <div>
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title"><MapPin size={18} /> নতুন কেন্দ্র / এরিয়া তৈরি করুন</div>
          </div>
          <form
            className="erp-form-grid-3"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await runErpAction('create_center', cenForm);
                onNotify('নতুন কেন্দ্র সফলভাবে যুক্ত হয়েছে!');
                setCenForm({ ...cenForm, code: '', name_bn: '', area: '' });
                await onRefreshBootstrap();
              } catch (err) {
                onNotify((err as Error).message, true);
              }
            }}
          >
            <div className="erp-field">
              <label>শাখা নির্বাচন*</label>
              <select className="select" value={cenForm.branch_id} onChange={(e) => setCenForm({ ...cenForm, branch_id: e.target.value })}>
                {bootstrap.branches.map((b) => <option key={b.id} value={b.id}>{b.name_bn}</option>)}
              </select>
            </div>
            <div className="erp-field"><label>কেন্দ্র কোড</label><input className="input" placeholder="CEN-10" value={cenForm.code} onChange={(e) => setCenForm({ ...cenForm, code: e.target.value })} /></div>
            <div className="erp-field"><label>কেন্দ্র / সমিতির নাম*</label><input className="input" required value={cenForm.name_bn} onChange={(e) => setCenForm({ ...cenForm, name_bn: e.target.value })} /></div>
            <div className="erp-field"><label>এলাকার নাম</label><input className="input" value={cenForm.area} onChange={(e) => setCenForm({ ...cenForm, area: e.target.value })} /></div>
            <div className="erp-field">
              <label>কালেকশন বার</label>
              <select className="select" value={cenForm.collection_day} onChange={(e) => setCenForm({ ...cenForm, collection_day: e.target.value })}>
                {['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শনিবার'].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="erp-field">
              <label>দায়িত্বপ্রাপ্ত মাঠকর্মী</label>
              <select className="select" value={cenForm.officer_id} onChange={(e) => setCenForm({ ...cenForm, officer_id: e.target.value })}>
                {bootstrap.staff.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.designation})</option>)}
              </select>
            </div>
            <div className="erp-field full"><button type="submit" className="btn btn-primary">কেন্দ্র সংরক্ষণ করুন</button></div>
          </form>
        </div>

        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">সকল কেন্দ্রের তালিকা ({formatNumber(bootstrap.centers.length, lang)})</div>
          </div>
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead><tr><th>কোড</th><th>কেন্দ্রের নাম</th><th>শাখা</th><th>এলাকা</th><th>কালেকশন বার</th><th>দায়িত্বপ্রাপ্ত স্টাফ</th><th>সদস্য সংখ্যা</th></tr></thead>
              <tbody>
                {bootstrap.centers.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.code}</strong></td>
                    <td>{c.name_bn}</td>
                    <td>{c.branch_name}</td>
                    <td>{c.area}</td>
                    <td><span className="badge badge-blue">{c.collection_day}</span></td>
                    <td>{c.officer_name || '—'}</td>
                    <td><strong>{formatNumber(c.member_count, lang)} জন</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // === BLANK PRINTABLE ADMISSION FORM ===
  if (route === 'members/blank_form') {
    return (
      <div className="erp-card">
        <div className="erp-card-head no-print">
          <div className="erp-card-title">ফাঁকা সদস্য ভর্তি ফর্ম (প্রিন্টযোগ্য)</div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
            <Printer size={15} /> ফর্ম প্রিন্ট করুন
          </button>
        </div>
        <div style={{ border: '2px solid #064e3b', padding: 26, borderRadius: 10 }}>
          <div style={{ textAlign: 'center', borderBottom: '2px solid #064e3b', paddingBottom: 14, marginBottom: 18 }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#064e3b' }}>{bootstrap.settings.orgNameBn}</h2>
            <p style={{ fontSize: '0.88rem' }}>{bootstrap.settings.address} · {bootstrap.settings.regNo}</p>
            <div style={{ display: 'inline-block', marginTop: 8, padding: '4px 16px', background: '#064e3b', color: '#fff', borderRadius: 6, fontWeight: 700 }}>সদস্য ভর্তি আবেদন ফর্ম</div>
          </div>
          <div className="erp-form-grid" style={{ gap: 18 }}>
            {['সদস্য নম্বর', 'পাসবই নম্বর', 'সদস্যের পূর্ণ নাম (বাংলা)', 'পিতা / স্বামীর নাম', 'মাতার নাম', 'জাতীয় পরিচয়পত্র (NID)', 'মোবাইল নম্বর', 'জন্ম তারিখ', 'পেশা', 'কেন্দ্র / এলাকা', 'বর্তমান ঠিকানা', 'নমিনীর নাম ও সম্পর্ক', 'নমিনীর মোবাইল ও NID', 'ভর্তি ফি ও প্রাথমিক সঞ্চয়'].map((lbl) => (
              <div key={lbl} style={{ borderBottom: '1px dashed #64748b', paddingBottom: 8, fontSize: '0.92rem' }}>
                <strong>{lbl}:</strong> ____________________________________
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 54, fontSize: '0.88rem', fontWeight: 700 }}>
            <div>আবেদনকারীর স্বাক্ষর</div>
            <div>মাঠকর্মীর স্বাক্ষর</div>
            <div>সভাপতি / ব্যবস্থাপকের অনুমোদন</div>
          </div>
        </div>
      </div>
    );
  }

  // === BULK CSV IMPORT ===
  if (route === 'members/import') {
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title"><Upload size={18} /> সদস্য ইমপোর্ট (এক্সেল / CSV বাল্ক আপলোড)</div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('members')}>সদস্য তালিকা দেখুন</button>
        </div>
        <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: 12 }}>
          প্রতি লাইনে কমা (,) দিয়ে ফরম্যাট: <code>সদস্য_কোড, নাম, মোবাইল, পিতা/স্বামী, ক্যাটাগরি, ঠিকানা, প্রারম্ভিক_সঞ্চয়</code>
        </p>
        <textarea className="textarea" style={{ minHeight: 160, fontFamily: 'monospace' }} value={csvText} onChange={(e) => setCsvText(e.target.value)} />
        <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              const rows = csvText
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((line) => {
                  const [member_code, name_bn, mobile, father_or_husband, category, present_address, savings_balance] = line.split(',').map((s) => s?.trim());
                  return { member_code, name_bn, mobile, father_or_husband, category, present_address, savings_balance: Number(savings_balance || 0) };
                });
              try {
                const res = await runErpAction('bulk_import_members', { rows, center_id: bootstrap.centers[0]?.id });
                onNotify(`সফলভাবে ${res.imported} জন সদস্য ইমপোর্ট করা হয়েছে!`);
                await onRefreshBootstrap();
                onNavigate('members');
              } catch (err) {
                onNotify((err as Error).message, true);
              }
            }}
          >
            <Upload size={16} /> এখনই ইমপোর্ট করুন
          </button>
        </div>
      </div>
    );
  }

  // === 2-STEP MEMBER CREATE ===
  if (route === 'members/create') {
    async function uploadMemberPhoto(file: File) {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', 'member_photo');
      const res = await fetch('/api/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.item?.url) {
        setMemForm((prev) => ({ ...prev, photo_url: data.item.url }));
        onNotify('সদস্যের ছবি আপলোড হয়েছে!');
      }
    }

    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title"><UserPlus size={18} /> নতুন সদস্য ভর্তি ফর্ম (২-ধাপ উইজার্ড)</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('members/import')}>এক্সেল/CSV ইমপোর্ট</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('members')}>সকল সদস্য দেখুন</button>
          </div>
        </div>

        <div className="erp-tabs">
          <button type="button" className={`erp-tab ${step === 1 ? 'active' : ''}`} onClick={() => setStep(1)}>
            ১. প্রাথমিক ও ঠিকানা তথ্য
          </button>
          <button type="button" className={`erp-tab ${step === 2 ? 'active' : ''}`} onClick={() => setStep(2)}>
            ২. পরিচয়পত্র (KYC), ছবি ও নমিনী
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (step === 1) {
              setStep(2);
              return;
            }
            try {
              const res = await runErpAction('create_member', memForm);
              onNotify(`নতুন সদস্য "${res.item.name_bn}" (${res.item.member_code}) সফলভাবে ভর্তি হয়েছেন!`);
              await onRefreshBootstrap();
              onNavigate('members');
            } catch (err) {
              onNotify((err as Error).message, true);
            }
          }}
        >
          {step === 1 ? (
            <div className="erp-form-grid">
              <div className="erp-field"><label>ভর্তির তারিখ*</label><input type="date" className="input" required value={memForm.admission_date} onChange={(e) => setMemForm({ ...memForm, admission_date: e.target.value })} /></div>
              <div className="erp-field"><label>সদস্য নম্বর*</label><input className="input" required value={memForm.member_code} onChange={(e) => setMemForm({ ...memForm, member_code: e.target.value })} /></div>
              <div className="erp-field"><label>পাসবই নম্বর</label><input className="input" value={memForm.passbook_no} onChange={(e) => setMemForm({ ...memForm, passbook_no: e.target.value })} /></div>
              <div className="erp-field"><label>সদস্যের পূর্ণ নাম (বাংলা)*</label><input className="input" required value={memForm.name_bn} onChange={(e) => setMemForm({ ...memForm, name_bn: e.target.value })} /></div>
              <div className="erp-field">
                <label>সদস্য ক্যাটাগরি*</label>
                <select className="select" value={memForm.category} onChange={(e) => setMemForm({ ...memForm, category: e.target.value })}>
                  {['সাধারণ সদস্য', 'মাসিক সঞ্চয় সদস্য', 'দৈনিক সঞ্চয় সদস্য', 'ঋণ গ্রহীতা সদস্য', 'বিশেষ সদস্য'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="erp-field"><label>মোবাইল নম্বর*</label><input className="input" required placeholder="017XXXXXXXX" value={memForm.mobile} onChange={(e) => setMemForm({ ...memForm, mobile: e.target.value })} /></div>
              <div className="erp-field">
                <label>সদস্যের কেন্দ্র / এলাকা*</label>
                <select className="select" value={memForm.center_id} onChange={(e) => setMemForm({ ...memForm, center_id: e.target.value })}>
                  {bootstrap.centers.map((c) => <option key={c.id} value={c.id}>{c.name_bn} ({c.area})</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label>দায়িত্বপ্রাপ্ত মাঠকর্মী</label>
                <select className="select" value={memForm.officer_id} onChange={(e) => setMemForm({ ...memForm, officer_id: e.target.value })}>
                  {bootstrap.staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </div>
              <div className="erp-field full"><label>বর্তমান ঠিকানা</label><textarea className="textarea" value={memForm.present_address} onChange={(e) => setMemForm({ ...memForm, present_address: e.target.value })} /></div>
              <div className="erp-field full"><button type="submit" className="btn btn-primary">সংরক্ষণ ও পরবর্তী ধাপ (KYC ও নমিনী) →</button></div>
            </div>
          ) : (
            <div className="erp-form-grid">
              <div className="erp-field"><label>পিতা / স্বামীর নাম</label><input className="input" value={memForm.father_or_husband} onChange={(e) => setMemForm({ ...memForm, father_or_husband: e.target.value })} /></div>
              <div className="erp-field"><label>মাতার নাম</label><input className="input" value={memForm.mother_name} onChange={(e) => setMemForm({ ...memForm, mother_name: e.target.value })} /></div>
              <div className="erp-field"><label>জাতীয় পরিচয়পত্র (NID)</label><input className="input" value={memForm.nid} onChange={(e) => setMemForm({ ...memForm, nid: e.target.value })} /></div>
              <div className="erp-field"><label>পেশা</label><input className="input" value={memForm.occupation} onChange={(e) => setMemForm({ ...memForm, occupation: e.target.value })} /></div>
              <div className="erp-field"><label>নমিনীর নাম</label><input className="input" value={memForm.nominee_name} onChange={(e) => setMemForm({ ...memForm, nominee_name: e.target.value })} /></div>
              <div className="erp-field"><label>নমিনীর সাথে সম্পর্ক</label><input className="input" value={memForm.nominee_relation} onChange={(e) => setMemForm({ ...memForm, nominee_relation: e.target.value })} /></div>
              <div className="erp-field"><label>নমিনীর মোবাইল</label><input className="input" value={memForm.nominee_mobile} onChange={(e) => setMemForm({ ...memForm, nominee_mobile: e.target.value })} /></div>
              <div className="erp-field"><label>ভর্তি ফি (টাকা)</label><input type="number" className="input" value={memForm.admission_fee} onChange={(e) => setMemForm({ ...memForm, admission_fee: e.target.value })} /></div>
              <div className="erp-field"><label>প্রারম্ভিক সঞ্চয় জমা (টাকা)</label><input type="number" className="input" value={memForm.initial_savings} onChange={(e) => setMemForm({ ...memForm, initial_savings: e.target.value })} /></div>
              <div className="erp-field">
                <label>সদস্যের ছবি আপলোড</label>
                <input type="file" accept="image/*" className="input" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadMemberPhoto(f); }} />
                {memForm.photo_url && <img src={memForm.photo_url} alt="Member" style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', marginTop: 8 }} />}
              </div>
              <div className="erp-field full" style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>← পূর্ববর্তী ধাপ</button>
                <button type="submit" className="btn btn-primary">সদস্য ভর্তি সম্পন্ন করুন</button>
              </div>
            </div>
          )}
        </form>
      </div>
    );
  }

  // === FEE / LATE FEE / SERVICE CHARGE COLLECTION ===
  if (route === 'members/fee_collection' || route === 'members/late_fee_collection' || route === 'members/service_charges') {
    const title =
      feeForm.tx_type === 'late_fee'
        ? 'বিলম্ব চার্জ (লেট ফি) কালেকশন'
        : feeForm.tx_type === 'service_charge'
          ? 'সার্ভিস চার্জ কালেকশন'
          : 'সমিতি ফি / ভর্তি ফি কালেকশন';
    return (
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title"><CreditCard size={18} /> {title}</div>
        </div>
        <form
          className="erp-form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await runErpAction('savings_transaction', feeForm);
              onNotify(`${title} সফল! রসিদ নং: ${res.receiptNo}`);
              onPrintReceipt({
                title,
                receiptNo: res.receiptNo,
                date: new Date().toISOString().slice(0, 10),
                memberName: res.memberName,
                amount: Number(feeForm.amount),
                method: feeForm.payment_method,
                note: feeForm.note,
              });
              await onRefreshBootstrap();
            } catch (err) {
              onNotify((err as Error).message, true);
            }
          }}
        >
          <div className="erp-field">
            <label>সদস্য নির্বাচন*</label>
            <select className="select" required value={feeForm.member_id} onChange={(e) => setFeeForm({ ...feeForm, member_id: e.target.value })}>
              <option value="">— সদস্য সিলেক্ট করুন —</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.member_code} — {m.name_bn} ({m.mobile})</option>)}
            </select>
          </div>
          <div className="erp-field"><label>টাকার পরিমাণ*</label><input type="number" className="input" required value={feeForm.amount} onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })} /></div>
          <div className="erp-field">
            <label>পেমেন্ট মাধ্যম</label>
            <select className="select" value={feeForm.payment_method} onChange={(e) => setFeeForm({ ...feeForm, payment_method: e.target.value })}>
              {['Cash', 'bKash', 'Nagad', 'Bank Transfer'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="erp-field"><label>বর্ণনা / মন্তব্য</label><input className="input" value={feeForm.note} onChange={(e) => setFeeForm({ ...feeForm, note: e.target.value })} placeholder="যেমন: বার্ষিক সমিতি ফি ২০২৬" /></div>
          <div className="erp-field full">
            <button type="submit" className="btn btn-primary">কালেকশন সংরক্ষণ ও রসিদ প্রিন্ট</button>
          </div>
        </form>
      </div>
    );
  }

  // === MEMBER LIST & PROFILE ===
  const filtered = members.filter((m) => {
    const matchS = !search || `${m.member_code} ${m.name_bn} ${m.mobile} ${m.nid}`.toLowerCase().includes(search.toLowerCase());
    const matchC = centerFilter === 'all' || String(m.center_id) === centerFilter;
    const matchSt = statusFilter === 'all' || m.status === statusFilter;
    return matchS && matchC && matchSt;
  });

  return (
    <div className="erp-card">
      <div className="erp-card-head">
        <div className="erp-card-title">সদস্যের তালিকা ({formatNumber(filtered.length, lang)} জন)</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('members/create')}>
            <UserPlus size={15} /> নতুন সদস্য ভর্তি
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => window.print()}>
            <Printer size={15} /> প্রিন্ট
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() =>
              exportToExcelCSV(
                'members-list',
                ['সদস্য কোড', 'নাম', 'মোবাইল', 'কেন্দ্র', 'পিতা/স্বামী', 'সঞ্চয় স্থিতি', 'ঋণ বকেয়া', 'অবস্থা'],
                filtered.map((m) => [m.member_code, m.name_bn, m.mobile, m.center_name, m.father_or_husband, m.savings_balance, m.loan_due, m.status])
              )
            }
          >
            <Download size={15} /> এক্সেল ডাউনলোড
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="erp-form-grid-3 no-print" style={{ marginBottom: 14 }}>
        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 10, top: 12, color: '#64748b' }} />
          <input className="input" style={{ paddingLeft: 32 }} placeholder="নাম / কোড / মোবাইল / NID খুঁজুন..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="select" value={centerFilter} onChange={(e) => setCenterFilter(e.target.value)}>
          <option value="all">সকল কেন্দ্র</option>
          {bootstrap.centers.map((c) => <option key={c.id} value={String(c.id)}>{c.name_bn}</option>)}
        </select>
        <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">সকল অবস্থা</option>
          <option value="active">চলমান (Active)</option>
          <option value="inactive">নিষ্ক্রিয় (Inactive)</option>
        </select>
      </div>

      {loading ? (
        <p>সদস্য তালিকা লোড হচ্ছে...</p>
      ) : (
        <div className="erp-table-wrap">
          <table className="erp-table">
            <thead>
              <tr>
                <th>#</th>
                <th>সদস্য নম্বর</th>
                <th>সদস্যের নাম</th>
                <th>মোবাইল</th>
                <th>কেন্দ্র / এলাকা</th>
                <th>সঞ্চয় ব্যালেন্স</th>
                <th>বকেয়া ঋণ</th>
                <th>অবস্থা</th>
                <th className="no-print">কার্যক্রম</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m, idx) => (
                <tr key={m.id}>
                  <td>{formatNumber(idx + 1, lang)}</td>
                  <td><strong>{m.member_code}</strong><div style={{ fontSize: '0.74rem', color: '#64748b' }}>{m.passbook_no}</div></td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{m.name_bn}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{m.father_or_husband}</div>
                  </td>
                  <td>{m.mobile}</td>
                  <td>{m.center_name || '—'}</td>
                  <td><strong style={{ color: '#047857' }}>{formatMoney(m.savings_balance, lang)}</strong></td>
                  <td><strong style={{ color: Number(m.loan_due) > 0 ? '#dc2626' : '#64748b' }}>{formatMoney(m.loan_due, lang)}</strong></td>
                  <td>
                    <span className={`badge ${m.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                      {m.status === 'active' ? 'চলমান' : 'নিষ্ক্রিয়'}
                    </span>
                  </td>
                  <td className="no-print">
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-outline btn-sm" title="পূর্ণ প্রোফাইল ও পাসবই" onClick={() => setViewMember(m)}>
                        <Eye size={13} />
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" title="সম্পাদনা (Edit)" onClick={() => setEditMember({ ...m })}>
                        <Pencil size={13} color="#2563eb" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        title="পূর্ণাঙ্গ লেজার ও স্টেটমেন্ট"
                        onClick={async () => {
                          const r = await fetch(`/api/erp/data?entity=member_ledger&member_id=${m.id}`);
                          const d = await r.json();
                          setLedgerData({ member: m, transactions: d.transactions || [] });
                        }}
                      >
                        <FileText size={13} color="#059669" />
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" title="সদস্য ID কার্ড" onClick={() => setIdCardMember(m)}>
                        <BadgeCheck size={13} color="#7c3aed" />
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" title="কেন্দ্র স্থানান্তর" onClick={() => setTransferTarget({ id: m.id, center_id: String(m.center_id || '') })}>
                        <ArrowRightLeft size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        title="সক্রিয়/নিষ্ক্রিয়"
                        onClick={async () => {
                          try {
                            await runErpAction('toggle_member_status', { id: m.id, status: m.status });
                            onNotify('সদস্যের অবস্থা পরিবর্তন করা হয়েছে');
                            loadMembers();
                            onRefreshBootstrap();
                          } catch (err) {
                            onNotify((err as Error).message, true);
                          }
                        }}
                      >
                        {m.status === 'active' ? <XCircle size={13} color="#d97706" /> : <CheckCircle2 size={13} color="#059669" />}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        title="ডিলিট (Delete)"
                        onClick={async () => {
                          if (!confirm(`আপনি কি নিশ্চিত "${m.name_bn}" কে মুছে ফেলতে চান?`)) return;
                          try {
                            await runErpAction('delete_member', { id: m.id });
                            onNotify('সদস্য সফলভাবে মুছে ফেলা হয়েছে');
                            loadMembers();
                            onRefreshBootstrap();
                          } catch (err) {
                            onNotify((err as Error).message, true);
                          }
                        }}
                      >
                        <Trash2 size={13} color="#dc2626" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MEMBER EDIT MODAL */}
      {editMember && (
        <div className="erp-modal-backdrop" onClick={() => setEditMember(null)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 14, fontWeight: 800 }}>সদস্যের তথ্য সম্পাদনা — {editMember.member_code}</h3>
            <form
              className="erp-form-grid"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await runErpAction('update_member', editMember);
                  onNotify('সদস্যের তথ্য সফলভাবে আপডেট হয়েছে!');
                  setEditMember(null);
                  loadMembers();
                } catch (err) {
                  onNotify((err as Error).message, true);
                }
              }}
            >
              <div className="erp-field"><label>নাম*</label><input className="input" required value={editMember.name_bn || ''} onChange={(e) => setEditMember({ ...editMember, name_bn: e.target.value })} /></div>
              <div className="erp-field"><label>মোবাইল*</label><input className="input" required value={editMember.mobile || ''} onChange={(e) => setEditMember({ ...editMember, mobile: e.target.value })} /></div>
              <div className="erp-field"><label>পিতা/স্বামী</label><input className="input" value={editMember.father_or_husband || ''} onChange={(e) => setEditMember({ ...editMember, father_or_husband: e.target.value })} /></div>
              <div className="erp-field"><label>এনআইডি</label><input className="input" value={editMember.nid || ''} onChange={(e) => setEditMember({ ...editMember, nid: e.target.value })} /></div>
              <div className="erp-field"><label>পেশা</label><input className="input" value={editMember.occupation || ''} onChange={(e) => setEditMember({ ...editMember, occupation: e.target.value })} /></div>
              <div className="erp-field"><label>নমিনী</label><input className="input" value={editMember.nominee_name || ''} onChange={(e) => setEditMember({ ...editMember, nominee_name: e.target.value })} /></div>
              <div className="erp-field full"><label>ঠিকানা</label><input className="input" value={editMember.present_address || ''} onChange={(e) => setEditMember({ ...editMember, present_address: e.target.value })} /></div>
              <div className="erp-field full" style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary">আপডেট সংরক্ষণ</button>
                <button type="button" className="btn btn-outline" onClick={() => setEditMember(null)}>বাতিল</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MEMBER ID CARD MODAL */}
      {idCardMember && (
        <div className="erp-modal-backdrop" onClick={() => setIdCardMember(null)}>
          <div className="erp-modal" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ border: '2px solid #064e3b', borderRadius: 14, overflow: 'hidden', textAlign: 'center' }}>
              <div style={{ background: 'linear-gradient(135deg,#083c30,#059669)', color: '#fff', padding: 14 }}>
                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{bootstrap.settings.orgNameBn}</div>
                <div style={{ fontSize: '0.73rem', color: '#a7f3d0' }}>সদস্য পরিচয়পত্র (MEMBER ID CARD)</div>
              </div>
              <div style={{ padding: 18 }}>
                {idCardMember.photo_url ? (
                  <img src={idCardMember.photo_url} alt={idCardMember.name_bn} style={{ width: 72, height: 72, borderRadius: '50%', objectFit: 'cover', margin: '0 auto 10px', border: '2px solid #059669' }} />
                ) : (
                  <div style={{ width: 68, height: 68, borderRadius: '50%', background: '#dcfce7', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontSize: '1.6rem', fontWeight: 800 }}>
                    {idCardMember.name_bn?.charAt(0)}
                  </div>
                )}
                <h3 style={{ fontWeight: 800 }}>{idCardMember.name_bn}</h3>
                <div className="badge badge-green" style={{ margin: '5px 0 10px' }}>{idCardMember.member_code} · {idCardMember.passbook_no}</div>
                <div style={{ fontSize: '0.83rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div><strong>পিতা/স্বামী:</strong> {idCardMember.father_or_husband || '—'}</div>
                  <div><strong>কেন্দ্র:</strong> {idCardMember.center_name || '—'}</div>
                  <div><strong>মোবাইল:</strong> {idCardMember.mobile}</div>
                  <div><strong>এনআইডি:</strong> {idCardMember.nid || '—'}</div>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 14 }} className="no-print">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}><Printer size={14} /> ID কার্ড প্রিন্ট</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setIdCardMember(null)}>বন্ধ</button>
            </div>
          </div>
        </div>
      )}

      {/* FULL MEMBER LEDGER / STATEMENT MODAL */}
      {ledgerData && (
        <div className="erp-modal-backdrop" onClick={() => setLedgerData(null)}>
          <div className="erp-modal" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 style={{ fontWeight: 800 }}>সদস্য লেনদেন স্টেটমেন্ট — {ledgerData.member.name_bn} ({ledgerData.member.member_code})</h3>
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>সঞ্চয় স্থিতি: {formatMoney(ledgerData.member.savings_balance, lang)} · বকেয়া ঋণ: {formatMoney(ledgerData.member.loan_due, lang)}</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }} className="no-print">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}><Printer size={14} /> প্রিন্ট</button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => exportToExcelCSV(`statement-${ledgerData.member.member_code}`, ['তারিখ', 'খাত', 'রসিদ', 'পরিমাণ', 'মাধ্যম', 'মন্তব্য'], ledgerData.transactions.map((t) => [t.tx_date, t.category, t.receipt_no, t.amount, t.payment_method, t.note]))}
                >
                  <Download size={14} /> এক্সেল
                </button>
              </div>
            </div>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead><tr><th>তারিখ</th><th>খাত / বিবরণ</th><th>রসিদ নং</th><th>টাকা</th><th>মাধ্যম</th><th>মন্তব্য</th></tr></thead>
                <tbody>
                  {ledgerData.transactions.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748b' }}>কোনো লেনদেন পাওয়া যায়নি</td></tr>
                  ) : (
                    ledgerData.transactions.map((t, idx) => (
                      <tr key={idx}>
                        <td>{formatDateBn(t.tx_date, lang)}</td>
                        <td><strong>{t.category}</strong></td>
                        <td>{t.receipt_no}</td>
                        <td><strong>{formatMoney(t.amount, lang)}</strong></td>
                        <td>{t.payment_method}</td>
                        <td>{t.note}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 14, textAlign: 'right' }} className="no-print">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setLedgerData(null)}>বন্ধ করুন</button>
            </div>
          </div>
        </div>
      )}

      {/* MEMBER PROFILE & PASSBOOK MODAL */}
      {viewMember && (
        <div className="erp-modal-backdrop" onClick={() => setViewMember(null)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
              <div>
                <h3 style={{ fontWeight: 800 }}>{viewMember.name_bn} ({viewMember.member_code})</h3>
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>পাসবই: {viewMember.passbook_no} · ভর্তির তারিখ: {formatDateBn(viewMember.admission_date, lang)}</div>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> পাসবই প্রিন্ট
              </button>
            </div>
            <div className="erp-form-grid" style={{ marginBottom: 14 }}>
              <div><strong>মোবাইল:</strong> {viewMember.mobile}</div>
              <div><strong>কেন্দ্র:</strong> {viewMember.center_name}</div>
              <div><strong>পিতা/স্বামী:</strong> {viewMember.father_or_husband}</div>
              <div><strong>এনআইডি:</strong> {viewMember.nid || '—'}</div>
              <div><strong>নমিনী:</strong> {viewMember.nominee_name} ({viewMember.nominee_relation})</div>
              <div><strong>ঠিকানা:</strong> {viewMember.present_address}</div>
            </div>
            <div className="pub-grid-4" style={{ gap: 10, marginBottom: 16 }}>
              <div style={{ background: '#ecfdf5', padding: 10, borderRadius: 10 }}>
                <small>সঞ্চয় ব্যালেন্স</small>
                <div style={{ fontWeight: 800, color: '#047857' }}>{formatMoney(viewMember.savings_balance, lang)}</div>
              </div>
              <div style={{ background: '#fef2f2', padding: 10, borderRadius: 10 }}>
                <small>বকেয়া ঋণ</small>
                <div style={{ fontWeight: 800, color: '#dc2626' }}>{formatMoney(viewMember.loan_due, lang)}</div>
              </div>
              <div style={{ background: '#eff6ff', padding: 10, borderRadius: 10 }}>
                <small>মোট DPS</small>
                <div style={{ fontWeight: 800, color: '#1d4ed8' }}>{formatMoney(viewMember.dps_balance, lang)}</div>
              </div>
              <div style={{ background: '#fffbeb', padding: 10, borderRadius: 10 }}>
                <small>মোট FDR / শেয়ার</small>
                <div style={{ fontWeight: 800, color: '#b45309' }}>{formatMoney(Number(viewMember.fdr_balance || 0) + Number(viewMember.share_balance || 0), lang)}</div>
              </div>
            </div>
            <button type="button" className="btn btn-outline" onClick={() => setViewMember(null)}>বন্ধ করুন</button>
          </div>
        </div>
      )}

      {/* TRANSFER MODAL */}
      {transferTarget && (
        <div className="erp-modal-backdrop" onClick={() => setTransferTarget(null)}>
          <div className="erp-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 12 }}>সদস্য কেন্দ্র স্থানান্তর</h3>
            <select className="select" value={transferTarget.center_id} onChange={(e) => setTransferTarget({ ...transferTarget, center_id: e.target.value })}>
              {bootstrap.centers.map((c) => <option key={c.id} value={c.id}>{c.name_bn}</option>)}
            </select>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  await runErpAction('transfer_member', transferTarget);
                  onNotify('সদস্যের কেন্দ্র সফলভাবে স্থানান্তর হয়েছে!');
                  setTransferTarget(null);
                  loadMembers();
                }}
              >
                স্থানান্তর নিশ্চিত করুন
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setTransferTarget(null)}>বাতিল</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
