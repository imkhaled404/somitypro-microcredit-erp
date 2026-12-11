'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Building2, ArrowLeft, CheckCircle2, Rocket } from 'lucide-react';

export default function RegisterSocietyPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name_bn: '',
    slug: '',
    plan_name: 'স্ট্যান্ডার্ড',
    owner_phone: '',
    owner_email: '',
    address: '',
    admin_name: '',
    admin_username: 'admin',
    admin_password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'রেজিস্ট্রেশন ব্যর্থ হয়েছে');
        setLoading(false);
        return;
      }
      router.push(data.redirectUrl);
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
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#a7f3d0', fontWeight: 600, marginBottom: 28 }}>
            <ArrowLeft size={17} /> মূল ওয়েবসাইটে ফিরে যান
          </Link>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', marginBottom: 12 }}>
            মাত্র ৩০ সেকেন্ডে আপনার সমবায় সমিতি ডিজিটাল করুন!
          </h1>
          <p style={{ color: '#a7f3d0', marginBottom: 24 }}>
            রেজিস্ট্রেশন সম্পন্ন হলেই আপনার সমিতির জন্য সম্পূর্ণ আলাদা ডেটাবেজ স্পেস, ব্রাঞ্চ, কেন্দ্র, সঞ্চয় ও ঋণ স্কিম এবং নিজস্ব লিংক (`/app/{form.slug || 'your-slug'}/dashboard`) চালু হয়ে যাবে।
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              'সম্পূর্ণ আলাদা ডেটা (Multi-Tenant Isolation)',
              'নিজস্ব লোগো, থিম কালার ও নীতিমালা সেটআপ',
              '২৩টি কোর ব্যাংকিং মডিউল রেডিমেড চালু',
              'সদস্য, সঞ্চয়, লোন, DPS, FDR, শেয়ার ও ব্যালেন্স শিট',
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.94rem' }}>
                <CheckCircle2 size={18} color="#fbbf24" /> <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ fontSize: '0.82rem', color: '#6ee7b7' }}>ইতিমধ্যে অ্যাকাউন্ট আছে? <Link href="/login" style={{ color: '#fbbf24', textDecoration: 'underline', fontWeight: 700 }}>লগইন করুন</Link></div>
      </div>

      <div className="login-right">
        <div className="login-card" style={{ maxWidth: 520 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: '#dcfce7', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building2 size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>নতুন সমবায় সমিতি রেজিস্ট্রেশন</h2>
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>আপনার সমিতির নিজস্ব ক্লাউড অ্যাকাউন্ট তৈরি করুন</div>
            </div>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 10, borderRadius: 10, fontSize: '0.85rem', marginBottom: 12, fontWeight: 600 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="erp-form-grid">
            <div className="erp-field full">
              <label>সমিতি / প্রতিষ্ঠানের নাম (বাংলা)*</label>
              <input className="input" required placeholder="যেমন: অগ্রণী সমবায় সমিতি লিঃ" value={form.name_bn} onChange={(e) => setForm({ ...form, name_bn: e.target.value })} />
            </div>
            <div className="erp-field">
              <label>শর্ট লিংক কোড (ইংরেজি Slug)*</label>
              <input className="input" required placeholder="agrani" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} />
              <small style={{ color: '#059669', fontSize: '0.73rem' }}>লিংক হবে: /app/{form.slug || 'agrani'}/dashboard</small>
            </div>
            <div className="erp-field">
              <label>প্যাকেজ নির্বাচন</label>
              <select className="select" value={form.plan_name} onChange={(e) => setForm({ ...form, plan_name: e.target.value })}>
                <option value="স্টার্টার">স্টার্টার (৫০০ সদস্য — ৳২৯৯/মাস)</option>
                <option value="স্ট্যান্ডার্ড">স্ট্যান্ডার্ড (২,৫০০ সদস্য — ৳৯৯৯/মাস)</option>
                <option value="প্রফেশনাল">প্রফেশনাল (৭,৫০০ সদস্য — ৳১,৯৯৯/মাস)</option>
                <option value="এন্টারপ্রাইজ">এন্টারপ্রাইজ (২০,০০০+ সদস্য — ৳৪,৯৯৯/মাস)</option>
              </select>
            </div>
            <div className="erp-field">
              <label>এডমিনের নাম*</label>
              <input className="input" required placeholder="মোঃ আব্দুল করিম" value={form.admin_name} onChange={(e) => setForm({ ...form, admin_name: e.target.value })} />
            </div>
            <div className="erp-field">
              <label>মোবাইল নম্বর*</label>
              <input className="input" required placeholder="017XXXXXXXX" value={form.owner_phone} onChange={(e) => setForm({ ...form, owner_phone: e.target.value })} />
            </div>
            <div className="erp-field">
              <label>লগইন ইউজারনেম*</label>
              <input className="input" required value={form.admin_username} onChange={(e) => setForm({ ...form, admin_username: e.target.value })} />
            </div>
            <div className="erp-field">
              <label>পাসওয়ার্ড*</label>
              <input type="password" className="input" required minLength={4} placeholder="কমপক্ষে ৪ অক্ষর" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} />
            </div>
            <div className="erp-field full">
              <label>অফিসের ঠিকানা</label>
              <input className="input" placeholder="জেলা / থানা / বাজার" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="erp-field full">
              <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '11px 16px' }}>
                <Rocket size={18} /> {loading ? 'সমিতি সেটআপ হচ্ছে...' : 'সমিতি তৈরি করুন ও ড্যাশবোর্ড খুলুন'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
