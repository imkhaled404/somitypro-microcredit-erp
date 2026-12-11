'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, User, LogIn, ShieldCheck, ArrowLeft, CheckCircle2, Building2, UserPlus } from 'lucide-react';

interface TenantItem {
  id: number;
  slug: string;
  name_bn: string;
  plan_name: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantItem[]>([
    { id: 1, slug: 'shapla', name_bn: 'শাপলা সমবায় সমিতি লিঃ', plan_name: 'এন্টারপ্রাইজ' },
    { id: 2, slug: 'padma', name_bn: 'পদ্মা ক্ষুদ্রঋণ ও সঞ্চয় সমিতি', plan_name: 'প্রফেশনাল' },
  ]);
  const [tenantSlug, setTenantSlug] = useState('shapla');
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/tenants?mode=public')
      .then((r) => r.json())
      .then((d) => {
        if (d.tenants?.length) setTenants(d.tenants);
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantSlug, username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'লগইন ব্যর্থ হয়েছে');
        setLoading(false);
        return;
      }
      router.push(data.redirectUrl || `/app/${tenantSlug}/dashboard`);
      router.refresh();
    } catch {
      setError('নেটওয়ার্ক ত্রুটি হয়েছে');
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-left">
        <div>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#a7f3d0', fontWeight: 600, marginBottom: 34 }}>
            <ArrowLeft size={17} /> মূল ওয়েবসাইটে ফিরে যান
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ width: 52, height: 52, borderRadius: 14, background: '#10b981', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.3rem' }}>
              SP
            </div>
            <div>
              <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#fff' }}>SomityPro Multi-Tenant SaaS</h1>
              <div style={{ color: '#6ee7b7', fontSize: '0.9rem' }}>ডিজিটাল কোর ব্যাংকিং, সুপার এডমিন ও ওয়েবসাইট CMS</div>
            </div>
          </div>

          <h2 style={{ fontSize: '1.95rem', fontWeight: 800, lineHeight: 1.25, margin: '24px 0 14px', color: '#fff' }}>
            প্রতিটি সমবায় সমিতির জন্য আলাদা নিরাপদ ক্লাউড প্যানেল
          </h2>
          <p style={{ color: '#a7f3d0', maxWidth: 480, marginBottom: 24 }}>
            আপনার সমিতি নির্বাচন করে লগইন করুন অথবা নতুন সমবায় সমিতি রেজিস্ট্রেশন করে সাথে সাথে নিজস্ব `/app/[slug]/dashboard` চালু করুন।
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              'Multi-Tenant আইসোলেশন (শাপলা, পদ্মা বা যেকোনো নতুন সমিতি)',
              'Master Super Admin প্যানেল থেকে সব সমিতি ও প্যাকেজ কন্ট্রোল',
              '২৩টি পূর্ণাঙ্গ মডিউল, কিস্তি শিডিউল, জার্নাল ও ক্যাশ ক্লোজিং',
              'কঠোর Role-Based Permission ও ১৩-ট্যাব ওয়েবসাইট CMS',
            ].map((t, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.92rem' }}>
                <CheckCircle2 size={18} color="#fbbf24" />
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: '0.82rem', color: '#6ee7b7', borderTop: '1px solid rgba(110,231,183,0.2)', paddingTop: 16 }}>
          Multi-Tenant SaaS v4.0 · Neon PostgreSQL + SSL Secured
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div style={{ width: 52, height: 52, borderRadius: 14, background: '#dcfce7', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
              <ShieldCheck size={28} />
            </div>
            <h2 style={{ fontSize: '1.42rem', fontWeight: 800, color: '#0f172a' }}>সমিতি প্যানেল লগইন</h2>
            <p style={{ fontSize: '0.86rem', color: '#64748b' }}>আপনার সমিতি ও ইউজার তথ্য দিয়ে প্রবেশ করুন</p>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '10px 12px', borderRadius: 10, fontSize: '0.86rem', marginBottom: 14, fontWeight: 600 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div className="erp-field">
              <label>সমিতি নির্বাচন করুন (Tenant)</label>
              <div style={{ position: 'relative' }}>
                <Building2 size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748b' }} />
                <select className="select" style={{ paddingLeft: 36 }} value={tenantSlug} onChange={(e) => setTenantSlug(e.target.value)}>
                  {tenants.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.name_bn} (/app/{t.slug})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="erp-field">
              <label>ইউজারনেম</label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748b' }} />
                <input className="input" style={{ paddingLeft: 36 }} value={username} onChange={(e) => setUsername(e.target.value)} required />
              </div>
            </div>
            <div className="erp-field">
              <label>পাসওয়ার্ড</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748b' }} />
                <input type="password" className="input" style={{ paddingLeft: 36 }} value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '11px 16px' }}>
              <LogIn size={18} /> {loading ? 'যাচাই হচ্ছে...' : 'ড্যাশবোর্ডে প্রবেশ করুন'}
            </button>
          </form>

          <div style={{ marginTop: 18, padding: 13, background: '#f2f8f5', borderRadius: 12, border: '1px solid #d5e6de' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#065f46', marginBottom: 8 }}>
              ১-ক্লিক ডেমো রোল ও টেন্যান্ট সিলেক্ট (পাস: 123456)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setTenantSlug('shapla'); setUsername('demo'); setPassword('123456'); }}>
                সুপার এডমিন (shapla)
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setTenantSlug('padma'); setUsername('demo'); setPassword('123456'); }}>
                পদ্মা সমিতি (padma)
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setTenantSlug('shapla'); setUsername('officer1'); setPassword('123456'); }}>
                মাঠকর্মী (RBAC টেস্ট)
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setTenantSlug('shapla'); setUsername('accountant'); setPassword('123456'); }}>
                একাউন্ট্যান্ট (RBAC)
              </button>
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Link href="/register" className="btn btn-outline btn-sm" style={{ width: '100%' }}>
              <UserPlus size={15} /> নতুন সমবায় সমিতি রেজিস্ট্রেশন করুন →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
