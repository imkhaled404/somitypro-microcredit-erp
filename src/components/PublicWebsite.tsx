'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Building2, Users, PiggyBank, Landmark, HandCoins, BarChart3, Bell, ShieldCheck,
  Wallet, CheckCircle2, PlayCircle, Smartphone, LogIn, Sliders, Phone, Mail, MapPin,
  ChevronDown, ChevronUp, Star, FileSpreadsheet, Zap, Lock, Printer, AlertTriangle,
  ArrowRight, Globe, Megaphone, X,
} from 'lucide-react';
import type { CmsContent } from '@/lib/cmsDefaults';
import { formatMoney, formatNumber } from '@/lib/format';

interface PublicWebsiteProps {
  cms: CmsContent;
  notices: Array<{ id: number; title: string; body: string; meeting_date: string }>;
  liveStats: {
    active_members: number;
    total_savings: number;
    due_loans: number;
    recent_collection: number;
  };
}

function DynamicIcon({ name, size = 20, color }: { name: string; size?: number; color?: string }) {
  const props = { size, color };
  switch (name) {
    case 'Building2': return <Building2 {...props} />;
    case 'Users': return <Users {...props} />;
    case 'PiggyBank': return <PiggyBank {...props} />;
    case 'Landmark': return <Landmark {...props} />;
    case 'HandCoins': return <HandCoins {...props} />;
    case 'BarChart3': return <BarChart3 {...props} />;
    case 'Bell': return <Bell {...props} />;
    case 'ShieldCheck': return <ShieldCheck {...props} />;
    case 'Wallet': return <Wallet {...props} />;
    case 'FileSpreadsheet': return <FileSpreadsheet {...props} />;
    case 'MapPin': return <MapPin {...props} />;
    case 'Zap': return <Zap {...props} />;
    case 'AlertTriangle': return <AlertTriangle {...props} />;
    case 'Lock': return <Lock {...props} />;
    case 'Printer': return <Printer {...props} />;
    case 'Sliders': return <Sliders {...props} />;
    default: return <CheckCircle2 {...props} />;
  }
}

