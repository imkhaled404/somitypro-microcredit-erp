'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle, UserPlus, HandCoins, FileSpreadsheet, Users, PiggyBank,
  Search, ArrowUpRight, ArrowDownLeft, ShieldAlert, Globe, ChevronRight,
} from 'lucide-react';
import { ModuleSharedProps } from './ErpTypes';
import { ERP_MENUS } from '@/lib/menuRegistry';
import { formatDateBn, formatMoney, formatNumber } from '@/lib/format';

export default function DashboardModule({ lang, bootstrap, onNavigate }: ModuleSharedProps) {
  const { kpi, chart, recentTransactions, par, settings } = bootstrap;
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');

  const allQuickTiles = useMemo(() => {
    const tiles: Array<{ id: string; catId: string; catLabel: string; label: string; route: string }> = [];
    for (const g of ERP_MENUS) {
      if (g.submenus && g.submenus.length > 0) {
        for (const sub of g.submenus) {
          tiles.push({
            id: sub.id,
            catId: g.id,
            catLabel: lang === 'bn' ? g.labelBn : g.labelEn,
            label: lang === 'bn' ? sub.labelBn : sub.labelEn,
            route: sub.route,
          });
        }
      } else if (g.route && g.route !== 'dashboard') {
        tiles.push({
          id: g.id,
          catId: g.id,
          catLabel: lang === 'bn' ? g.labelBn : g.labelEn,
          label: lang === 'bn' ? g.labelBn : g.labelEn,
          route: g.route,
        });
      }
    }
    return tiles;
  }, [lang]);

  const filteredTiles = useMemo(() => {
    return allQuickTiles.filter((t) => {
      const matchCat = selectedCat === 'all' || t.catId === selectedCat;
      const matchSearch = !search.trim() || t.label.toLowerCase().includes(search.toLowerCase()) || t.catLabel.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [allQuickTiles, selectedCat, search]);

  const maxChartVal = Math.max(
    10000,
    ...chart.map((c) => Math.max(c.savings, c.loans))
  );

  const parTotal = (par.par_30 || 0) + (par.par_60 || 0) + (par.par_90_plus || 0);
  const parRatio = par.total_portfolio > 0 ? ((parTotal / par.total_portfolio) * 100).toFixed(1) : '0.0';

  return (
    <div>
      {/* OVERDUE WARNING BANNER */}
      {kpi.overdue_loans_count > 0 && (
        <div className="erp-alert-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <AlertTriangle size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#991b1b', fontSize: '0.96rem' }}>
                সতর্কতা: {formatNumber(kpi.overdue_loans_count, lang)} টি ঋণে মোট {formatNumber(kpi.overdue_installments, lang)} টি কিস্তি বকেয়া রয়েছে!
              </div>
              <div style={{ fontSize: '0.82rem', color: '#7f1d1d' }}>
                প্রতি মাসের ১–৩০ তারিখের মধ্যে কিস্তি পরিশোধ না করলে নির্ধারিত লেট ফি ও PAR রিস্ক যুক্ত হবে।
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" style={{ borderColor: '#fca5a5', color: '#991b1b' }} onClick={() => onNavigate('reports/collection_due')}>
              বকেয়া ও জরিমানা রিপোর্ট
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onNavigate('loans/collection_entry')}>
              কিস্তি আদায় করুন
            </button>
          </div>
        </div>
      )}

      {/* BREADCRUMB & QUICK CTA PILLS */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div style={{ fontSize: '0.88rem', color: '#475569', fontWeight: 600 }}>
          {lang === 'bn' ? 'হোম / মূল ড্যাশবোর্ড' : 'Home / Main Dashboard'}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('members/create')}>
            <UserPlus size={15} /> {lang === 'bn' ? 'নতুন সদস্য' : 'New Member'}
          </button>
          <button type="button" className="btn btn-blue btn-sm" onClick={() => onNavigate('loans/collection_entry')}>
            <HandCoins size={15} /> {lang === 'bn' ? 'আদায় এন্ট্রি' : 'Collection Entry'}
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('collections/sheet')}>
            <FileSpreadsheet size={15} /> {lang === 'bn' ? 'কালেকশন শীট' : 'Collection Sheet'}
          </button>
          <button type="button" className="btn btn-amber btn-sm" onClick={() => onNavigate('cms')}>
            <Globe size={15} /> {lang === 'bn' ? 'ওয়েবসাইট CMS' : 'Website CMS'}
          </button>
        </div>
      </div>

      {/* HERO WELCOME CARD */}
      <div className="erp-hero-card">
        <div>
          <div style={{ fontSize: '0.86rem', color: '#a7f3d0', fontWeight: 600 }}>
            স্বাগতম, {bootstrap.user.full_name} · {settings.orgNameBn}
          </div>
          <div style={{ fontSize: '0.94rem', color: '#d1fae5', marginTop: 6 }}>
            {lang === 'bn' ? 'সর্বমোট সঞ্চয় স্থিতি (ব্যালেন্স)' : 'Total Savings Balance'}
          </div>
          <div className="erp-hero-gold">{formatMoney(kpi.total_savings, lang)}</div>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 10, fontSize: '0.86rem', color: '#d1fae5' }}>
            <span>হাতে নগদ: <strong>{formatMoney(kpi.cash_in_hand, lang)}</strong></span>
            <span>ব্যাংক স্থিতি: <strong>{formatMoney(kpi.total_bank, lang)}</strong></span>
            <span>মোট DPS: <strong>{formatMoney(kpi.total_dps, lang)}</strong></span>
            <span>মোট FDR: <strong>{formatMoney(kpi.total_fdr, lang)}</strong></span>
          </div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(110,231,183,0.3)', borderRadius: 14, padding: '14px 20px', minWidth: 210 }}>
          <div style={{ fontSize: '0.8rem', color: '#a7f3d0' }}>আজকের মোট আদায় (সঞ্চয় + কিস্তি)</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#fff', marginTop: 4 }}>
            {formatMoney((kpi.today_savings || 0) + (kpi.today_loan_collection || 0), lang)}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#fde68a', marginTop: 4 }}>
            অপেক্ষমাণ ঋণ আবেদন: {formatNumber(kpi.pending_loans_count, lang)} টি
          </div>
        </div>
      </div>

      {/* 4 GRADIENT KPI CARDS */}
      <div className="erp-kpi-grid">
        <div className="erp-kpi-card kpi-teal" onClick={() => onNavigate('members')} style={{ cursor: 'pointer' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.86rem', opacity: 0.92 }}>{lang === 'bn' ? 'সক্রিয় সদস্য' : 'Active Members'}</span>
            <Users size={20} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{formatNumber(kpi.active_members, lang)}</div>
          <div style={{ fontSize: '0.78rem', opacity: 0.9 }}>
            {formatNumber(kpi.total_centers, lang)} টি সক্রিয় কেন্দ্র · মোট {formatNumber(kpi.total_members, lang)}
          </div>
        </div>

        <div className="erp-kpi-card kpi-emerald" onClick={() => onNavigate('savings/management')} style={{ cursor: 'pointer' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.86rem', opacity: 0.92 }}>{lang === 'bn' ? 'মোট সঞ্চয় ব্যালেন্স' : 'Total Savings'}</span>
            <PiggyBank size={20} />
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 800 }}>{formatMoney(kpi.total_savings, lang)}</div>
          <div style={{ fontSize: '0.78rem', opacity: 0.9 }}>আজ জমা: {formatMoney(kpi.today_savings, lang)}</div>
        </div>

        <div className="erp-kpi-card kpi-indigo" onClick={() => onNavigate('loans/management')} style={{ cursor: 'pointer' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.86rem', opacity: 0.92 }}>{lang === 'bn' ? 'বকেয়া ঋণ স্থিতি' : 'Outstanding Loans'}</span>
            <HandCoins size={20} />
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 800 }}>{formatMoney(kpi.total_due_loans, lang)}</div>
          <div style={{ fontSize: '0.78rem', opacity: 0.9 }}>{formatNumber(kpi.active_loans_count, lang)} টি চলমান সক্রিয় ঋণ</div>
        </div>

        <div className="erp-kpi-card kpi-coral" onClick={() => onNavigate('loans/overdue')} style={{ cursor: 'pointer' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.86rem', opacity: 0.92 }}>{lang === 'bn' ? 'বকেয়া কিস্তি ও PAR' : 'Overdue & PAR'}</span>
            <ShieldAlert size={20} />
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{formatNumber(kpi.overdue_installments, lang)} টি</div>
          <div style={{ fontSize: '0.78rem', opacity: 0.9 }}>
            PAR রিস্ক: {parRatio}% · আজ আদায়: {formatMoney(kpi.today_loan_collection, lang)}
          </div>
        </div>
      </div>

      {/* MODULE QUICK LAUNCHER */}
      <div className="erp-card">
        <div className="erp-card-head">
          <div className="erp-card-title">
            {lang === 'bn' ? `সকল মডিউল ও দ্রুত কার্যক্রম (${formatNumber(allQuickTiles.length, lang)})` : `All Modules & Quick Actions (${allQuickTiles.length})`}
          </div>
          <div style={{ position: 'relative', minWidth: 240 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
            <input
              className="input"
              style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7 }}
              placeholder="সাবমেনু বা মডিউল খুঁজুন..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="erp-tabs" style={{ marginBottom: 12 }}>
          <button type="button" className={`erp-tab ${selectedCat === 'all' ? 'active' : ''}`} onClick={() => setSelectedCat('all')}>
            সকল ({formatNumber(allQuickTiles.length, lang)})
          </button>
          {ERP_MENUS.filter((g) => g.submenus && g.submenus.length > 0).slice(0, 10).map((g) => (
            <button
              key={g.id}
              type="button"
              className={`erp-tab ${selectedCat === g.id ? 'active' : ''}`}
              onClick={() => setSelectedCat(g.id)}
            >
              {lang === 'bn' ? g.labelBn : g.labelEn}
            </button>
          ))}
        </div>

        <div className="erp-launcher-grid">
          {filteredTiles.slice(0, search ? 40 : 18).map((tile) => (
            <button key={tile.id} type="button" className="erp-launcher-tile" onClick={() => onNavigate(tile.route)}>
              <ChevronRight size={15} color="#059669" style={{ flexShrink: 0 }} />
              <span>{tile.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* CHART + RECENT TRANSACTIONS */}
      <div className="pub-grid-2">
        {/* 6-Month Bar Chart */}
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">মাসিক সংক্ষিপ্ত বিবরণ (শেষ ৬ মাস)</div>
            <div style={{ display: 'flex', gap: 12, fontSize: '0.8rem', fontWeight: 700 }}>
              <span style={{ color: '#0d9488' }}>● সঞ্চয় জমা</span>
              <span style={{ color: '#6366f1' }}>● কিস্তি আদায়</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14, height: 220, padding: '14px 8px 6px' }}>
            {chart.map((c) => {
              const savH = Math.max(8, Math.round((c.savings / maxChartVal) * 165));
              const lnH = Math.max(8, Math.round((c.loans / maxChartVal) * 165));
              return (
                <div key={c.ym} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 170 }}>
                    <div
                      title={`সঞ্চয়: ${formatMoney(c.savings, lang)}`}
                      style={{ width: 18, height: savH, background: 'linear-gradient(180deg,#14b8a6,#0f766e)', borderRadius: '5px 5px 2px 2px' }}
                    />
                    <div
                      title={`কিস্তি: ${formatMoney(c.loans, lang)}`}
                      style={{ width: 18, height: lnH, background: 'linear-gradient(180deg,#818cf8,#4f46e5)', borderRadius: '5px 5px 2px 2px' }}
                    />
                  </div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textAlign: 'center' }}>{c.label}</div>
                </div>
              );
            })}
          </div>

          {/* PAR Risk Mini Strip */}
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #e6f0eb', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <div style={{ background: '#fefce8', padding: '8px 10px', borderRadius: 8 }}>
              <div style={{ fontSize: '0.72rem', color: '#854d0e', fontWeight: 700 }}>PAR (১–৩০ দিন)</div>
              <div style={{ fontWeight: 800, color: '#713f12' }}>{formatMoney(par.par_30, lang)}</div>
            </div>
            <div style={{ background: '#fff7ed', padding: '8px 10px', borderRadius: 8 }}>
              <div style={{ fontSize: '0.72rem', color: '#9a3412', fontWeight: 700 }}>PAR (৩১–৬০ দিন)</div>
              <div style={{ fontWeight: 800, color: '#7c2d12' }}>{formatMoney(par.par_60, lang)}</div>
            </div>
            <div style={{ background: '#fef2f2', padding: '8px 10px', borderRadius: 8 }}>
              <div style={{ fontSize: '0.72rem', color: '#991b1b', fontWeight: 700 }}>PAR (৬০+ দিন)</div>
              <div style={{ fontWeight: 800, color: '#7f1d1d' }}>{formatMoney(par.par_90_plus, lang)}</div>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="erp-card">
          <div className="erp-card-head">
            <div className="erp-card-title">সাম্প্রতিক লেনদেন</div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onNavigate('reports/daily_collection')}>
              সব রিপোর্ট দেখুন
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, maxHeight: 310, overflowY: 'auto' }}>
            {recentTransactions.map((tx, idx) => {
              const isPos = tx.signed_amount >= 0;
              return (
                <div
                  key={`${tx.source}-${tx.id}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 11px',
                    borderRadius: 10,
                    background: '#f8fcfa',
                    border: '1px solid #e2ece7',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9,
                        background: isPos ? '#dcfce7' : '#fee2e2',
                        color: isPos ? '#047857' : '#dc2626',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isPos ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{tx.member_name} ({tx.member_code})</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        {tx.label} · {tx.payment_method} · {formatDateBn(tx.tx_date, lang)}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', color: isPos ? '#047857' : '#dc2626' }}>
                    {isPos ? '+' : ''}{formatMoney(tx.signed_amount, lang)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
