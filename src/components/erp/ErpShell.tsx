'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Menu, X, ChevronDown, ChevronRight, Bell, LogOut, Globe, ZoomIn, ZoomOut,
  Printer, CheckCircle2, AlertCircle, LayoutDashboard, MapPin, Users, PiggyBank,
  HandCoins, Layers, Landmark, PieChart, TrendingUp, ShieldCheck, Receipt,
  Building2, Repeat, BarChart3, UserCheck, Package, Megaphone, Settings,
  CreditCard, LifeBuoy, ExternalLink,
} from 'lucide-react';
import { ERP_MENUS, MainMenuGroup } from '@/lib/menuRegistry';
import { BootstrapData, ReceiptData } from './ErpTypes';
import DashboardModule from './DashboardModule';
import BranchesCentersMembersModule from './BranchesCentersMembersModule';
import SavingsLoansModule from './SavingsLoansModule';
import DepositsCapitalModule from './DepositsCapitalModule';
import FinanceReportsAdminModule from './FinanceReportsAdminModule';
import CmsManager from './CmsManager';
import { formatDateBn, formatMoney, formatNumber } from '@/lib/format';

function MenuIcon({ name, size = 17 }: { name: string; size?: number }) {
  switch (name) {
    case 'LayoutDashboard': return <LayoutDashboard size={size} />;
    case 'Globe': return <Globe size={size} />;
    case 'MapPin': return <MapPin size={size} />;
    case 'Users': return <Users size={size} />;
    case 'PiggyBank': return <PiggyBank size={size} />;
    case 'HandCoins': return <HandCoins size={size} />;
    case 'Layers': return <Layers size={size} />;
    case 'Landmark': return <Landmark size={size} />;
    case 'PieChart': return <PieChart size={size} />;
    case 'TrendingUp': return <TrendingUp size={size} />;
    case 'ShieldCheck': return <ShieldCheck size={size} />;
    case 'Receipt': return <Receipt size={size} />;
    case 'Building2': return <Building2 size={size} />;
    case 'Repeat': return <Repeat size={size} />;
    case 'BarChart3': return <BarChart3 size={size} />;
    case 'UserCheck': return <UserCheck size={size} />;
    case 'Bell': return <Bell size={size} />;
    case 'Package': return <Package size={size} />;
    case 'Megaphone': return <Megaphone size={size} />;
    case 'Settings': return <Settings size={size} />;
    case 'CreditCard': return <CreditCard size={size} />;
    case 'LifeBuoy': return <LifeBuoy size={size} />;
    default: return <LayoutDashboard size={size} />;
  }
}

