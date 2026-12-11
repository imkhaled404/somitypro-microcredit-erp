'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, User, LogIn, ShieldCheck, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'লগইন ব্যর্থ হয়েছে');
        setLoading(false);
        return;
      }
      router.push('/app/dashboard');
      router.refresh();
    } catch {
      setError('নেটওয়ার্ক ত্রুটি হয়েছে');
      setLoading(false);
    }
  }

  function fillDemo(u: string) {
    setUsername(u);
    setPassword('123456');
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
              <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#fff' }}>শাপলা সমবায় সমিতি লিঃ</h1>
              <div style={{ color: '#6ee7b7', fontSize: '0.9rem' }}>SomityPro ডিজিটাল কোর ব্যাংকিং ও ওয়েবসাইট CMS</div>
            </div>
          </div>

          <h2 style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.25, margin: '24px 0 14px', color: '#fff' }}>
            সম্পূর্ণ ক্ষুদ্রঋণ অপারেশন ও অ্যাডমিন কন্ট্রোল প্যানেল
          </h2>
          <p style={{ color: '#a7f3d0', maxWidth: 480, marginBottom: 24 }}>
            সদস্য, সঞ্চয়, লোন, DPS, FDR, শেয়ার, বিনিয়োগ, বীমা তহবিল, ব্যাংক, একাউন্টস রিপোর্ট এবং পাবলিক ওয়েবসাইটের সকল সেকশন নিয়ন্ত্রণ করুন এক জায়গা থেকে।
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              '২৩টি পূর্ণাঙ্গ মডিউল ও ১৩১+ দ্রুত অ্যাকশন',
              'রিয়েল PostgreSQL ডেটাবেজ ও তাৎক্ষণিক রসিদ প্রিন্ট',
              'ওয়েবসাইটের সব সেকশন ও ছবি আপলোড CMS প্যানেল',
              'মাল্টি-রোল পারমিশন (সুপার এডমিন, ম্যানেজার, মাঠকর্মী, একাউন্ট্যান্ট)',
            ].map((t, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.93rem' }}>
                <CheckCircle2 size={18} color="#fbbf24" />
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ fontSize: '0.82rem', color: '#6ee7b7', borderTop: '1px solid rgba(110,231,183,0.2)', paddingTop: 16 }}>
          রেজি নং: সমবায়-২০২৬/রূপসী-০১ · SSL 256-bit সুরক্ষিত সেশন
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <div style={{ width: 52, height: 52, borderRadius: 14, background: '#dcfce7', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
              <ShieldCheck size={28} />
            </div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>অ্যাডমিন প্যানেল লগইন</h2>
            <p style={{ fontSize: '0.88rem', color: '#64748b' }}>আপনার ইউজারনেম ও পাসওয়ার্ড দিয়ে প্রবেশ করুন</p>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '10px 12px', borderRadius: 10, fontSize: '0.86rem', marginBottom: 14, fontWeight: 600 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="erp-field">
              <label>ইউজারনেম</label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748b' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 36 }}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="demo"
                  required
                />
              </div>
            </div>
            <div className="erp-field">
              <label>পাসওয়ার্ড</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748b' }} />
                <input
                  type="password"
                  className="input"
                  style={{ paddingLeft: 36 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="123456"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '11px 16px' }}>
              <LogIn size={18} /> {loading ? 'যাচাই হচ্ছে...' : 'ড্যাশবোর্ডে প্রবেশ করুন'}
            </button>
          </form>

          <div style={{ marginTop: 22, padding: 14, background: '#f2f8f5', borderRadius: 12, border: '1px solid #d5e6de' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#065f46', marginBottom: 8 }}>
              ১-ক্লিক ডেমো রোল সিলেক্ট করুন (পাসওয়ার্ড: 123456)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fillDemo('demo')}>
                সুপার এডমিন (demo)
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fillDemo('manager')}>
                ম্যানেজার (manager)
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fillDemo('officer1')}>
                মাঠকর্মী (officer1)
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => fillDemo('accountant')}>
                একাউন্ট্যান্ট (accountant)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
