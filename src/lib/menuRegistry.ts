export interface SubMenuItem {
  id: string;
  labelBn: string;
  labelEn: string;
  route: string;
}

export interface MainMenuGroup {
  id: string;
  labelBn: string;
  labelEn: string;
  icon: string;
  route?: string;
  badge?: string;
  submenus?: SubMenuItem[];
}

export const ERP_MENUS: MainMenuGroup[] = [
  {
    id: 'dashboard',
    labelBn: 'হোম ড্যাশবোর্ড',
    labelEn: 'Home Dashboard',
    icon: 'LayoutDashboard',
    route: 'dashboard',
    badge: 'লাইভ',
  },
  {
    id: 'cms',
    labelBn: 'ওয়েবসাইট CMS কন্ট্রোল',
    labelEn: 'Website CMS Admin',
    icon: 'Globe',
    route: 'cms',
    badge: 'CMS',
  },
  {
    id: 'centers',
    labelBn: 'এরিয়া বা কেন্দ্র সেটআপ',
    labelEn: 'Area & Center Setup',
    icon: 'MapPin',
    submenus: [
      { id: 'branches', labelBn: 'শাখা / ব্রাঞ্চ তালিকা', labelEn: 'Branch List', route: 'branches' },
      { id: 'centers_list', labelBn: 'সকল কেন্দ্র / সমিতি', labelEn: 'All Centers', route: 'centers' },
      { id: 'centers_create', labelBn: 'নতুন কেন্দ্র তৈরি', labelEn: 'Create Center', route: 'centers/create' },
    ],
  },
  {
    id: 'members',
    labelBn: 'সদস্য ব্যবস্থাপনা',
    labelEn: 'Member Management',
    icon: 'Users',
    submenus: [
      { id: 'mem_create', labelBn: 'সদস্য তৈরি (২-ধাপ)', labelEn: 'Add Member', route: 'members/create' },
      { id: 'mem_blank', labelBn: 'সদস্য ফর্ম প্রিন্ট', labelEn: 'Blank Form Print', route: 'members/blank_form' },
      { id: 'mem_import', labelBn: 'সদস্য ইমপোর্ট (এক্সেল/CSV)', labelEn: 'Import Members', route: 'members/import' },
      { id: 'mem_list', labelBn: 'সদস্যের তালিকা ও প্রোফাইল', labelEn: 'Member List', route: 'members' },
      { id: 'mem_fees', labelBn: 'সমিতি ফি কালেকশন', labelEn: 'Society Fee Collection', route: 'members/fee_collection' },
      { id: 'mem_late', labelBn: 'বিলম্ব চার্জ কালেকশন', labelEn: 'Late Fee Collection', route: 'members/late_fee_collection' },
      { id: 'mem_svc', labelBn: 'সার্ভিস চার্জ আদায়', labelEn: 'Service Charges', route: 'members/service_charges' },
    ],
  },
  {
    id: 'savings',
    labelBn: 'সঞ্চয় ব্যবস্থাপনা',
    labelEn: 'Savings Management',
    icon: 'PiggyBank',
    submenus: [
      { id: 'sav_col', labelBn: 'সঞ্চয়ের কিস্তি কালেকশন', labelEn: 'Savings Collection', route: 'savings/collection' },
      { id: 'sav_wd', labelBn: 'সঞ্চয় উত্তোলন', labelEn: 'Savings Withdraw', route: 'savings/withdraw' },
      { id: 'sav_list', labelBn: 'সঞ্চয় সকল কিস্তি তালিকা', labelEn: 'All Collections', route: 'savings/collections_list' },
      { id: 'sav_mgmt', labelBn: 'সঞ্চয় ব্যবস্থাপনা ও ব্যালেন্স', labelEn: 'Savings Management', route: 'savings/management' },
      { id: 'sav_calc', labelBn: 'লাভ ক্যালকুলেটর', labelEn: 'Profit Calculator', route: 'savings/calculator' },
      { id: 'sav_profit', labelBn: 'লভ্যাংশ সেট ও বণ্টন', labelEn: 'Distribute Profit', route: 'savings/set_profit' },
    ],
  },
  {
    id: 'loans',
    labelBn: 'লোন ব্যবস্থাপনা',
    labelEn: 'Loan Management',
    icon: 'HandCoins',
    submenus: [
      { id: 'ln_disb', labelBn: 'নতুন লোন আবেদন / বিতরণ', labelEn: 'Apply / Disburse Loan', route: 'loans/disburse' },
      { id: 'ln_apps', labelBn: 'সকল লোন আবেদন (অনুমোদন)', labelEn: 'Loan Applications', route: 'loans/applications' },
      { id: 'ln_mgmt', labelBn: 'লোন ব্যবস্থাপনা ও স্ট্যাটাস', labelEn: 'Loan Management', route: 'loans/management' },
      { id: 'ln_smart', labelBn: 'লোন কালেকশন (Smart)', labelEn: 'Smart Loan Collection', route: 'loans/collection_entry' },
      { id: 'ln_replist', labelBn: 'লোন সকল কিস্তি কালেকশন', labelEn: 'All Loan Repayments', route: 'loans/repayments_list' },
      { id: 'ln_due', labelBn: 'আজকের ও বকেয়া কিস্তি (PAR)', labelEn: 'Overdue & PAR', route: 'loans/overdue' },
      { id: 'ln_close', labelBn: 'লোন ক্লোজ ও রিশিডিউল', labelEn: 'Close / Reschedule', route: 'loans/close' },
      { id: 'ln_types', labelBn: 'লোনের ধরন ও স্কিম', labelEn: 'Loan Types', route: 'loans/types' },
      { id: 'col_sheet', labelBn: 'দৈনিক কালেকশন শীট (প্রিন্ট)', labelEn: 'Daily Collection Sheet', route: 'collections/sheet' },
      { id: 'col_bulk', labelBn: 'বাল্ক কালেকশন এন্ট্রি', labelEn: 'Bulk Collection Entry', route: 'collections/bulk' },
    ],
  },
  {
    id: 'dps',
    labelBn: 'DPS ব্যবস্থাপনা',
    labelEn: 'DPS Management',
    icon: 'Layers',
    submenus: [
      { id: 'dps_calc', labelBn: 'DPS ক্যালকুলেটর', labelEn: 'DPS Calculator', route: 'dps/calculator' },
      { id: 'dps_scheme', labelBn: 'DPS স্কিম তৈরি ও তালিকা', labelEn: 'DPS Schemes', route: 'dps/schemes' },
      { id: 'dps_col', labelBn: 'নতুন DPS ও কিস্তি কালেকশন', labelEn: 'DPS Collection', route: 'dps/collection' },
      { id: 'dps_mgmt', labelBn: 'DPS ব্যবস্থাপনা ও ম্যাচিউরিটি', labelEn: 'DPS Management', route: 'dps/management' },
      { id: 'dps_list', labelBn: 'সকল DPS লেনদেন রিপোর্ট', labelEn: 'DPS Transactions', route: 'dps/collections_list' },
    ],
  },
  {
    id: 'fdr',
    labelBn: 'FDR ব্যবস্থাপনা',
    labelEn: 'FDR Management',
    icon: 'Landmark',
    submenus: [
      { id: 'fdr_calc', labelBn: 'FDR ক্যালকুলেটর', labelEn: 'FDR Calculator', route: 'fdr/calculator' },
      { id: 'fdr_scheme', labelBn: 'FDR স্কিম তৈরি', labelEn: 'FDR Schemes', route: 'fdr/schemes' },
      { id: 'fdr_col', labelBn: 'FDR খোলা ও জমা', labelEn: 'Open FDR', route: 'fdr/collection' },
      { id: 'fdr_profit', labelBn: 'FDR মুনাফা প্রদান', labelEn: 'FDR Profit Payout', route: 'fdr/profit_payout' },
      { id: 'fdr_mgmt', labelBn: 'FDR ব্যবস্থাপনা ও রিপোর্ট', labelEn: 'FDR Management', route: 'fdr/management' },
    ],
  },
  {
    id: 'shares',
    labelBn: 'শেয়ার ব্যবস্থাপনা',
    labelEn: 'Share Management',
    icon: 'PieChart',
    submenus: [
      { id: 'sh_mgmt', labelBn: 'শেয়ার ব্যবস্থাপনা ড্যাশবোর্ড', labelEn: 'Share Dashboard', route: 'shares/management' },
      { id: 'sh_buy', labelBn: 'শেয়ার ক্রয় / ইস্যু', labelEn: 'Buy / Issue Share', route: 'shares/buy' },
      { id: 'sh_wd', labelBn: 'শেয়ার সমর্পণ / উত্তোলন', labelEn: 'Surrender Share', route: 'shares/withdraw' },
      { id: 'sh_div', labelBn: 'শেয়ার লভ্যাংশ বণ্টন', labelEn: 'Share Dividend', route: 'shares/dividend' },
      { id: 'sh_rep', labelBn: 'শেয়ার সার্টিফিকেট ও বিবরণী', labelEn: 'Share Report', route: 'shares/report' },
    ],
  },
  {
    id: 'investments',
    labelBn: 'বিনিয়োগ ব্যবস্থাপনা',
    labelEn: 'Investment Management',
    icon: 'TrendingUp',
    submenus: [
      { id: 'inv_mgmt', labelBn: 'বিনিয়োগ ড্যাশবোর্ড', labelEn: 'Investment Dashboard', route: 'investments/management' },
      { id: 'inv_create', labelBn: 'নতুন প্রকল্প এন্ট্রি', labelEn: 'New Project', route: 'investments/create' },
      { id: 'inv_col', labelBn: 'প্রকল্প কিস্তি / লাভ আদায়', labelEn: 'Profit Collection', route: 'investments/collection' },
    ],
  },
  {
    id: 'insurance',
    labelBn: 'বীমা বা নিরাপত্তা তহবিল',
    labelEn: 'Insurance & Welfare',
    icon: 'ShieldCheck',
    submenus: [
      { id: 'ins_dash', labelBn: 'তহবিল ড্যাশবোর্ড ও জমা', labelEn: 'Fund Dashboard', route: 'insurance' },
      { id: 'ins_waiver', labelBn: 'ঋণ মওকুফ (তহবিল)', labelEn: 'Loan Waiver', route: 'insurance/loan_waiver' },
    ],
  },
  {
    id: 'expenses',
    labelBn: 'জমা খরচ ব্যবস্থাপনা',
    labelEn: 'Income & Expenses',
    icon: 'Receipt',
    submenus: [
      { id: 'exp_cat', labelBn: 'খরচ ও আয়ের খাত', labelEn: 'Heads & Vouchers', route: 'expenses/categories' },
      { id: 'exp_open', labelBn: 'প্রারম্ভিক ক্যাশ ও ভাউচার', labelEn: 'Opening Cash & Entry', route: 'expenses/opening_cash' },
      { id: 'exp_rep', labelBn: 'খরচ ও বেতনের রিপোর্ট', labelEn: 'Expense & Salary Report', route: 'expenses/report' },
    ],
  },
  {
    id: 'bank',
    labelBn: 'ব্যাংক একাউন্ট',
    labelEn: 'Bank Accounts',
    icon: 'Building2',
    submenus: [
      { id: 'bnk_mgmt', labelBn: 'ব্যাংক ব্যবস্থাপনা ও ব্যালেন্স', labelEn: 'Bank Management', route: 'bank/management' },
      { id: 'bnk_tx', labelBn: 'ব্যাংক জমা / উত্তোলন', labelEn: 'Bank Transaction', route: 'bank/transaction' },
    ],
  },
  {
    id: 'external_loans',
    labelBn: 'বহিরাগত ঋণ ও কর্জ',
    labelEn: 'External Loans & Karj',
    icon: 'Repeat',
    submenus: [
      { id: 'ext_borrow', labelBn: 'ঋণ গ্রহণ ব্যবস্থাপনা', labelEn: 'External Borrowings', route: 'external_loans/borrow_manage' },
      { id: 'ext_karj', labelBn: 'কর্জ-ই-হাসানা ব্যবস্থাপনা', labelEn: 'Karj Management', route: 'external_loans/karj_manage' },
    ],
  },
  {
    id: 'reports',
    labelBn: 'সমিতির রিপোর্ট ও একাউন্টস',
    labelEn: 'Reports & Accounting',
    icon: 'BarChart3',
    submenus: [
      { id: 'rep_daily', labelBn: 'দৈনিক কালেকশন রিপোর্ট', labelEn: 'Daily Collection', route: 'reports/daily_collection' },
      { id: 'rep_sum', labelBn: 'সমিতি সারসংক্ষেপ রিপোর্ট', labelEn: 'Executive Summary', route: 'reports/somiti_summary' },
      { id: 'rep_due', labelBn: 'কালেকশন বাকি ও PAR রিপোর্ট', labelEn: 'Due & PAR Report', route: 'reports/collection_due' },
      { id: 'rep_mem', labelBn: 'সদস্য ব্যালেন্স শিট ও লেজার', labelEn: 'Member Balance Sheet', route: 'reports/members_balance_sheet' },
      { id: 'rep_acc', labelBn: 'ট্রায়াল ব্যালেন্স, লাভ-ক্ষতি ও ব্যালেন্স শিট', labelEn: 'Financial Statements', route: 'reports/financial_statements' },
      { id: 'rep_staff', labelBn: 'স্টাফ পারফরম্যান্স ও KPI', labelEn: 'Staff KPI Report', route: 'reports/staff_performance' },
    ],
  },
  {
    id: 'staff',
    labelBn: 'স্টাফ ব্যবস্থাপনা',
    labelEn: 'Staff Management',
    icon: 'UserCheck',
    submenus: [
      { id: 'st_list', labelBn: 'স্টাফ তালিকা ও এন্ট্রি', labelEn: 'Staff List', route: 'staff/staff_list' },
      { id: 'st_des', labelBn: 'স্টাফ পদবি তৈরি', labelEn: 'Designations', route: 'staff/designations' },
      { id: 'st_perm', labelBn: 'রোল ও পারমিশন ম্যাট্রিক্স', labelEn: 'Permissions Matrix', route: 'staff/permissions' },
      { id: 'st_att', labelBn: 'স্টাফ উপস্থিতি ও আইডি কার্ড', labelEn: 'Attendance & ID Card', route: 'staff/attendance' },
    ],
  },
  {
    id: 'sms',
    labelBn: 'নোটিফিকেশন গেটওয়ে',
    labelEn: 'SMS & Email Gateway',
    icon: 'Bell',
    submenus: [
      { id: 'sms_send', labelBn: 'SMS ও ইমেইল প্রেরণ / লগ', labelEn: 'SMS & Email Logs', route: 'sms' },
    ],
  },
  {
    id: 'store',
    labelBn: 'স্টোর ব্যবস্থাপনা',
    labelEn: 'Store Inventory',
    icon: 'Package',
    submenus: [
      { id: 'st_inv', labelBn: 'পাসবই ও স্ট্যাম্প স্টক', labelEn: 'Passbook & Stamp Stock', route: 'store' },
    ],
  },
  {
    id: 'office',
    labelBn: 'নোটিশ ও রেজুলেশন',
    labelEn: 'Notices & Meetings',
    icon: 'Megaphone',
    submenus: [
      { id: 'off_not', labelBn: 'নোটিশ বোর্ড ও মিটিং সিদ্ধান্ত', labelEn: 'Notice & Resolution', route: 'office/notices' },
    ],
  },
  {
    id: 'settings',
    labelBn: 'সেটিংস ও নীতিমালা',
    labelEn: 'Settings & Rules',
    icon: 'Settings',
    submenus: [
      { id: 'set_main', labelBn: 'সমিতি সেটিংস ও থিম', labelEn: 'Society Settings', route: 'settings' },
      { id: 'set_rules', labelBn: 'সমিতির নীতিমালা ও লেট ফি', labelEn: 'Rules & Late Fee', route: 'settings/rules' },
    ],
  },
  {
    id: 'billing',
    labelBn: 'সাবস্ক্রিপশন ও বিলিং',
    labelEn: 'Billing & Plan',
    icon: 'CreditCard',
    route: 'billing',
  },
  {
    id: 'support',
    labelBn: 'সাপোর্ট সেন্টার ও অডিট লগ',
    labelEn: 'Support & Audit Log',
    icon: 'LifeBuoy',
    route: 'support',
  },
];
