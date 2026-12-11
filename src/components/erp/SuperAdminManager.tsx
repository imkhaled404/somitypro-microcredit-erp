'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Plus, ArrowRightCircle, ShieldAlert, CheckCircle2, Globe } from 'lucide-react';
import { formatMoney, formatNumber } from '@/lib/format';

interface TenantRow {
  id: number;
  slug: string;
  name_bn: string;
  plan_name: string;
  max_members: number;
  owner_phone: string;
  status: string;
  expires_at: string;
  member_count: number;
  staff_count: number;
  total_savings: number;
  total_due_loans: number;
}

export default function SuperAdminManager({
  lang,
  currentTenantId,
  onNotify,
  onNavigate,
}: {
  lang: 'bn' | 'en';
  currentTenantId: number;
  onNotify: (msg: string, isError?: boolean) => void;
  onNavigate: (route: string) => void;
}) {
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name_bn: '',
    slug: '',
    plan_name: 'স্ট্যান্ডার্ড',
    max_members: '2500',
    owner_phone: '',
    address: '',
    admin_name: 'সমিতি এডমিন',
    admin_username: 'demo',
    admin_password: '123456',
  });

  async function loadTenants() {
    setLoading(true);
    try {
      const res = await fetch('/api/tenants');
      const data = await res.json();
      if (res.ok) setTenants(data.tenants || []);
      else onNotify(data.error || 'লোড ব্যর্থ হয়েছে', true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTenants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function switchTenant(tenantId: number) {
    const res = await fetch('/api/tenants/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenant_id: tenantId }),
    });
    const data = await res.json();
    if (res.ok && data.redirectUrl) {
      window.location.href = data.redirectUrl;
    } else {
      onNotify(data.error || 'সুইচ ব্যর্থ হয়েছে', true);
    }
  }

  async function toggleStatus(t: TenantRow) {
    const nextStatus = t.status === 'active' ? 'suspended' : 'active';
    const res = await fetch('/api/tenants', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: t.id, status: nextStatus }),
    });
    if (res.ok) {
      onNotify(`${t.name_bn} → ${nextStatus === 'active' ? 'সক্রিয়' : 'স্থগিত (Suspended)'} করা হয়েছে`);
      loadTenants();
    }
  }

  async function upgradePlan(t: TenantRow, plan_name: string, max_members: number) {
    const res = await fetch('/api/tenants', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: t.id, plan_name, max_members }),
    });
    if (res.ok) {
      onNotify(`${t.name_bn} এর প্যাকেজ "${plan_name}"-এ আপডেট হয়েছে`);
      loadTenants();
    }
  }

  const totalMembersAll = tenants.reduce((a, t) => a + Number(t.member_count || 0), 0);
  const totalSavingsAll = tenants.reduce((a, t) => a + Number(t.total_savings || 0), 0);
  const totalLoansAll = tenants.reduce((a, t) => a + Number(t.total_due_loans || 0), 0);

  return (
    <div>
      <div className="erp-hero-card" style={{ padding: '18px 22px' }}>
        <div>
          <span className="badge badge-amber">SaaS MASTER SUPER ADMIN</span>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: 6 }}>
            মাল্টি-টেন্যান্ট মাস্টার কন্ট্রোল প্যানেল (সকল সমবায় সমিতি ব্যবস্থাপনা)
          </h2>
          <p style={{ color: '#a7f3d0', fontSize: '0.88rem' }}>
            এখান থেকে নতুন সমিতি তৈরি, ১-ক্লিকে যেকোনো সমিতির ড্যাশবোর্ডে প্রবেশ, প্যাকেজ/সদস্য সীমা আপগ্রেড এবং সাসপেন্ড নিয়ন্ত্রণ করুন।
          </p>
        </div>
        <button type="button" className="btn btn-amber" onClick={() => onNavigate('cms')}>
          <Globe size={16} /> মূল ওয়েবসাইট CMS কন্ট্রোল
        </button>
      </div>

      <div className="erp-kpi-grid">
        <div className="erp-kpi-card kpi-teal"><span>মোট নিবন্ধিত সমিতি</span><strong style={{ fontSize: '1.7rem' }}>{formatNumber(tenants.length, lang)} টি</strong></div>
        <div className="erp-kpi-card kpi-emerald"><span>সর্বমোট সদস্য (সকল সমিতি)</span><strong style={{ fontSize: '1.7rem' }}>{formatNumber(totalMembersAll, lang)} জন</strong></div>
        <div className="erp-kpi-card kpi-indigo"><span>সর্বমোট সঞ্চয় পোর্টফোলিও</span><strong style={{ fontSize: '1.3rem' }}>{formatMoney(totalSavingsAll, lang)}</strong></div>
        <div className="erp-kpi-card kpi-coral"><span>সর্বমোট চলমান ঋণ</span><strong style={{ fontSize: '1.3rem' }}>{formatMoney(totalLoansAll, lang)}</strong></div>
      </div>

      <div className="erp-card">
        <div className="erp-card-head"><div className="erp-card-title"><Plus size={18} /> নতুন সমবায় সমিতি (Tenant) তৈরি করুন</div></div>
        <form
          className="erp-form-grid-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch('/api/tenants', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(form),
            });
            const data = await res.json();
            if (res.ok) {
              onNotify(`নতুন সমিতি "${data.tenant.name_bn}" (/app/${data.tenant.slug}) সফলভাবে তৈরি হয়েছে!`);
              setForm({ ...form, name_bn: '', slug: '', owner_phone: '', address: '' });
              loadTenants();
            } else {
              onNotify(data.error || 'তৈরি ব্যর্থ হয়েছে', true);
            }
          }}
        >
          <div className="erp-field"><label>সমিতির নাম (বাংলা)*</label><input className="input" required value={form.name_bn} onChange={(e) => setForm({ ...form, name_bn: e.target.value })} placeholder="যেমন: যমুনা সমবায় সমিতি" /></div>
          <div className="erp-field"><label>ইউনিক স্লাগ (Slug)*</label><input className="input" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} placeholder="jamuna" /></div>
          <div className="erp-field">
            <label>প্যাকেজ প্ল্যান</label>
            <select className="select" value={form.plan_name} onChange={(e) => setForm({ ...form, plan_name: e.target.value, max_members: e.target.value === 'স্টার্টার' ? '500' : e.target.value === 'স্ট্যান্ডার্ড' ? '2500' : e.target.value === 'প্রফেশনাল' ? '7500' : '20000' })}>
              <option value="স্টার্টার">স্টার্টার (৫০০)</option>
              <option value="স্ট্যান্ডার্ড">স্ট্যান্ডার্ড (২,৫০০)</option>
              <option value="প্রফেশনাল">প্রফেশনাল (৭,৫০০)</option>
              <option value="এন্টারপ্রাইজ">এন্টারপ্রাইজ (২০,০০০)</option>
            </select>
          </div>
          <div className="erp-field"><label>এডমিন ইউজারনেম</label><input className="input" value={form.admin_username} onChange={(e) => setForm({ ...form, admin_username: e.target.value })} /></div>
          <div className="erp-field"><label>এডমিন পাসওয়ার্ড</label><input className="input" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} /></div>
          <div className="erp-field"><label>মোবাইল নম্বর</label><input className="input" value={form.owner_phone} onChange={(e) => setForm({ ...form, owner_phone: e.target.value })} /></div>
          <div className="erp-field full"><button type="submit" className="btn btn-primary">নতুন সমিতি চালু করুন</button></div>
        </form>
      </div>

      <div className="erp-card">
        <div className="erp-card-head"><div className="erp-card-title"><Building2 size={18} /> সকল নিবন্ধিত সমবায় সমিতি ({tenants.length})</div></div>
        {loading ? <p>লোড হচ্ছে...</p> : (
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>সমিতির নাম ও লিংক</th>
                  <th>প্যাকেজ ও সীমা</th>
                  <th>সদস্য / স্টাফ</th>
                  <th>সঞ্চয় ও ঋণ</th>
                  <th>অবস্থা</th>
                  <th>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((t) => (
                  <tr key={t.id} style={t.id === currentTenantId ? { background: '#ecfdf5' } : undefined}>
                    <td>
                      <strong>{t.name_bn}</strong>
                      <div style={{ fontSize: '0.76rem', color: '#059669', fontWeight: 700 }}>/app/{t.slug}/dashboard</div>
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ padding: '4px 8px', fontSize: '0.8rem', width: 135 }}
                        value={t.plan_name}
                        onChange={(e) => upgradePlan(t, e.target.value, e.target.value === 'স্টার্টার' ? 500 : e.target.value === 'স্ট্যান্ডার্ড' ? 2500 : e.target.value === 'প্রফেশনাল' ? 7500 : 20000)}
                      >
                        <option value="স্টার্টার">স্টার্টার (৫০০)</option>
                        <option value="স্ট্যান্ডার্ড">স্ট্যান্ডার্ড (২,৫০০)</option>
                        <option value="প্রফেশনাল">প্রফেশনাল (৭,৫০০)</option>
                        <option value="এন্টারপ্রাইজ">এন্টারপ্রাইজ (২০,০০০)</option>
                      </select>
                      <div style={{ fontSize: '0.73rem', color: '#64748b' }}>সর্বোচ্চ: {formatNumber(t.max_members, lang)}</div>
                    </td>
                    <td>{formatNumber(t.member_count, lang)} সদস্য · {formatNumber(t.staff_count, lang)} স্টাফ</td>
                    <td>
                      <div style={{ color: '#047857', fontWeight: 700 }}>{formatMoney(t.total_savings, lang)}</div>
                      <div style={{ fontSize: '0.75rem', color: '#dc2626' }}>ঋণ: {formatMoney(t.total_due_loans, lang)}</div>
                    </td>
                    <td>
                      <span className={`badge ${t.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                        {t.status === 'active' ? 'সক্রিয়' : 'স্থগিত'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => switchTenant(t.id)}>
                          <ArrowRightCircle size={14} /> {t.id === currentTenantId ? 'বর্তমান' : 'প্রবেশ করুন'}
                        </button>
                        {t.id !== 1 && (
                          <button type="button" className={`btn btn-sm ${t.status === 'active' ? 'btn-danger' : 'btn-outline'}`} onClick={() => toggleStatus(t)}>
                            {t.status === 'active' ? <><ShieldAlert size={13} /> স্থগিত</> : <><CheckCircle2 size={13} /> চালু</>}
                          </button>
                        )}
                      </div>
                    </td>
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