export default function ErpShell({ initialRoute }: { initialRoute: string }) {
  const router = useRouter();
  const [route, setRoute] = useState(initialRoute || 'dashboard');
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<'bn' | 'en'>('bn');
  const [zoom, setZoom] = useState(100);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ members: true, loans: true });
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const notify = useCallback((msg: string, isError?: boolean) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/erp/bootstrap');
      if (res.status === 401) {
        router.replace('/login');
        return;
      }
      const data = await res.json();
      setBootstrap(data);
    } catch {
      notify('ড্যাশবোর্ড লোড করতে সমস্যা হয়েছে', true);
    } finally {
      setLoading(false);
    }
  }, [router, notify]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    setRoute(initialRoute || 'dashboard');
  }, [initialRoute]);

  function navigateTo(nextRoute: string) {
    setRoute(nextRoute);
    setMobileMenuOpen(false);
    window.history.pushState(null, '', `/app/${nextRoute}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleGroup(id: string) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }

  if (loading || !bootstrap) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f2f8f5', color: '#064e3b', fontWeight: 700 }}>
        শাপলা সমবায় সমিতি লিঃ — কোর ব্যাংকিং ড্যাশবোর্ড লোড হচ্ছে...
      </div>
    );
  }

  const s = bootstrap.settings;
  const sharedProps = {
    route,
    lang,
    bootstrap,
    onNavigate: navigateTo,
    onNotify: notify,
    onRefreshBootstrap: loadBootstrap,
    onPrintReceipt: setReceipt,
  };

  function renderMainContent() {
    if (route === 'dashboard') return <DashboardModule {...sharedProps} />;
    if (route === 'cms') return <CmsManager onNotify={notify} />;
    if (route.startsWith('branches') || route.startsWith('centers') || route.startsWith('members')) {
      return <BranchesCentersMembersModule {...sharedProps} />;
    }
    if (route.startsWith('savings') || route.startsWith('loans') || route.startsWith('collections')) {
      return <SavingsLoansModule {...sharedProps} />;
    }
    if (route.startsWith('dps') || route.startsWith('fdr') || route.startsWith('shares') || route.startsWith('investments') || route.startsWith('insurance')) {
      return <DepositsCapitalModule {...sharedProps} />;
    }
    return <FinanceReportsAdminModule {...sharedProps} />;
  }

  return (
    <div
      className="erp-shell"
      style={{
        ['--brand-primary' as string]: s.brandPrimary || '#059669',
        ['--brand-deep' as string]: s.brandDeep || '#083c30',
        fontSize: `${zoom}%`,
      }}
    >
      {/* EMERALD SIDEBAR */}
      <aside className={`erp-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="erp-side-brand">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 11, background: '#10b981', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, overflow: 'hidden', flexShrink: 0 }}>
                {s.logoUrl ? <img src={s.logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : 'SP'}
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#fff', lineHeight: 1.2 }}>{s.orgNameBn}</div>
                <div style={{ fontSize: '0.72rem', color: '#a7f3d0' }}>{s.subtitleBn || 'ডিজিটাল কোর ব্যাংকিং সিস্টেম'}</div>
              </div>
            </div>
            <button type="button" className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', display: mobileMenuOpen ? 'inline-flex' : 'none' }} onClick={() => setMobileMenuOpen(false)}>
              <X size={15} />
            </button>
          </div>
          <div className="erp-side-reg">{s.regNo}</div>
        </div>

        <div className="erp-side-ribbon">
          <span>{lang === 'bn' ? 'প্রধান মেনু তালিকা' : 'MAIN NAVIGATION'}</span>
          <span style={{ color: '#fbbf24' }}>v3.5 Pro</span>
        </div>

        <div className="erp-side-scroll">
          {ERP_MENUS.map((group: MainMenuGroup) => {
            const isStandalone = !group.submenus || group.submenus.length === 0;
            const isGroupActive = isStandalone
              ? route === group.route
              : group.submenus?.some((sub) => sub.route === route);
            const isOpen = Boolean(openGroups[group.id] || isGroupActive);

            return (
              <div key={group.id}>
                <button
                  type="button"
                  className={`erp-menu-btn ${isGroupActive ? 'active' : ''}`}
                  onClick={() => {
                    if (isStandalone && group.route) navigateTo(group.route);
                    else toggleGroup(group.id);
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <MenuIcon name={group.icon} size={16} />
                    <span>{lang === 'bn' ? group.labelBn : group.labelEn}</span>
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {group.badge && <span className="erp-live-pill">{group.badge}</span>}
                    {!isStandalone && (isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />)}
                  </span>
                </button>

                {!isStandalone && isOpen && (
                  <div className="erp-submenu-list">
                    {group.submenus!.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={`erp-submenu-pill ${route === sub.route ? 'active' : ''}`}
                        onClick={() => navigateTo(sub.route)}
                      >
                        <ChevronRight size={13} color="#059669" />
                        <span>{lang === 'bn' ? sub.labelBn : sub.labelEn}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="erp-side-footer">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#fff' }}>{bootstrap.user.full_name}</div>
            <div style={{ fontSize: '0.72rem', color: '#a7f3d0' }}>{bootstrap.user.designation}</div>
          </div>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout} title="লগ আউট">
            <LogOut size={14} /> লগ আউট
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <div className={`erp-main-wrap ${sidebarCollapsed ? 'expanded' : ''}`}>
        {/* FROSTED TOPBAR */}
        <header className="erp-topbar">
          <div className="erp-topbar-group">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                if (window.innerWidth <= 860) setMobileMenuOpen((v) => !v);
                else setSidebarCollapsed((v) => !v);
              }}
              title="মেনু টগল"
            >
              <Menu size={16} />
            </button>
            <div className="erp-pill">
              আজকের তারিখ: <strong>{formatDateBn(new Date(), lang)}</strong>
            </div>
            <button
              type="button"
              className="erp-pill"
              style={{
                background: s.transactionsEnabled ? '#dcfce7' : '#fee2e2',
                borderColor: s.transactionsEnabled ? '#86efac' : '#fca5a5',
                color: s.transactionsEnabled ? '#166534' : '#991b1b',
              }}
              onClick={() => navigateTo('settings')}
            >
              ● {s.transactionsEnabled ? 'লেনদেন চালু' : 'লেনদেন বন্ধ'}
            </button>
          </div>

          <div className="erp-topbar-group">
            <Link href="/" target="_blank" className="erp-pill" style={{ borderColor: '#bfdbfe', color: '#1d4ed8' }}>
              <ExternalLink size={14} /> পাবলিক সাইট
            </Link>

            <button type="button" className="erp-pill" onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}>
              <Globe size={14} /> {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>

            <div className="erp-pill" style={{ gap: 4, padding: '4px 8px' }}>
              <button type="button" style={{ border: 'none', background: 'none' }} onClick={() => setZoom((z) => Math.max(85, z - 5))} title="জুম আউট">
                <ZoomOut size={14} />
              </button>
              <span style={{ fontSize: '0.78rem', minWidth: 36, textAlign: 'center' }}>{zoom}%</span>
              <button type="button" style={{ border: 'none', background: 'none' }} onClick={() => setZoom((z) => Math.min(115, z + 5))} title="জুম ইন">
                <ZoomIn size={14} />
              </button>
            </div>

            <button type="button" className="erp-pill" onClick={() => navigateTo('loans/overdue')} title="বকেয়া কিস্তি সতর্কতা">
              <Bell size={14} color="#dc2626" />
              <span className="badge badge-red">{formatNumber(bootstrap.kpi.overdue_installments, lang)}</span>
            </button>

            <select className="select" style={{ width: 'auto', padding: '5px 10px', fontSize: '0.82rem' }} value={selectedBranch} onChange={(e) => setSelectedBranch(e.target.value)}>
              <option value="all">সকল শাখা</option>
              {bootstrap.branches.map((b) => <option key={b.id} value={b.id}>{b.name_bn}</option>)}
            </select>
          </div>
        </header>

        {/* ACTIVE MODULE VIEW */}
        <main className="erp-content">{renderMainContent()}</main>
      </div>

      {/* THERMAL 80MM RECEIPT PRINT MODAL */}
      {receipt && (
        <div className="erp-modal-backdrop" onClick={() => setReceipt(null)}>
          <div className="erp-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="thermal-receipt">
              <div style={{ textAlign: 'center', borderBottom: '1px dashed #64748b', paddingBottom: 10, marginBottom: 10 }}>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#064e3b' }}>{s.orgNameBn}</div>
                <div style={{ fontSize: '0.74rem', color: '#475569' }}>{s.address} · {s.phone}</div>
                <div style={{ marginTop: 6, fontWeight: 700, background: '#ecfdf5', padding: '3px 8px', borderRadius: 6 }}>{receipt.title}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>রসিদ নং:</span><strong>{receipt.receiptNo}</strong></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>তারিখ:</span><span>{formatDateBn(receipt.date, lang)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>সদস্য/প্রাপক:</span><strong>{receipt.memberName}</strong></div>
                {receipt.method && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>মাধ্যম:</span><span>{receipt.method}</span></div>}
                {receipt.extraLines?.map((ln, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{ln.label}:</span><strong>{ln.value}</strong></div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #64748b', paddingTop: 8, marginTop: 4, fontSize: '1rem', fontWeight: 800, color: '#047857' }}>
                  <span>মোট পরিমাণ:</span><span>{formatMoney(receipt.amount, lang)}</span>
                </div>
                {receipt.note && <div style={{ fontSize: '0.78rem', color: '#475569' }}>মন্তব্য: {receipt.note}</div>}
              </div>
              <div style={{ textAlign: 'center', marginTop: 14, fontSize: '0.74rem', color: '#64748b', borderTop: '1px dashed #cbd5e1', paddingTop: 8 }}>
                আদায়কারী: {bootstrap.user.full_name} · ডিজিটাল রসিদ (স্বাক্ষর নিষ্প্রয়োজন)
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 14 }} className="no-print">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                <Printer size={14} /> রসিদ প্রিন্ট করুন
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setReceipt(null)}>
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className={`erp-toast ${toast.isError ? 'error' : ''}`}>
          {toast.isError ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