export default function PublicWebsite({ cms, notices, liveStats }: PublicWebsiteProps) {
  const [lang, setLang] = useState<'bn' | 'en'>('bn');
  const [openFaq, setOpenFaq] = useState<string | null>(cms.faqs[0]?.id || null);
  const [showVideo, setShowVideo] = useState(false);

  const b = cms.branding;
  const h = cms.hero;

  return (
    <div
      className="pub-page"
      style={{
        ['--brand-primary' as string]: b.primaryColor || '#059669',
        ['--brand-deep' as string]: b.deepColor || '#063228',
      }}
    >
      {/* STICKY HEADER */}
      <header className="pub-header">
        <div className="pub-container pub-nav-inner">
          <Link href="/" className="pub-brand">
            <div className="pub-brand-icon">
              {b.logoUrl ? <img src={b.logoUrl} alt={b.siteName} /> : 'SP'}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.12rem', color: '#0f172a', lineHeight: 1.15 }}>
                {lang === 'bn' ? b.siteName : b.siteNameEn}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {lang === 'bn' ? b.tagline : b.taglineEn}
              </div>
            </div>
          </Link>

          <nav className="pub-nav-links">
            <a href="#home">{lang === 'bn' ? 'হোম' : 'Home'}</a>
            <a href="#solutions">{lang === 'bn' ? 'সমাধান সমূহ' : 'Solutions'}</a>
            <a href="#features">{lang === 'bn' ? 'ফিচার' : 'Features'}</a>
            <a href="#mobile-app">{lang === 'bn' ? 'মোবাইল অ্যাপ' : 'Mobile App'}</a>
            <a href="#pricing">{lang === 'bn' ? 'মূল্য পরিকল্পনা' : 'Pricing'}</a>
            <a href="#notices">{lang === 'bn' ? 'নোটিশ' : 'Notices'}</a>
            <a href="#contact">{lang === 'bn' ? 'যোগাযোগ' : 'Contact'}</a>
          </nav>

          <div className="pub-nav-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              title="Switch Language"
            >
              <Globe size={15} /> {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
            <a
              href={`https://wa.me/88${b.whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline btn-sm"
              style={{ borderColor: '#bbf7d0', color: '#15803d' }}
            >
              <Phone size={15} /> {b.whatsapp}
            </a>
            <Link href="/login" className="btn btn-outline btn-sm">
              <LogIn size={15} /> {lang === 'bn' ? 'লগইন' : 'Login'}
            </Link>
            <Link href="/register" className="btn btn-blue btn-sm">
              {lang === 'bn' ? 'রেজিস্ট্রেশন' : 'Register'}
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section id="home" className="pub-hero">
        <div className="pub-container">
          <div className="pub-hero-grid">
            <div>
              <h1 className="pub-hero-title">
                {h.titlePrefix}
                <span className="pub-hero-highlight">{h.titleHighlight}</span>
              </h1>
              <p className="pub-hero-sub">{h.subtitle}</p>

              <div className="pub-check-grid">
                {(h.highlights || []).map((item, idx) => (
                  <div className="pub-check-item" key={idx}>
                    <CheckCircle2 size={18} color="#059669" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="pub-cta-row">
                <Link href="/login" className="btn btn-blue">
                  <PlayCircle size={18} /> {h.primaryCtaText}
                </Link>
                <a href={b.apkUrl || '#mobile-app'} className="btn btn-olive">
                  <Smartphone size={18} /> {h.secondaryCtaText}
                </a>
                <button type="button" className="btn btn-outline" onClick={() => setShowVideo(true)}>
                  <PlayCircle size={18} color="#2563eb" /> {h.videoCtaText}
                </button>
              </div>
              <div style={{ marginTop: 14, fontSize: '0.84rem', color: '#475569' }}>
                ডেমো লগইন: ইউজারনেম <strong>demo</strong> · পাসওয়ার্ড <strong>123456</strong> ·{' '}
                <Link href="/app/cms" style={{ color: '#059669', fontWeight: 700, textDecoration: 'underline' }}>
                  ওয়েবসাইট CMS কন্ট্রোল খুলুন →
                </Link>
              </div>
            </div>

            {/* Live Interactive SaaS Preview Mockup OR Custom Uploaded Hero Banner */}
            <div>
              {h.showLivePreview ? (
                <div className="pub-mockup">
                  <div className="pub-mockup-bar">
                    <div className="pub-dots">
                      <span style={{ background: '#ef4444' }} />
                      <span style={{ background: '#f59e0b' }} />
                      <span style={{ background: '#10b981' }} />
                    </div>
                    <strong>{b.siteName} — লাইভ কোর ব্যাংকিং প্রিভিউ</strong>
                    <span className="badge badge-green">লাইভ</span>
                  </div>
                  <div className="pub-mockup-body">
                    <div className="pub-mockup-side">
                      <div style={{ fontWeight: 800, color: '#6ee7b7', marginBottom: 4 }}>{b.siteNameEn}</div>
                      <div className="pub-mockup-side-item active">ড্যাশবোর্ড</div>
                      <div className="pub-mockup-side-item">সদস্য ব্যবস্থাপনা</div>
                      <div className="pub-mockup-side-item">সঞ্চয় ও DPS</div>
                      <div className="pub-mockup-side-item">ঋণ ও কিস্তি</div>
                      <div className="pub-mockup-side-item">FDR ও শেয়ার</div>
                      <div className="pub-mockup-side-item">ব্যাংক ও একাউন্টস</div>
                      <div className="pub-mockup-side-item">রিপোর্ট ও ব্যালেন্স</div>
                      <div className="pub-mockup-side-item">ওয়েবসাইট CMS</div>
                    </div>
                    <div className="pub-mockup-main">
                      <div className="pub-mini-kpis">
                        <div className="pub-mini-kpi">
                          <small>সক্রিয় সদস্য</small>
                          <strong style={{ color: '#0f766e' }}>{formatNumber(liveStats.active_members, lang)} জন</strong>
                        </div>
                        <div className="pub-mini-kpi">
                          <small>মোট সঞ্চয় স্থিতি</small>
                          <strong style={{ color: '#059669' }}>{formatMoney(liveStats.total_savings, lang)}</strong>
                        </div>
                        <div className="pub-mini-kpi">
                          <small>চলমান বকেয়া ঋণ</small>
                          <strong style={{ color: '#2563eb' }}>{formatMoney(liveStats.due_loans, lang)}</strong>
                        </div>
                        <div className="pub-mini-kpi">
                          <small>সাম্প্রতিক কালেকশন</small>
                          <strong style={{ color: '#d97706' }}>{formatMoney(liveStats.recent_collection, lang)}</strong>
                        </div>
                      </div>
                      <div style={{ background: '#fff', borderRadius: 10, padding: 12, border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, marginBottom: 8 }}>
                          <span>মাসিক সঞ্চয় ও কিস্তি গ্রাফ</span>
                          <span className="badge badge-green">বৃদ্ধি +১৮%</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 82, paddingTop: 10 }}>
                          {[42, 58, 52, 74, 68, 92].map((val, i) => (
                            <div key={i} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
                              <div
                                style={{
                                  width: '100%',
                                  height: `${val}%`,
                                  borderRadius: '6px 6px 2px 2px',
                                  background: i === 5 ? 'linear-gradient(180deg,#059669,#047857)' : 'linear-gradient(180deg,#60a5fa,#2563eb)',
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                      <Link href="/login" className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                        পূর্ণাঙ্গ ড্যাশবোর্ড ও ২৩টি মডিউল ওপেন করুন <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="pub-mockup" style={{ padding: 10 }}>
                  <img
                    src={h.heroImageUrl || '/images/office-hero.jpg'}
                    alt={b.siteName}
                    style={{ width: '100%', height: 340, objectFit: 'cover', borderRadius: 14, display: 'block' }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* 6 QUICK MODULE CARDS */}
          <div className="pub-quick-strip">
            {(cms.quickModules || []).map((qm) => (
              <Link href="/login" key={qm.id} className="pub-quick-card">
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: `${qm.accent}18`,
                    color: qm.accent,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <DynamicIcon name={qm.icon} size={19} color={qm.accent} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>{qm.title}</div>
                  <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{qm.subtitle}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST METRICS BAR */}
      <section className="pub-metrics-bar">
        <div className="pub-container pub-metrics-grid">
          {(cms.metrics || []).map((m) => (
            <div className="pub-metric-box" key={m.id}>
              <div className="pub-metric-val">{m.value}</div>
              <div className="pub-metric-lbl">{m.label}</div>
              <div className="pub-metric-sub">{m.sublabel}</div>
            </div>
          ))}
        </div>
      </section>

      {/* SOLUTIONS SECTION */}
      <section id="solutions" className="pub-section">
        <div className="pub-container">
          <div className="pub-section-head">
            <h2>{lang === 'bn' ? 'ক্ষুদ্রঋণ ও সমবায়ের পূর্ণাঙ্গ ডিজিটাল সমাধান' : 'Complete Digital Microcredit Solutions'}</h2>
            <p>
              {lang === 'bn'
                ? 'সদস্য ভর্তি থেকে শুরু করে লোন অনুমোদন, কিস্তি আদায়, DPS, FDR, শেয়ার, বিনিয়োগ ও ব্যালেন্স শিট — সবকিছু এক প্ল্যাটফর্মে।'
                : 'Everything from member KYC and loan disbursement to DPS, FDR, shares, investments, and balance sheet in one cloud ERP.'}
            </p>
          </div>
          <div className="pub-grid-2">
            {(cms.solutions || []).map((sol) => (
              <div className="pub-card" key={sol.id} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {sol.imageUrl && (
                  <img
                    src={sol.imageUrl}
                    alt={sol.title}
                    style={{ width: '100%', height: 190, objectFit: 'cover', borderRadius: 12 }}
                  />
                )}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="badge badge-green">{sol.badge}</span>
                  <DynamicIcon name={sol.icon} size={22} color="#059669" />
                </div>
                <h3 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#0f172a' }}>{sol.title}</h3>
                <p style={{ color: '#475569', fontSize: '0.94rem' }}>{sol.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section id="features" className="pub-section pub-section-alt">
        <div className="pub-container">
          <div className="pub-section-head">
            <h2>{lang === 'bn' ? 'আধুনিক মাইক্রোক্রেডিট পরিচালনার শক্তিশালী ফিচার' : 'Powerful Microcredit & Cooperative Features'}</h2>
            <p>অ্যাডমিন প্যানেলের ওয়েবসাইট CMS থেকে এই প্রতিটি ফিচার ও ছবি যেকোনো সময় সম্পাদনা বা নতুন যুক্ত করতে পারবেন।</p>
          </div>
          <div className="pub-grid-3">
            {(cms.features || []).map((feat) => (
              <div className="pub-card" key={feat.id}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: '#dcfce7',
                      color: '#047857',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <DynamicIcon name={feat.icon} size={22} color="#047857" />
                  </div>
                  <span className="badge badge-slate">{feat.category}</span>
                </div>
                <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: 8 }}>{feat.title}</h3>
                <p style={{ fontSize: '0.92rem', color: '#475569' }}>{feat.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MOBILE FIELD COLLECTION SHOWCASE */}
      <section id="mobile-app" className="pub-section">
        <div className="pub-container">
          <div className="pub-hero-grid">
            <div>
              <span className="badge badge-blue" style={{ marginBottom: 12 }}>{cms.mobileApp.subtitle}</span>
              <h2 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.3rem)', fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>
                {cms.mobileApp.title}
              </h2>
              <p style={{ color: '#475569', marginBottom: 20 }}>{cms.mobileApp.description}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
                {(cms.mobileApp.bullets || []).map((bl, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
                    <CheckCircle2 size={18} color="#059669" />
                    <span>{bl}</span>
                  </div>
                ))}
              </div>
              <div className="pub-cta-row">
                <Link href="/login" className="btn btn-primary">
                  <Smartphone size={18} /> ফিল্ড কালেকশন শীট দেখুন
                </Link>
                <Link href="/app/cms" className="btn btn-outline">
                  <Sliders size={18} /> CMS থেকে ছবি পরিবর্তন করুন
                </Link>
              </div>
            </div>
            <div>
              <div className="pub-card" style={{ padding: 12 }}>
                <img
                  src={cms.mobileApp.imageUrl || '/images/mobile-showcase.jpg'}
                  alt={cms.mobileApp.title}
                  style={{ width: '100%', height: 340, objectFit: 'cover', borderRadius: 12, display: 'block' }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING PLANS */}
      <section id="pricing" className="pub-section pub-section-alt">
        <div className="pub-container">
          <div className="pub-section-head">
            <h2>{lang === 'bn' ? 'স্বচ্ছ ও সাশ্রয়ী মূল্য পরিকল্পনা' : 'Transparent Subscription Packages'}</h2>
            <p>আপনার সমিতির সদস্য সংখ্যা অনুযায়ী প্যাকেজ বেছে নিন — অ্যাডমিন প্যানেল থেকে যেকোনো প্যাকেজের দাম ও সুবিধা পরিবর্তনযোগ্য।</p>
          </div>
          <div className="pub-grid-4">
            {(cms.pricing || []).map((plan) => (
              <div className={`pub-pricing-card ${plan.popular ? 'popular' : ''}`} key={plan.id}>
                {plan.popular && <span className="pub-popular-tag">সবচেয়ে জনপ্রিয়</span>}
                <h3 style={{ fontSize: '1.22rem', fontWeight: 800, color: '#0f172a' }}>{plan.name}</h3>
                <div style={{ fontSize: '0.84rem', color: '#059669', fontWeight: 700, marginTop: 4 }}>{plan.memberLimit}</div>
                <div style={{ margin: '18px 0', display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a' }}>৳{plan.price}</span>
                  <span style={{ color: '#64748b', fontSize: '0.88rem' }}>/ {plan.period}</span>
                </div>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 22, flex: 1 }}>
                  {(plan.features || []).map((f, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.88rem', color: '#334155' }}>
                      <CheckCircle2 size={16} color="#059669" style={{ marginTop: 2, flexShrink: 0 }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/login" className={plan.popular ? 'btn btn-primary' : 'btn btn-outline'} style={{ width: '100%' }}>
                  {plan.ctaText}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE PUBLIC NOTICES FROM DATABASE */}
      <section id="notices" className="pub-section">
        <div className="pub-container">
          <div className="pub-section-head">
            <h2>{lang === 'bn' ? 'সমিতির সর্বশেষ নোটিশ ও বিজ্ঞপ্তি' : 'Latest Society Notices & Announcements'}</h2>
            <p>অ্যাডমিন প্যানেলের নোটিশ বোর্ড থেকে প্রকাশিত সকল পাবলিক নোটিশ এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হয়।</p>
          </div>
          <div className="pub-grid-2">
            {notices.length === 0 ? (
              <div className="pub-card">কোনো পাবলিক নোটিশ এখনো যুক্ত করা হয়নি।</div>
            ) : (
              notices.map((n) => (
                <div className="pub-card" key={n.id}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span className="badge badge-amber"><Megaphone size={13} /> জরুরি নোটিশ</span>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{n.meeting_date?.slice(0, 10)}</span>
                  </div>
                  <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: 8 }}>{n.title}</h3>
                  <p style={{ fontSize: '0.92rem', color: '#475569' }}>{n.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* CLIENTS & TESTIMONIALS */}
      <section className="pub-section pub-section-alt">
        <div className="pub-container">
          <div className="pub-section-head">
            <h2>{lang === 'bn' ? 'আমাদের সম্মানিত সমবায় সমিতি ও মতামত' : 'Trusted Cooperatives & Testimonials'}</h2>
          </div>

          <div className="pub-grid-4" style={{ marginBottom: 34 }}>
            {(cms.clients || []).map((cl) => (
              <div className="pub-card" key={cl.id} style={{ textAlign: 'center', padding: 18 }}>
                {cl.logoUrl ? (
                  <img src={cl.logoUrl} alt={cl.name} style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 12, margin: '0 auto 10px' }} />
                ) : (
                  <div style={{ width: 46, height: 46, borderRadius: 12, background: '#dcfce7', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontWeight: 800 }}>
                    <Building2 size={22} />
                  </div>
                )}
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{cl.name}</div>
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>{cl.location} · {cl.membersCount}</div>
              </div>
            ))}
          </div>

          <div className="pub-grid-3">
            {(cms.testimonials || []).map((t) => (
              <div className="pub-card" key={t.id}>
                <div style={{ display: 'flex', gap: 3, marginBottom: 10 }}>
                  {Array.from({ length: t.rating || 5 }).map((_, i) => (
                    <Star key={i} size={15} fill="#f59e0b" color="#f59e0b" />
                  ))}
                </div>
                <p style={{ color: '#334155', fontSize: '0.94rem', marginBottom: 16 }}>“{t.quote}”</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {t.avatarUrl ? (
                    <img src={t.avatarUrl} alt={t.name} style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#059669', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                      {t.name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{t.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{t.role}, {t.organization}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="pub-section">
        <div className="pub-container" style={{ maxWidth: 820 }}>
          <div className="pub-section-head">
            <h2>{lang === 'bn' ? 'সচরাচর জিজ্ঞাসিত প্রশ্নোত্তর (FAQ)' : 'Frequently Asked Questions'}</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(cms.faqs || []).map((fq) => {
              const isOpen = openFaq === fq.id;
              return (
                <div key={fq.id} className="pub-card" style={{ padding: '16px 20px' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : fq.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'none',
                      border: 'none',
                      textAlign: 'left',
                      fontWeight: 700,
                      fontSize: '1rem',
                      color: '#0f172a',
                    }}
                  >
                    <span>{fq.question}</span>
                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {isOpen && <p style={{ marginTop: 10, color: '#475569', fontSize: '0.93rem' }}>{fq.answer}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer id="contact" className="pub-footer">
        <div className="pub-container">
          <div className="pub-grid-3" style={{ paddingBottom: 34, borderBottom: '1px solid rgba(110,231,183,0.18)' }}>
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.25rem', fontWeight: 800, marginBottom: 10 }}>{b.siteName}</h3>
              <p style={{ fontSize: '0.9rem', color: '#a7f3d0', marginBottom: 12 }}>{cms.footer.aboutText}</p>
              <div className="badge badge-amber">{b.regNo}</div>
            </div>
            <div>
              <h4 style={{ color: '#fff', fontWeight: 700, marginBottom: 12 }}>দ্রুত লিংক</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem' }}>
                <Link href="/login">কোর ব্যাংকিং ড্যাশবোর্ড লগইন</Link>
                <Link href="/app/cms">ওয়েবসাইট CMS অ্যাডমিন প্যানেল</Link>
                <a href="#pricing">সাবস্ক্রিপশন ও মূল্য তালিকা</a>
                <a href="#notices">সর্বশেষ নোটিশ বোর্ড</a>
              </div>
            </div>
            <div>
              <h4 style={{ color: '#fff', fontWeight: 700, marginBottom: 12 }}>যোগাযোগ ও সাপোর্ট</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><MapPin size={16} color="#fbbf24" /> {b.address}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Phone size={16} color="#fbbf24" /> {b.whatsapp} ({b.supportHours})</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Mail size={16} color="#fbbf24" /> {b.email}</div>
              </div>
            </div>
          </div>
          <div style={{ paddingTop: 20, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: '0.84rem', color: '#a7f3d0' }}>
            <span>{cms.footer.copyright}</span>
            <span>bKash · Nagad · Rocket · SSL 256-bit Secured</span>
          </div>
        </div>
      </footer>

      {/* VIDEO MODAL */}
      {showVideo && (
        <div className="erp-modal-backdrop" onClick={() => setShowVideo(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 760 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3>SomityPro সফটওয়্যার ডেমো ও টিউটোরিয়াল</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowVideo(false)}>
                <X size={16} /> বন্ধ করুন
              </button>
            </div>
            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, borderRadius: 12, overflow: 'hidden', background: '#0f172a' }}>
              <iframe
                src={h.videoUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ'}
                title="SomityPro Tutorial"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
