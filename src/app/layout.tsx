import type { Metadata } from 'next';
import { Hind_Siliguri, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bengali',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-latin',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SomityPro Multi-Tenant SaaS | শাপলা সমবায় সমিতি লিঃ — ডিজিটাল ক্ষুদ্রঋণ কোর ব্যাংকিং',
  description:
    'সমবায় সমিতি ও ক্ষুদ্রঋণ প্রতিষ্ঠানের জন্য সম্পূর্ণ Multi-Tenant SaaS কোর ব্যাংকিং ERP, সঞ্চয়, ঋণ, DPS, FDR, শেয়ার, বিনিয়োগ, একাউন্টস ও ওয়েবসাইট CMS সিস্টেম।',
  manifest: '/manifest.json',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${hindSiliguri.variable} ${jakarta.variable}`}>
      <body>{children}</body>
    </html>
  );
}
