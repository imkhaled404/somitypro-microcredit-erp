# SomityPro Microcredit Core Banking ERP & Dynamic Website CMS

**শাপলা সমবায় সমিতি লিঃ / SomityPro** — Full-stack Microcredit & Cooperative Society Core Banking Web Application + Section-by-Section Website CMS Admin Panel built with **Next.js (App Router, TypeScript)** and **Neon PostgreSQL**.

## Demo Credentials
- **Super Admin**: `demo` / `123456`
- **Branch Manager**: `manager` / `123456`
- **Field Officer**: `officer1` / `123456`
- **Accountant**: `accountant` / `123456`

## Key Modules Included (23 Modules)
1. **Dynamic Public Website (`/`)**: Fully controlled section-by-section from `/app/cms` (Branding, Logo, Hero Banner/Mockup, Trust Metrics, Quick Modules, Solutions, Features, Mobile App Showcase, Pricing Plans, Client Societies, Testimonials, Live Public Notices, FAQs, and Footer).
2. **Website CMS & Persistent Cloud Media Library (`/app/cms`)**: Edit every text/section and upload JPG/PNG/WebP images directly into PostgreSQL (`/api/media/[id]`).
3. **Core Microcredit ERP (`/app/dashboard`)**:
   - Home Dashboard (Overdue Warning Banner, Emerald Hero Card, 130+ Searchable Quick Launcher, 4 Gradient KPI Cards, 6-Month Chart, PAR 30/60/90+ Risk Breakdown, Recent Feed)
   - Area, Branches & Centers Setup
   - Member Management (2-Step Admission Wizard, Photo Upload, Blank Printable Form, CSV Bulk Import, Profile/Passbook Modal, Center Transfer, Fees/Late Fees/Service Charges)
   - Savings Management (Deposit, Withdraw, Profit Calculator, Bulk Profit Distribution, Thermal 80mm Receipt Print)
   - Loan Management (Apply/Disburse with Guarantor & Stamps, Approval Queue, Smart Collection Entry, Rescheduling, Early Close, Overdue & PAR, Printable Daily Collection Sheet, Bulk Collection Entry)
   - DPS & FDR Management (Calculators, Schemes, Collections, Profit Payout, Encashment)
   - Shares & Share Certificate Generator + Dividend Distribution
   - Project Investments & ROI Tracking
   - Insurance / Welfare Fund & Automated Loan Waiver
   - Income/Expense Vouchers, Opening Cash, Bank Accounts, External Loans & Karj-e-Hasana
   - Complete Reports & Financial Statements (Daily Collection, Executive Summary, Due/PAR, Member Balance Sheet, Trial Balance, Profit & Loss, Balance Sheet, Staff KPI — with Print & Excel CSV Export)
   - Staff Management (Designations, 20-Module Permissions Matrix, Daily Attendance, Printable Staff ID Card)
   - SMS/Email Gateway, Store Inventory (Passbooks & Stamps), Notice Board & Meeting Resolutions, Society Settings & Theme Customizer, Billing, Support & Audit Log.

## Environment Variables
```env
DATABASE_URL=postgresql://...
AUTH_SECRET=your-secret-key
```
