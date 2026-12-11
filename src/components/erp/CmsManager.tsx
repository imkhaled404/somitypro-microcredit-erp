'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Save, Upload, Trash2, Plus, ExternalLink, Image as ImageIcon, CheckCircle2,
  Globe, Sparkles, BarChart3, Layers, Smartphone, CreditCard, Users, HelpCircle, FileText,
} from 'lucide-react';
import { DEFAULT_CMS, CmsContent } from '@/lib/cmsDefaults';

interface MediaItem {
  id: number;
  filename: string;
  mime_type: string;
  size_bytes: number;
  url: string;
  category: string;
}

type TabKey =
  | 'branding'
  | 'hero'
  | 'metrics'
  | 'quickModules'
  | 'solutions'
  | 'features'
  | 'mobileApp'
  | 'pricing'
  | 'clients'
  | 'testimonials'
  | 'faqs'
  | 'footer'
  | 'media';

export default function CmsManager({ onNotify }: { onNotify: (msg: string, isError?: boolean) => void }) {
  const [cms, setCms] = useState<CmsContent>(DEFAULT_CMS);
  const [tab, setTab] = useState<TabKey>('branding');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [cRes, mRes] = await Promise.all([fetch('/api/cms'), fetch('/api/media')]);
      const cJson = await cRes.json();
      const mJson = await mRes.json();
      if (cJson.cms) setCms({ ...DEFAULT_CMS, ...cJson.cms });
      if (mJson.items) setMedia(mJson.items);
    } catch {
      onNotify('CMS ডেটা লোড করতে সমস্যা হয়েছে', true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveSection(sectionKey: keyof CmsContent) {
    setSaving(true);
    try {
      const res = await fetch('/api/cms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionKey, data: cms[sectionKey] }),
      });
      if (!res.ok) throw new Error('Save failed');
      onNotify(`"${sectionKey}" সেকশন সফলভাবে লাইভ ওয়েবসাইটে সংরক্ষিত হয়েছে!`);
    } catch {
      onNotify('সংরক্ষণ ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  }

  async function saveAllSections() {
    setSaving(true);
    try {
      const res = await fetch('/api/cms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullCms: cms }),
      });
      if (!res.ok) throw new Error('Save failed');
      onNotify('সম্পূর্ণ ওয়েবসাইটের সকল সেকশন সফলভাবে আপডেট হয়েছে!');
    } catch {
      onNotify('আপডেট ব্যর্থ হয়েছে', true);
    } finally {
      setSaving(false);
    }
  }

  async function uploadFile(file: File, onUploaded?: (url: string) => void) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', tab);
      const res = await fetch('/api/media', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'আপলোড ব্যর্থ হয়েছে', true);
        return;
      }
      setMedia((prev) => [data.item, ...prev]);
      if (onUploaded) onUploaded(data.item.url);
      onNotify('ছবি সফলভাবে আপলোড হয়েছে (ক্লাউড ডেটাবেজে সংরক্ষিত)');
    } catch {
      onNotify('আপলোডে ত্রুটি হয়েছে', true);
    } finally {
      setUploading(false);
    }
  }

  async function deleteMedia(id: number) {
    await fetch(`/api/media/${id}`, { method: 'DELETE' });
    setMedia((prev) => prev.filter((m) => m.id !== id));
    onNotify('মিডিয়া ডিলিট করা হয়েছে');
  }

  function ImageUploaderBox({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: string;
    onChange: (url: string) => void;
  }) {
    return (
      <div className="erp-field">
        <label>{label}</label>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 200 }}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="ছবির URL লিখুন অথবা ফাইল আপলোড করুন..."
          />
          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={15} /> {uploading ? 'আপলোড হচ্ছে...' : 'ছবি আপলোড'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadFile(f, onChange);
              }}
            />
          </label>
        </div>
        {value && (
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src={value}
              alt={label}
              style={{ width: 92, height: 56, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }}
            />
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange('')}>
              ছবি সরান
            </button>
          </div>
        )}
      </div>
    );
  }

  const tabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'branding', label: '১. ব্র্যান্ডিং ও হেডার', icon: <Globe size={14} /> },
    { key: 'hero', label: '২. হিরো সেকশন', icon: <Sparkles size={14} /> },
    { key: 'metrics', label: '৩. পরিসংখ্যান (Stats)', icon: <BarChart3 size={14} /> },
    { key: 'quickModules', label: '৪. কুইক মডিউল', icon: <Layers size={14} /> },
    { key: 'solutions', label: '৫. সমাধান সমূহ', icon: <CheckCircle2 size={14} /> },
    { key: 'features', label: '৬. ফিচার কার্ড', icon: <Layers size={14} /> },
    { key: 'mobileApp', label: '৭. মোবাইল অ্যাপ', icon: <Smartphone size={14} /> },
    { key: 'pricing', label: '৮. মূল্য পরিকল্পনা', icon: <CreditCard size={14} /> },
    { key: 'clients', label: '৯. ক্লায়েন্ট তালিকা', icon: <Users size={14} /> },
    { key: 'testimonials', label: '১০. মতামত (Reviews)', icon: <Users size={14} /> },
    { key: 'faqs', label: '১১. প্রশ্নোত্তর (FAQ)', icon: <HelpCircle size={14} /> },
    { key: 'footer', label: '১২. ফুটার ও নীতিমালা', icon: <FileText size={14} /> },
    { key: 'media', label: `মিডিয়া লাইব্রেরি (${media.length})`, icon: <ImageIcon size={14} /> },
  ];

  if (loading) {
    return <div className="erp-card">ওয়েবসাইট CMS ডেটা লোড হচ্ছে...</div>;
  }

  return (
    <div>
      <div className="erp-hero-card" style={{ padding: '18px 22px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 4 }}>
            সম্পূর্ণ ওয়েবসাইট CMS ও কন্টেন্ট আপলোড অ্যাডমিন প্যানেল
          </h2>
          <p style={{ color: '#a7f3d0', fontSize: '0.9rem' }}>
            এখান থেকে পাবলিক ওয়েবসাইটের প্রতিটি সেকশন ধরে ধরে লেখা, ছবি, লোগো, ব্যানার, প্যাকেজ, ফিচার ও ফুটার পরিবর্তন করে তাৎক্ষণিক লাইভ আপডেট করুন।
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/" target="_blank" className="btn btn-amber">
            <ExternalLink size={16} /> লাইভ ওয়েবসাইট দেখুন
          </Link>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={saveAllSections}>
            <Save size={16} /> {saving ? 'সংরক্ষণ হচ্ছে...' : 'সকল সেকশন একসাথে সেভ করুন'}
          </button>
        </div>
      </div>

      {/* SECTION TABS */}
      <div className="erp-tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`erp-tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* 1. BRANDING */}
      {tab === 'branding' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">ব্র্যান্ডিং, লোগো, রং ও যোগাযোগ তথ্য</div>
            <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('branding')}>
              <Save size={15} /> এই সেকশন সেভ করুন
            </button>
          </div>
          <div className="erp-form-grid">
            <div className="erp-field">
              <label>সমিতি / ওয়েবসাইটের নাম (বাংলা)</label>
              <input className="input" value={cms.branding.siteName} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, siteName: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>ওয়েবসাইটের নাম (ইংরেজি)</label>
              <input className="input" value={cms.branding.siteNameEn} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, siteNameEn: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>ট্যাগলাইন (বাংলা)</label>
              <input className="input" value={cms.branding.tagline} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, tagline: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>ট্যাগলাইন (ইংরেজি)</label>
              <input className="input" value={cms.branding.taglineEn} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, taglineEn: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>হোয়াটসঅ্যাপ / হটলাইন নম্বর</label>
              <input className="input" value={cms.branding.whatsapp} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, whatsapp: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>ইমেইল ঠিকানা</label>
              <input className="input" value={cms.branding.email} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, email: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>নিবন্ধন নম্বর (Reg No)</label>
              <input className="input" value={cms.branding.regNo} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, regNo: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>সাপোর্ট সময়</label>
              <input className="input" value={cms.branding.supportHours} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, supportHours: e.target.value } })} />
            </div>
            <div className="erp-field full">
              <label>অফিসের ঠিকানা</label>
              <input className="input" value={cms.branding.address} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, address: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>প্রাইমারি থিম কালার</label>
              <input type="color" className="input" style={{ height: 42, padding: 4 }} value={cms.branding.primaryColor} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, primaryColor: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>ডিপ ফরেস্ট/হেডার কালার</label>
              <input type="color" className="input" style={{ height: 42, padding: 4 }} value={cms.branding.deepColor} onChange={(e) => setCms({ ...cms, branding: { ...cms.branding, deepColor: e.target.value } })} />
            </div>
            <div className="erp-field full">
              <ImageUploaderBox
                label="সমিতির লোগো আপলোড করুন (PNG/JPG)"
                value={cms.branding.logoUrl}
                onChange={(url) => setCms({ ...cms, branding: { ...cms.branding, logoUrl: url } })}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. HERO SECTION */}
      {tab === 'hero' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">হিরো ব্যানার, শিরোনাম, বাটন ও ভিডিও</div>
            <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('hero')}>
              <Save size={15} /> হিরো সেভ করুন
            </button>
          </div>
          <div className="erp-form-grid">
            <div className="erp-field">
              <label>মূল শিরোনাম (প্রথম অংশ)</label>
              <input className="input" value={cms.hero.titlePrefix} onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, titlePrefix: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>হাইলাইট শিরোনাম (দ্বিতীয় অংশ)</label>
              <input className="input" value={cms.hero.titleHighlight} onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, titleHighlight: e.target.value } })} />
            </div>
            <div className="erp-field full">
              <label>বিস্তারিত বিবরণ (Subtitle)</label>
              <textarea className="textarea" value={cms.hero.subtitle} onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, subtitle: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>প্রধান বাটন টেক্সট</label>
              <input className="input" value={cms.hero.primaryCtaText} onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, primaryCtaText: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>অ্যাপ বাটন টেক্সট</label>
              <input className="input" value={cms.hero.secondaryCtaText} onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, secondaryCtaText: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>ভিডিও বাটন টেক্সট</label>
              <input className="input" value={cms.hero.videoCtaText} onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, videoCtaText: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>YouTube Embed লিংক</label>
              <input className="input" value={cms.hero.videoUrl} onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, videoUrl: e.target.value } })} />
            </div>
            <div className="erp-field full">
              <label>হিরো পয়েন্ট তালিকা (প্রতি লাইনে একটি)</label>
              <textarea
                className="textarea"
                value={(cms.hero.highlights || []).join('\n')}
                onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, highlights: e.target.value.split('\n').filter(Boolean) } })}
              />
            </div>
            <div className="erp-field full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={cms.hero.showLivePreview}
                  onChange={(e) => setCms({ ...cms, hero: { ...cms.hero, showLivePreview: e.target.checked } })}
                />
                হিরোর ডান পাশে লাইভ ড্যাশবোর্ড প্রিভিউ দেখান (বন্ধ করলে নিচে আপলোড করা ব্যানার ছবি দেখাবে)
              </label>
            </div>
            <div className="erp-field full">
              <ImageUploaderBox
                label="কাস্টম হিরো ব্যানার ছবি আপলোড"
                value={cms.hero.heroImageUrl}
                onChange={(url) => setCms({ ...cms, hero: { ...cms.hero, heroImageUrl: url } })}
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. METRICS */}
      {tab === 'metrics' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">পরিসংখ্যান কাউন্টার (Trust Metrics)</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCms({
                    ...cms,
                    metrics: [...cms.metrics, { id: `m${Date.now()}`, value: '১০০+', label: 'নতুন পরিসংখ্যান', sublabel: 'বিবরণ', icon: 'Users' }],
                  })
                }
              >
                <Plus size={15} /> নতুন যোগ করুন
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('metrics')}>
                <Save size={15} /> সেভ করুন
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {cms.metrics.map((m, i) => (
              <div key={m.id} className="erp-form-grid-3" style={{ padding: 12, background: '#f8fcfa', borderRadius: 10, border: '1px solid #d5e6de' }}>
                <div className="erp-field">
                  <label>সংখ্যা (যেমন: ২,৫০০+)</label>
                  <input className="input" value={m.value} onChange={(e) => { const next = [...cms.metrics]; next[i] = { ...m, value: e.target.value }; setCms({ ...cms, metrics: next }); }} />
                </div>
                <div className="erp-field">
                  <label>শিরোনাম</label>
                  <input className="input" value={m.label} onChange={(e) => { const next = [...cms.metrics]; next[i] = { ...m, label: e.target.value }; setCms({ ...cms, metrics: next }); }} />
                </div>
                <div className="erp-field">
                  <label>সাব-লেবেল ও অ্যাকশন</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input className="input" value={m.sublabel} onChange={(e) => { const next = [...cms.metrics]; next[i] = { ...m, sublabel: e.target.value }; setCms({ ...cms, metrics: next }); }} />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCms({ ...cms, metrics: cms.metrics.filter((x) => x.id !== m.id) })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. QUICK MODULES */}
      {tab === 'quickModules' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">হিরো নিচের ৬টি কুইক মডিউল কার্ড</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCms({
                    ...cms,
                    quickModules: [...cms.quickModules, { id: `q${Date.now()}`, title: 'নতুন মডিউল', subtitle: 'সংক্ষিপ্ত বিবরণ', icon: 'Users', accent: '#059669' }],
                  })
                }
              >
                <Plus size={15} /> যোগ করুন
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('quickModules')}>
                <Save size={15} /> সেভ করুন
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {cms.quickModules.map((qm, i) => (
              <div key={qm.id} className="erp-form-grid-3" style={{ padding: 12, background: '#f8fcfa', borderRadius: 10, border: '1px solid #d5e6de' }}>
                <div className="erp-field">
                  <label>কার্ডের নাম</label>
                  <input className="input" value={qm.title} onChange={(e) => { const next = [...cms.quickModules]; next[i] = { ...qm, title: e.target.value }; setCms({ ...cms, quickModules: next }); }} />
                </div>
                <div className="erp-field">
                  <label>সংক্ষিপ্ত বিবরণ</label>
                  <input className="input" value={qm.subtitle} onChange={(e) => { const next = [...cms.quickModules]; next[i] = { ...qm, subtitle: e.target.value }; setCms({ ...cms, quickModules: next }); }} />
                </div>
                <div className="erp-field">
                  <label>আইকন কালার ও ডিলিট</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input type="color" className="input" style={{ width: 64, height: 38, padding: 3 }} value={qm.accent} onChange={(e) => { const next = [...cms.quickModules]; next[i] = { ...qm, accent: e.target.value }; setCms({ ...cms, quickModules: next }); }} />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCms({ ...cms, quickModules: cms.quickModules.filter((x) => x.id !== qm.id) })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. SOLUTIONS */}
      {tab === 'solutions' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">সমাধান সমূহ (Solutions) — ছবি ও বিবরণ সহ</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCms({
                    ...cms,
                    solutions: [...cms.solutions, { id: `s${Date.now()}`, title: 'নতুন সমাধান', description: 'বিস্তারিত লিখুন...', icon: 'ShieldCheck', badge: 'নতুন', imageUrl: '/images/office-hero.jpg' }],
                  })
                }
              >
                <Plus size={15} /> নতুন সমাধান
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('solutions')}>
                <Save size={15} /> সেভ করুন
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {cms.solutions.map((sol, i) => (
              <div key={sol.id} className="erp-form-grid" style={{ padding: 14, background: '#f8fcfa', borderRadius: 12, border: '1px solid #d5e6de' }}>
                <div className="erp-field">
                  <label>শিরোনাম</label>
                  <input className="input" value={sol.title} onChange={(e) => { const next = [...cms.solutions]; next[i] = { ...sol, title: e.target.value }; setCms({ ...cms, solutions: next }); }} />
                </div>
                <div className="erp-field">
                  <label>ব্যাজ টেক্সট</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="input" value={sol.badge} onChange={(e) => { const next = [...cms.solutions]; next[i] = { ...sol, badge: e.target.value }; setCms({ ...cms, solutions: next }); }} />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCms({ ...cms, solutions: cms.solutions.filter((x) => x.id !== sol.id) })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="erp-field full">
                  <label>বিবরণ</label>
                  <textarea className="textarea" value={sol.description} onChange={(e) => { const next = [...cms.solutions]; next[i] = { ...sol, description: e.target.value }; setCms({ ...cms, solutions: next }); }} />
                </div>
                <div className="erp-field full">
                  <ImageUploaderBox
                    label="সমাধান কার্ডের ছবি আপলোড করুন"
                    value={sol.imageUrl}
                    onChange={(url) => { const next = [...cms.solutions]; next[i] = { ...sol, imageUrl: url }; setCms({ ...cms, solutions: next }); }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. FEATURES */}
      {tab === 'features' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">ফিচার সমূহ (Features Grid)</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCms({
                    ...cms,
                    features: [...cms.features, { id: `f${Date.now()}`, category: 'নতুন', title: 'নতুন ফিচার', description: 'ফিচারের বিবরণ লিখুন', icon: 'Zap' }],
                  })
                }
              >
                <Plus size={15} /> ফিচার যোগ করুন
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('features')}>
                <Save size={15} /> সেভ করুন
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {cms.features.map((ft, i) => (
              <div key={ft.id} className="erp-form-grid" style={{ padding: 12, background: '#f8fcfa', borderRadius: 10, border: '1px solid #d5e6de' }}>
                <div className="erp-field">
                  <label>ফিচারের নাম</label>
                  <input className="input" value={ft.title} onChange={(e) => { const next = [...cms.features]; next[i] = { ...ft, title: e.target.value }; setCms({ ...cms, features: next }); }} />
                </div>
                <div className="erp-field">
                  <label>ক্যাটাগরি ও ডিলিট</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="input" value={ft.category} onChange={(e) => { const next = [...cms.features]; next[i] = { ...ft, category: e.target.value }; setCms({ ...cms, features: next }); }} />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCms({ ...cms, features: cms.features.filter((x) => x.id !== ft.id) })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="erp-field full">
                  <label>বিবরণ</label>
                  <textarea className="textarea" value={ft.description} onChange={(e) => { const next = [...cms.features]; next[i] = { ...ft, description: e.target.value }; setCms({ ...cms, features: next }); }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. MOBILE APP */}
      {tab === 'mobileApp' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">মোবাইল অ্যাপ ও থার্মাল প্রিন্টার সেকশন</div>
            <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('mobileApp')}>
              <Save size={15} /> সেভ করুন
            </button>
          </div>
          <div className="erp-form-grid">
            <div className="erp-field">
              <label>শিরোনাম</label>
              <input className="input" value={cms.mobileApp.title} onChange={(e) => setCms({ ...cms, mobileApp: { ...cms.mobileApp, title: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>ব্যাজ / সাবটাইটেল</label>
              <input className="input" value={cms.mobileApp.subtitle} onChange={(e) => setCms({ ...cms, mobileApp: { ...cms.mobileApp, subtitle: e.target.value } })} />
            </div>
            <div className="erp-field full">
              <label>বিস্তারিত বিবরণ</label>
              <textarea className="textarea" value={cms.mobileApp.description} onChange={(e) => setCms({ ...cms, mobileApp: { ...cms.mobileApp, description: e.target.value } })} />
            </div>
            <div className="erp-field full">
              <label>বুলেট পয়েন্ট তালিকা (প্রতি লাইনে একটি)</label>
              <textarea
                className="textarea"
                value={(cms.mobileApp.bullets || []).join('\n')}
                onChange={(e) => setCms({ ...cms, mobileApp: { ...cms.mobileApp, bullets: e.target.value.split('\n').filter(Boolean) } })}
              />
            </div>
            <div className="erp-field full">
              <ImageUploaderBox
                label="মোবাইল অ্যাপ শোকেস ছবি আপলোড"
                value={cms.mobileApp.imageUrl}
                onChange={(url) => setCms({ ...cms, mobileApp: { ...cms.mobileApp, imageUrl: url } })}
              />
            </div>
          </div>
        </div>
      )}

      {/* 8. PRICING */}
      {tab === 'pricing' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">মূল্য পরিকল্পনা (Pricing Plans)</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCms({
                    ...cms,
                    pricing: [...cms.pricing, { id: `p${Date.now()}`, name: 'নতুন প্যাকেজ', price: '১,৪৯৯', period: 'মাসিক', memberLimit: '৫,০০০ সদস্য', popular: false, features: ['সকল মডিউল'], ctaText: 'শুরু করুন' }],
                  })
                }
              >
                <Plus size={15} /> প্যাকেজ যোগ করুন
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('pricing')}>
                <Save size={15} /> সেভ করুন
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cms.pricing.map((pl, i) => (
              <div key={pl.id} className="erp-form-grid-3" style={{ padding: 14, background: '#f8fcfa', borderRadius: 12, border: '1px solid #d5e6de' }}>
                <div className="erp-field">
                  <label>প্যাকেজের নাম</label>
                  <input className="input" value={pl.name} onChange={(e) => { const next = [...cms.pricing]; next[i] = { ...pl, name: e.target.value }; setCms({ ...cms, pricing: next }); }} />
                </div>
                <div className="erp-field">
                  <label>মূল্য (টাকা)</label>
                  <input className="input" value={pl.price} onChange={(e) => { const next = [...cms.pricing]; next[i] = { ...pl, price: e.target.value }; setCms({ ...cms, pricing: next }); }} />
                </div>
                <div className="erp-field">
                  <label>সদস্য সীমা</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="input" value={pl.memberLimit} onChange={(e) => { const next = [...cms.pricing]; next[i] = { ...pl, memberLimit: e.target.value }; setCms({ ...cms, pricing: next }); }} />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCms({ ...cms, pricing: cms.pricing.filter((x) => x.id !== pl.id) })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="erp-field full">
                  <label>সুবিধাসমূহ (প্রতি লাইনে একটি)</label>
                  <textarea
                    className="textarea"
                    value={(pl.features || []).join('\n')}
                    onChange={(e) => { const next = [...cms.pricing]; next[i] = { ...pl, features: e.target.value.split('\n').filter(Boolean) }; setCms({ ...cms, pricing: next }); }}
                  />
                </div>
                <div className="erp-field">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={pl.popular}
                      onChange={(e) => { const next = [...cms.pricing]; next[i] = { ...pl, popular: e.target.checked }; setCms({ ...cms, pricing: next }); }}
                    />
                    জনপ্রিয় (Popular) ব্যাজ দেখান
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. CLIENTS */}
      {tab === 'clients' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">সম্মানিত সমবায় সমিতি তালিকা (Clients)</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCms({
                    ...cms,
                    clients: [...cms.clients, { id: `c${Date.now()}`, name: 'নতুন সমবায় সমিতি', location: 'ঢাকা', membersCount: '১,০০০+ সদস্য', logoUrl: '' }],
                  })
                }
              >
                <Plus size={15} /> ক্লায়েন্ট যোগ করুন
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('clients')}>
                <Save size={15} /> সেভ করুন
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cms.clients.map((cl, i) => (
              <div key={cl.id} className="erp-form-grid-3" style={{ padding: 12, background: '#f8fcfa', borderRadius: 10, border: '1px solid #d5e6de' }}>
                <div className="erp-field">
                  <label>সমিতির নাম</label>
                  <input className="input" value={cl.name} onChange={(e) => { const next = [...cms.clients]; next[i] = { ...cl, name: e.target.value }; setCms({ ...cms, clients: next }); }} />
                </div>
                <div className="erp-field">
                  <label>এলাকা</label>
                  <input className="input" value={cl.location} onChange={(e) => { const next = [...cms.clients]; next[i] = { ...cl, location: e.target.value }; setCms({ ...cms, clients: next }); }} />
                </div>
                <div className="erp-field">
                  <label>সদস্য সংখ্যা</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="input" value={cl.membersCount} onChange={(e) => { const next = [...cms.clients]; next[i] = { ...cl, membersCount: e.target.value }; setCms({ ...cms, clients: next }); }} />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCms({ ...cms, clients: cms.clients.filter((x) => x.id !== cl.id) })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="erp-field full">
                  <ImageUploaderBox
                    label="সমিতির লোগো (ঐচ্ছিক)"
                    value={cl.logoUrl}
                    onChange={(url) => { const next = [...cms.clients]; next[i] = { ...cl, logoUrl: url }; setCms({ ...cms, clients: next }); }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 10. TESTIMONIALS */}
      {tab === 'testimonials' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">গ্রাহক মতামত (Testimonials)</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCms({
                    ...cms,
                    testimonials: [...cms.testimonials, { id: `t${Date.now()}`, name: 'নতুন গ্রাহক', role: 'সভাপতি', organization: 'সমবায় সমিতি', quote: 'অসাধারণ সফটওয়্যার!', avatarUrl: '', rating: 5 }],
                  })
                }
              >
                <Plus size={15} /> মতামত যোগ করুন
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('testimonials')}>
                <Save size={15} /> সেভ করুন
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cms.testimonials.map((t, i) => (
              <div key={t.id} className="erp-form-grid-3" style={{ padding: 12, background: '#f8fcfa', borderRadius: 10, border: '1px solid #d5e6de' }}>
                <div className="erp-field">
                  <label>নাম</label>
                  <input className="input" value={t.name} onChange={(e) => { const next = [...cms.testimonials]; next[i] = { ...t, name: e.target.value }; setCms({ ...cms, testimonials: next }); }} />
                </div>
                <div className="erp-field">
                  <label>পদবি</label>
                  <input className="input" value={t.role} onChange={(e) => { const next = [...cms.testimonials]; next[i] = { ...t, role: e.target.value }; setCms({ ...cms, testimonials: next }); }} />
                </div>
                <div className="erp-field">
                  <label>প্রতিষ্ঠান</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="input" value={t.organization} onChange={(e) => { const next = [...cms.testimonials]; next[i] = { ...t, organization: e.target.value }; setCms({ ...cms, testimonials: next }); }} />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCms({ ...cms, testimonials: cms.testimonials.filter((x) => x.id !== t.id) })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="erp-field full">
                  <label>মতামত (Quote)</label>
                  <textarea className="textarea" value={t.quote} onChange={(e) => { const next = [...cms.testimonials]; next[i] = { ...t, quote: e.target.value }; setCms({ ...cms, testimonials: next }); }} />
                </div>
                <div className="erp-field full">
                  <ImageUploaderBox
                    label="গ্রাহকের ছবি (ঐচ্ছিক)"
                    value={t.avatarUrl}
                    onChange={(url) => { const next = [...cms.testimonials]; next[i] = { ...t, avatarUrl: url }; setCms({ ...cms, testimonials: next }); }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11. FAQ */}
      {tab === 'faqs' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">প্রশ্নোত্তর (FAQ)</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setCms({
                    ...cms,
                    faqs: [...cms.faqs, { id: `fq${Date.now()}`, question: 'নতুন প্রশ্ন?', answer: 'বিস্তারিত উত্তর লিখুন।' }],
                  })
                }
              >
                <Plus size={15} /> প্রশ্ন যোগ করুন
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('faqs')}>
                <Save size={15} /> সেভ করুন
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {cms.faqs.map((fq, i) => (
              <div key={fq.id} className="erp-form-grid" style={{ padding: 12, background: '#f8fcfa', borderRadius: 10, border: '1px solid #d5e6de' }}>
                <div className="erp-field full">
                  <label>প্রশ্ন</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input className="input" value={fq.question} onChange={(e) => { const next = [...cms.faqs]; next[i] = { ...fq, question: e.target.value }; setCms({ ...cms, faqs: next }); }} />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCms({ ...cms, faqs: cms.faqs.filter((x) => x.id !== fq.id) })}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="erp-field full">
                  <label>উত্তর</label>
                  <textarea className="textarea" value={fq.answer} onChange={(e) => { const next = [...cms.faqs]; next[i] = { ...fq, answer: e.target.value }; setCms({ ...cms, faqs: next }); }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 12. FOOTER */}
      {tab === 'footer' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">ফুটার, কপিরাইট ও নীতিমালা</div>
            <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => saveSection('footer')}>
              <Save size={15} /> সেভ করুন
            </button>
          </div>
          <div className="erp-form-grid">
            <div className="erp-field full">
              <label>আমাদের সম্পর্কে (ফুটার বিবরণ)</label>
              <textarea className="textarea" value={cms.footer.aboutText} onChange={(e) => setCms({ ...cms, footer: { ...cms.footer, aboutText: e.target.value } })} />
            </div>
            <div className="erp-field full">
              <label>কপিরাইট টেক্সট</label>
              <input className="input" value={cms.footer.copyright} onChange={(e) => setCms({ ...cms, footer: { ...cms.footer, copyright: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>গোপনীয়তা নীতি (Privacy Policy)</label>
              <textarea className="textarea" value={cms.footer.privacyText} onChange={(e) => setCms({ ...cms, footer: { ...cms.footer, privacyText: e.target.value } })} />
            </div>
            <div className="erp-field">
              <label>শর্তাবলী (Terms & Conditions)</label>
              <textarea className="textarea" value={cms.footer.termsText} onChange={(e) => setCms({ ...cms, footer: { ...cms.footer, termsText: e.target.value } })} />
            </div>
          </div>
        </div>
      )}

      {/* 13. MEDIA LIBRARY */}
      {tab === 'media' && (
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">মিডিয়া লাইব্রেরি ও ফাইল আপলোডার (ক্লাউড PostgreSQL সংরক্ষিত)</div>
            <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={15} /> {uploading ? 'আপলোড হচ্ছে...' : 'নতুন ছবি আপলোড করুন'}
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadFile(f);
                }}
              />
            </label>
          </div>
          {media.length === 0 ? (
            <p style={{ color: '#64748b' }}>এখনো কোনো কাস্টম ছবি আপলোড করা হয়নি। উপরের বাটন থেকে ছবি আপলোড করুন।</p>
          ) : (
            <div className="pub-grid-4">
              {media.map((m) => (
                <div key={m.id} style={{ border: '1px solid #d5e6de', borderRadius: 12, padding: 10, background: '#f8fcfa' }}>
                  <img src={m.url} alt={m.filename} style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }} />
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.filename}</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: 8 }}>{m.url}</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => {
                        navigator.clipboard?.writeText(m.url);
                        onNotify('ছবির লিংক কপি হয়েছে!');
                      }}
                    >
                      লিংক কপি
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteMedia(m.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
