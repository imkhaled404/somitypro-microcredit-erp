import bcrypt from 'bcryptjs';
import { query } from './db';
import { DEFAULT_CMS, DEFAULT_SOCIETY_SETTINGS } from './cmsDefaults';

let initPromise: Promise<void> | null = null;

export async function ensureDbInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = runInit().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function runInit(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS branches (
      id SERIAL PRIMARY KEY,
      code VARCHAR(32) UNIQUE NOT NULL,
      name_bn VARCHAR(160) NOT NULL,
      name_en VARCHAR(160) DEFAULT '',
      address TEXT DEFAULT '',
      phone VARCHAR(40) DEFAULT '',
      manager_name VARCHAR(120) DEFAULT '',
      status VARCHAR(24) DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(64) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name VARCHAR(160) NOT NULL,
      role VARCHAR(40) NOT NULL DEFAULT 'field_officer',
      designation VARCHAR(120) DEFAULT 'ফিল্ড অফিসার',
      phone VARCHAR(40) DEFAULT '',
      email VARCHAR(120) DEFAULT '',
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      nid VARCHAR(60) DEFAULT '',
      salary NUMERIC(14,2) DEFAULT 0,
      photo_url TEXT DEFAULT '',
      signature_url TEXT DEFAULT '',
      permissions JSONB DEFAULT '{}'::jsonb,
      edit_window_minutes INTEGER DEFAULT 60,
      status VARCHAR(24) DEFAULT 'active',
      join_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS designations (
      id SERIAL PRIMARY KEY,
      cid VARCHAR(32) DEFAULT '',
      name_bn VARCHAR(120) NOT NULL,
      description TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS centers (
      id SERIAL PRIMARY KEY,
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      code VARCHAR(32) UNIQUE NOT NULL,
      name_bn VARCHAR(160) NOT NULL,
      area VARCHAR(160) DEFAULT '',
      collection_day VARCHAR(40) DEFAULT 'রবিবার',
      officer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      status VARCHAR(24) DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS members (
      id SERIAL PRIMARY KEY,
      member_code VARCHAR(40) UNIQUE NOT NULL,
      passbook_no VARCHAR(40) DEFAULT '',
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      center_id INTEGER REFERENCES centers(id) ON DELETE SET NULL,
      officer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      name_bn VARCHAR(160) NOT NULL,
      name_en VARCHAR(160) DEFAULT '',
      category VARCHAR(80) DEFAULT 'সাধারণ সদস্য',
      mobile VARCHAR(40) DEFAULT '',
      father_or_husband VARCHAR(160) DEFAULT '',
      mother_name VARCHAR(160) DEFAULT '',
      nid VARCHAR(60) DEFAULT '',
      dob VARCHAR(32) DEFAULT '',
      occupation VARCHAR(100) DEFAULT '',
      present_address TEXT DEFAULT '',
      permanent_address TEXT DEFAULT '',
      photo_url TEXT DEFAULT '',
      signature_url TEXT DEFAULT '',
      nominee_name VARCHAR(160) DEFAULT '',
      nominee_relation VARCHAR(80) DEFAULT '',
      nominee_mobile VARCHAR(40) DEFAULT '',
      nominee_nid VARCHAR(60) DEFAULT '',
      admission_fee NUMERIC(14,2) DEFAULT 200,
      savings_balance NUMERIC(14,2) DEFAULT 0,
      share_balance NUMERIC(14,2) DEFAULT 0,
      status VARCHAR(24) DEFAULT 'active',
      admission_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS savings_transactions (
      id SERIAL PRIMARY KEY,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      branch_id INTEGER DEFAULT 1,
      center_id INTEGER,
      tx_type VARCHAR(40) NOT NULL DEFAULT 'deposit',
      amount NUMERIC(14,2) NOT NULL DEFAULT 0,
      balance_after NUMERIC(14,2) DEFAULT 0,
      payment_method VARCHAR(40) DEFAULT 'Cash',
      receipt_no VARCHAR(60) DEFAULT '',
      note TEXT DEFAULT '',
      collected_by VARCHAR(120) DEFAULT '',
      tx_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS loan_types (
      id SERIAL PRIMARY KEY,
      name_bn VARCHAR(120) NOT NULL,
      interest_rate NUMERIC(6,2) DEFAULT 12,
      interest_type VARCHAR(24) DEFAULT 'flat',
      default_installments INTEGER DEFAULT 12,
      frequency VARCHAR(24) DEFAULT 'monthly',
      late_fee_rate NUMERIC(6,2) DEFAULT 2,
      max_amount NUMERIC(14,2) DEFAULT 500000,
      status VARCHAR(24) DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS loans (
      id SERIAL PRIMARY KEY,
      loan_no VARCHAR(40) UNIQUE NOT NULL,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      branch_id INTEGER DEFAULT 1,
      center_id INTEGER,
      loan_type_id INTEGER REFERENCES loan_types(id) ON DELETE SET NULL,
      loan_type_name VARCHAR(120) DEFAULT 'ক্ষুদ্র ব্যবসা লোন',
      principal_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
      profit_rate NUMERIC(8,2) DEFAULT 12,
      profit_type VARCHAR(24) DEFAULT 'percent',
      profit_amount NUMERIC(14,2) DEFAULT 0,
      total_payable NUMERIC(14,2) DEFAULT 0,
      paid_amount NUMERIC(14,2) DEFAULT 0,
      due_amount NUMERIC(14,2) DEFAULT 0,
      late_fee_due NUMERIC(14,2) DEFAULT 0,
      frequency VARCHAR(24) DEFAULT 'monthly',
      total_installments INTEGER DEFAULT 12,
      paid_installments INTEGER DEFAULT 0,
      installment_amount NUMERIC(14,2) DEFAULT 0,
      overdue_days INTEGER DEFAULT 0,
      status VARCHAR(24) DEFAULT 'active',
      guarantor_name VARCHAR(160) DEFAULT '',
      guarantor_mobile VARCHAR(40) DEFAULT '',
      guarantor_father VARCHAR(160) DEFAULT '',
      guarantor_nid VARCHAR(60) DEFAULT '',
      stamp_100 INTEGER DEFAULT 0,
      stamp_50 INTEGER DEFAULT 0,
      stamp_20 INTEGER DEFAULT 0,
      note TEXT DEFAULT '',
      disburse_date DATE DEFAULT CURRENT_DATE,
      next_due_date DATE DEFAULT CURRENT_DATE,
      officer_name VARCHAR(120) DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS loan_repayments (
      id SERIAL PRIMARY KEY,
      loan_id INTEGER REFERENCES loans(id) ON DELETE CASCADE,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      installment_no INTEGER DEFAULT 1,
      amount NUMERIC(14,2) NOT NULL DEFAULT 0,
      late_fee NUMERIC(14,2) DEFAULT 0,
      payment_method VARCHAR(40) DEFAULT 'Cash',
      receipt_no VARCHAR(60) DEFAULT '',
      collector_name VARCHAR(120) DEFAULT '',
      note TEXT DEFAULT '',
      paid_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS dps_schemes (
      id SERIAL PRIMARY KEY,
      name_bn VARCHAR(160) NOT NULL,
      duration_years INTEGER DEFAULT 5,
      monthly_installment NUMERIC(14,2) DEFAULT 500,
      dps_type VARCHAR(40) DEFAULT 'ফিক্সড লাভ',
      profit_rate NUMERIC(6,2) DEFAULT 10,
      total_deposit NUMERIC(14,2) DEFAULT 30000,
      profit_amount NUMERIC(14,2) DEFAULT 3000,
      maturity_amount NUMERIC(14,2) DEFAULT 33000,
      status VARCHAR(24) DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS dps_accounts (
      id SERIAL PRIMARY KEY,
      account_no VARCHAR(40) UNIQUE NOT NULL,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      scheme_id INTEGER REFERENCES dps_schemes(id) ON DELETE SET NULL,
      scheme_name VARCHAR(160) DEFAULT '',
      monthly_amount NUMERIC(14,2) DEFAULT 500,
      duration_years INTEGER DEFAULT 5,
      profit_rate NUMERIC(6,2) DEFAULT 10,
      total_deposited NUMERIC(14,2) DEFAULT 0,
      profit_earned NUMERIC(14,2) DEFAULT 0,
      withdrawn_amount NUMERIC(14,2) DEFAULT 0,
      status VARCHAR(24) DEFAULT 'active',
      start_date DATE DEFAULT CURRENT_DATE,
      next_due_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS dps_transactions (
      id SERIAL PRIMARY KEY,
      dps_account_id INTEGER REFERENCES dps_accounts(id) ON DELETE CASCADE,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      tx_type VARCHAR(40) DEFAULT 'installment',
      amount NUMERIC(14,2) DEFAULT 0,
      payment_method VARCHAR(40) DEFAULT 'Cash',
      receipt_no VARCHAR(60) DEFAULT '',
      note TEXT DEFAULT '',
      tx_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS fdr_schemes (
      id SERIAL PRIMARY KEY,
      name_bn VARCHAR(160) NOT NULL,
      duration_months INTEGER DEFAULT 12,
      profit_rate NUMERIC(6,2) DEFAULT 10,
      payout_frequency VARCHAR(32) DEFAULT 'monthly',
      min_amount NUMERIC(14,2) DEFAULT 10000,
      status VARCHAR(24) DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS fdr_accounts (
      id SERIAL PRIMARY KEY,
      account_no VARCHAR(40) UNIQUE NOT NULL,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      scheme_id INTEGER REFERENCES fdr_schemes(id) ON DELETE SET NULL,
      scheme_name VARCHAR(160) DEFAULT '',
      principal_amount NUMERIC(14,2) DEFAULT 0,
      duration_months INTEGER DEFAULT 12,
      profit_rate NUMERIC(6,2) DEFAULT 10,
      total_profit_paid NUMERIC(14,2) DEFAULT 0,
      status VARCHAR(24) DEFAULT 'active',
      start_date DATE DEFAULT CURRENT_DATE,
      maturity_date DATE DEFAULT CURRENT_DATE,
      officer_name VARCHAR(120) DEFAULT '',
      note TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS fdr_transactions (
      id SERIAL PRIMARY KEY,
      fdr_account_id INTEGER REFERENCES fdr_accounts(id) ON DELETE CASCADE,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      tx_type VARCHAR(40) DEFAULT 'deposit',
      amount NUMERIC(14,2) DEFAULT 0,
      payment_method VARCHAR(40) DEFAULT 'Cash',
      receipt_no VARCHAR(60) DEFAULT '',
      note TEXT DEFAULT '',
      tx_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS share_accounts (
      id SERIAL PRIMARY KEY,
      account_no VARCHAR(40) UNIQUE NOT NULL,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      share_count INTEGER DEFAULT 0,
      unit_price NUMERIC(14,2) DEFAULT 500,
      total_capital NUMERIC(14,2) DEFAULT 0,
      dividend_balance NUMERIC(14,2) DEFAULT 0,
      status VARCHAR(24) DEFAULT 'active',
      issue_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS share_transactions (
      id SERIAL PRIMARY KEY,
      share_account_id INTEGER REFERENCES share_accounts(id) ON DELETE CASCADE,
      member_id INTEGER REFERENCES members(id) ON DELETE CASCADE,
      tx_type VARCHAR(40) DEFAULT 'buy',
      share_count INTEGER DEFAULT 0,
      amount NUMERIC(14,2) DEFAULT 0,
      payment_method VARCHAR(40) DEFAULT 'Cash',
      receipt_no VARCHAR(60) DEFAULT '',
      note TEXT DEFAULT '',
      tx_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS investments (
      id SERIAL PRIMARY KEY,
      inv_no VARCHAR(40) UNIQUE NOT NULL,
      project_name VARCHAR(200) NOT NULL,
      inv_type VARCHAR(80) DEFAULT 'ব্যবসায়িক প্রকল্প',
      partner_name VARCHAR(160) DEFAULT '',
      capital_amount NUMERIC(14,2) DEFAULT 0,
      duration_months INTEGER DEFAULT 12,
      expected_profit_rate NUMERIC(6,2) DEFAULT 15,
      expected_profit NUMERIC(14,2) DEFAULT 0,
      total_receivable NUMERIC(14,2) DEFAULT 0,
      total_collected NUMERIC(14,2) DEFAULT 0,
      status VARCHAR(24) DEFAULT 'active',
      start_date DATE DEFAULT CURRENT_DATE,
      note TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS investment_transactions (
      id SERIAL PRIMARY KEY,
      investment_id INTEGER REFERENCES investments(id) ON DELETE CASCADE,
      tx_type VARCHAR(40) DEFAULT 'collection',
      amount NUMERIC(14,2) DEFAULT 0,
      receipt_no VARCHAR(60) DEFAULT '',
      note TEXT DEFAULT '',
      tx_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS insurance_transactions (
      id SERIAL PRIMARY KEY,
      member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
      loan_id INTEGER REFERENCES loans(id) ON DELETE SET NULL,
      tx_type VARCHAR(40) DEFAULT 'deposit',
      amount NUMERIC(14,2) DEFAULT 0,
      receipt_no VARCHAR(60) DEFAULT '',
      note TEXT DEFAULT '',
      tx_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS expense_heads (
      id SERIAL PRIMARY KEY,
      name_bn VARCHAR(160) NOT NULL,
      head_type VARCHAR(40) DEFAULT 'expense',
      status VARCHAR(24) DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS vouchers (
      id SERIAL PRIMARY KEY,
      voucher_no VARCHAR(60) UNIQUE NOT NULL,
      head_id INTEGER REFERENCES expense_heads(id) ON DELETE SET NULL,
      head_name VARCHAR(160) DEFAULT '',
      voucher_type VARCHAR(40) DEFAULT 'expense',
      amount NUMERIC(14,2) DEFAULT 0,
      recipient_name VARCHAR(160) DEFAULT '',
      designation VARCHAR(120) DEFAULT '',
      payment_method VARCHAR(40) DEFAULT 'Cash',
      note TEXT DEFAULT '',
      tx_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS bank_accounts (
      id SERIAL PRIMARY KEY,
      bank_name VARCHAR(160) NOT NULL,
      branch_name VARCHAR(160) DEFAULT '',
      account_name VARCHAR(160) NOT NULL,
      account_type VARCHAR(60) DEFAULT 'চলতি হিসাব',
      account_no VARCHAR(80) NOT NULL,
      opening_balance NUMERIC(14,2) DEFAULT 0,
      current_balance NUMERIC(14,2) DEFAULT 0,
      status VARCHAR(24) DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS bank_transactions (
      id SERIAL PRIMARY KEY,
      bank_account_id INTEGER REFERENCES bank_accounts(id) ON DELETE CASCADE,
      tx_type VARCHAR(40) DEFAULT 'deposit',
      amount NUMERIC(14,2) DEFAULT 0,
      reference_no VARCHAR(80) DEFAULT '',
      note TEXT DEFAULT '',
      tx_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS external_loans (
      id SERIAL PRIMARY KEY,
      party_name VARCHAR(160) NOT NULL,
      party_phone VARCHAR(40) DEFAULT '',
      category VARCHAR(24) DEFAULT 'borrow',
      principal_amount NUMERIC(14,2) DEFAULT 0,
      profit_amount NUMERIC(14,2) DEFAULT 0,
      paid_amount NUMERIC(14,2) DEFAULT 0,
      status VARCHAR(24) DEFAULT 'active',
      tx_date DATE DEFAULT CURRENT_DATE,
      note TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS staff_attendance (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      attendance_date DATE DEFAULT CURRENT_DATE,
      status VARCHAR(24) DEFAULT 'present',
      check_in VARCHAR(24) DEFAULT '09:00 AM',
      note TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, attendance_date)
    );

    CREATE TABLE IF NOT EXISTS store_items (
      id SERIAL PRIMARY KEY,
      item_type VARCHAR(40) NOT NULL,
      name_bn VARCHAR(160) NOT NULL,
      unit_price NUMERIC(14,2) DEFAULT 0,
      stock_qty INTEGER DEFAULT 0,
      sold_qty INTEGER DEFAULT 0,
      due_amount NUMERIC(14,2) DEFAULT 0,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS notices_meetings (
      id SERIAL PRIMARY KEY,
      record_type VARCHAR(24) DEFAULT 'notice',
      title VARCHAR(240) NOT NULL,
      body TEXT DEFAULT '',
      published_public BOOLEAN DEFAULT true,
      meeting_date DATE DEFAULT CURRENT_DATE,
      attendees TEXT DEFAULT '',
      decisions TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS sms_email_logs (
      id SERIAL PRIMARY KEY,
      channel VARCHAR(16) DEFAULT 'sms',
      recipient VARCHAR(160) NOT NULL,
      message TEXT NOT NULL,
      status VARCHAR(24) DEFAULT 'sent',
      cost NUMERIC(8,2) DEFAULT 0.35,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id SERIAL PRIMARY KEY,
      ticket_no VARCHAR(40) UNIQUE NOT NULL,
      subject VARCHAR(200) NOT NULL,
      message TEXT DEFAULT '',
      priority VARCHAR(24) DEFAULT 'medium',
      status VARCHAR(24) DEFAULT 'open',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      username VARCHAR(80) DEFAULT 'demo',
      action VARCHAR(120) NOT NULL,
      module VARCHAR(80) NOT NULL,
      detail TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS society_settings (
      key VARCHAR(80) PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS cms_sections (
      section_key VARCHAR(80) PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS cms_media (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) NOT NULL,
      mime_type VARCHAR(100) NOT NULL,
      size_bytes INTEGER DEFAULT 0,
      data_base64 TEXT NOT NULL,
      category VARCHAR(60) DEFAULT 'cms',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // Check if already seeded
  const existingUsers = await query('SELECT COUNT(*)::int AS cnt FROM users');
  if ((existingUsers.rows[0]?.cnt ?? 0) > 0) {
    // Make sure CMS defaults exist even if partially initialized
    await ensureCmsAndSettingsSeeded();
    return;
  }

  await seedInitialData();
}

async function ensureCmsAndSettingsSeeded(): Promise<void> {
  const cmsRes = await query('SELECT COUNT(*)::int AS cnt FROM cms_sections');
  if ((cmsRes.rows[0]?.cnt ?? 0) === 0) {
    for (const [key, data] of Object.entries(DEFAULT_CMS)) {
      await query(
        'INSERT INTO cms_sections (section_key, data) VALUES ($1, $2::jsonb) ON CONFLICT (section_key) DO NOTHING',
        [key, JSON.stringify(data)]
      );
    }
  }
  await query(
    'INSERT INTO society_settings (key, value) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING',
    ['main', JSON.stringify(DEFAULT_SOCIETY_SETTINGS)]
  );
}

async function seedInitialData(): Promise<void> {
  await ensureCmsAndSettingsSeeded();

  // 1. Branches
  const b1 = await query(
    `INSERT INTO branches (code, name_bn, name_en, address, phone, manager_name)
     VALUES ('BR-01', 'প্রধান শাখা (রূপসী)', 'Head Office (Rupshi)', 'রূপসী কমপ্লেক্স, টাঙ্গাইল সদর', '01963841630', 'মোঃ আবুল কালাম')
     RETURNING id`
  );
  const b2 = await query(
    `INSERT INTO branches (code, name_bn, name_en, address, phone, manager_name)
     VALUES ('BR-02', 'কালিহাতী শাখা', 'Kalihati Branch', 'কালিহাতী বাজার, টাঙ্গাইল', '01711223344', 'সালমা আক্তার')
     RETURNING id`
  );
  const b3 = await query(
    `INSERT INTO branches (code, name_bn, name_en, address, phone, manager_name)
     VALUES ('BR-03', 'মির্জাপুর শাখা', 'Mirzapur Branch', 'মির্জাপুর বাসস্ট্যান্ড, টাঙ্গাইল', '01812334455', 'মোঃ শফিকুল ইসলাম')
     RETURNING id`
  );
  const br1 = b1.rows[0].id;
  const br2 = b2.rows[0].id;
  const br3 = b3.rows[0].id;

  // 2. Designations
  await query(`
    INSERT INTO designations (cid, name_bn, description) VALUES
    ('DES-01', 'সুপার এডমিন', 'সকল মডিউল ও ওয়েবসাইট CMS নিয়ন্ত্রণ'),
    ('DES-02', 'শাখা ব্যবস্থাপক', 'শাখার লোন অনুমোদন ও দৈনিক তদারকি'),
    ('DES-03', 'হিসাবরক্ষক (একাউন্ট্যান্ট)', 'জমা-খরচ, ভাউচার, ব্যাংক ও ব্যালেন্স শিট'),
    ('DES-04', 'সিনিয়র মাঠকর্মী', 'কেন্দ্র পরিচালনা, সঞ্চয় ও কিস্তি আদায়'),
    ('DES-05', 'অডিটর', 'সকল রিপোর্ট ও অডিট লগ পর্যালোচনা')
  `);

  // 3. Users (demo / 123456 is Super Admin!)
  const demoHash = await bcrypt.hash('123456', 10);
  const fullPerms = {
    dashboard: true, centers: true, members: true, savings: true, loans: true,
    dps: true, fdr: true, shares: true, investments: true, insurance: true,
    expenses: true, bank: true, external_loans: true, reports: true, staff: true,
    sms: true, store: true, office: true, settings: true, cms: true,
  };
  const u1 = await query(
    `INSERT INTO users (username, password_hash, full_name, role, designation, phone, email, branch_id, nid, salary, permissions)
     VALUES ('demo', $1, 'ডেমো এডমিন', 'super_admin', 'সুপার এডমিন', '01963841630', 'admin@shaplasomity.com', $2, '1988261045123', 45000, $3::jsonb)
     RETURNING id`,
    [demoHash, br1, JSON.stringify(fullPerms)]
  );
  const u2 = await query(
    `INSERT INTO users (username, password_hash, full_name, role, designation, phone, email, branch_id, nid, salary, permissions)
     VALUES ('manager', $1, 'মোঃ আবুল কালাম', 'branch_manager', 'শাখা ব্যবস্থাপক', '01715889900', 'manager@shaplasomity.com', $2, '1985261088412', 32000, $3::jsonb)
     RETURNING id`,
    [demoHash, br1, JSON.stringify({ ...fullPerms, cms: false, settings: false })]
  );
  const u3 = await query(
    `INSERT INTO users (username, password_hash, full_name, role, designation, phone, email, branch_id, nid, salary, permissions)
     VALUES ('officer1', $1, 'মোঃ রফিকুল ইসলাম', 'field_officer', 'সিনিয়র মাঠকর্মী', '01819445566', 'rafiq@shaplasomity.com', $2, '1992261099121', 22000, $3::jsonb)
     RETURNING id`,
    [demoHash, br1, JSON.stringify({ dashboard: true, members: true, savings: true, loans: true, dps: true, reports: true })]
  );
  const u4 = await query(
    `INSERT INTO users (username, password_hash, full_name, role, designation, phone, email, branch_id, nid, salary, permissions)
     VALUES ('officer2', $1, 'সালমা আক্তার', 'field_officer', 'মাঠকর্মী', '01712667788', 'salma@shaplasomity.com', $2, '1994261055109', 20000, $3::jsonb)
     RETURNING id`,
    [demoHash, br2, JSON.stringify({ dashboard: true, members: true, savings: true, loans: true, dps: true, reports: true })]
  );
  const u5 = await query(
    `INSERT INTO users (username, password_hash, full_name, role, designation, phone, email, branch_id, nid, salary, permissions)
     VALUES ('accountant', $1, 'মোঃ জাহিদ হোসেন', 'accountant', 'হিসাবরক্ষক (একাউন্ট্যান্ট)', '01911224466', 'accounts@shaplasomity.com', $2, '1990261044981', 28000, $3::jsonb)
     RETURNING id`,
    [demoHash, br1, JSON.stringify({ dashboard: true, expenses: true, bank: true, reports: true, external_loans: true })]
  );
  const adminId = u1.rows[0].id;
  const off1 = u3.rows[0].id;
  const off2 = u4.rows[0].id;

  // Attendance for today
  for (const uid of [adminId, u2.rows[0].id, off1, off2, u5.rows[0].id]) {
    await query(
      `INSERT INTO staff_attendance (user_id, attendance_date, status, check_in)
       VALUES ($1, CURRENT_DATE, 'present', '09:05 AM') ON CONFLICT DO NOTHING`,
      [uid]
    );
  }

  // 4. Centers (9 centers like Shapla Samity)
  const centerNames = [
    ['CEN-01', 'রূপসী বাজার কেন্দ্র-০১', 'রূপসী বাজার', 'রবিবার', br1, off1],
    ['CEN-02', 'শাপলা মহিলা সমিতি কেন্দ্র-০২', 'সন্তোষ পাড়া', 'সোমবার', br1, off1],
    ['CEN-03', 'পশ্চিম পাড়া ক্ষুদ্র ব্যবসায়ী কেন্দ্র', 'পশ্চিম পাড়া', 'মঙ্গলবার', br1, off1],
    ['CEN-04', 'নতুন বাজার সঞ্চয় কেন্দ্র', 'নতুন বাজার', 'বুধবার', br1, off2],
    ['CEN-05', 'কলেজ রোড অগ্রণী কেন্দ্র', 'কলেজ রোড', 'বৃহস্পতিবার', br1, off2],
    ['CEN-06', 'কালিহাতী সদর কেন্দ্র-০১', 'কালিহাতী সদর', 'রবিবার', br2, off2],
    ['CEN-07', 'এলেঙ্গা ব্যবসায়ী কেন্দ্র', 'এলেঙ্গা', 'সোমবার', br2, off2],
    ['CEN-08', 'মির্জাপুর বাজার কেন্দ্র', 'মির্জাপুর', 'মঙ্গলবার', br3, off1],
    ['CEN-09', 'গোড়াই শিল্প এলাকা কেন্দ্র', 'গোড়াই', 'বুধবার', br3, off1],
  ];
  const centerIds: number[] = [];
  for (const [code, name, area, day, br, off] of centerNames) {
    const r = await query(
      `INSERT INTO centers (code, name_bn, area, collection_day, branch_id, officer_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [code, name, area, day, br, off]
    );
    centerIds.push(r.rows[0].id);
  }

  // 5. Members (16 rich Bangladeshi members)
  const membersData = [
    ['M-1001', 'PB-101', 'মোঃ কামাল উদ্দিন', 'সাধারণ সদস্য', '01711345601', 'মৃত রহিম উদ্দিন', '1984261011223', 'ব্যবসা', 'রূপসী বাজার, টাঙ্গাইল', 'রহিমা বেগম', 'স্ত্রী', 145500, 25000, br1, centerIds[0], off1],
    ['M-1002', 'PB-102', 'জাহানারা বেগম', 'মাসিক সঞ্চয় সদস্য', '01812345602', 'মোঃ আব্দুল করিম', '1989261022334', 'গৃহিণী ও সেলাই', 'সন্তোষ পাড়া, টাঙ্গাইল', 'আব্দুল করিম', 'স্বামী', 112800, 15000, br1, centerIds[1], off1],
    ['M-1003', 'PB-103', 'মোঃ সাইফুল ইসলাম', 'ঋণ গ্রহীতা সদস্য', '01913345603', 'মোঃ নুরুল হক', '1987261033445', 'মুদি দোকান', 'পশ্চিম পাড়া, টাঙ্গাইল', 'নাজমা আক্তার', 'স্ত্রী', 86400, 20000, br1, centerIds[2], off1],
    ['M-1004', 'PB-104', 'ফাতেমা খাতুন', 'দৈনিক সঞ্চয় সদস্য', '01714345604', 'মোঃ হাবিবুর রহমান', '1991261044556', 'কুটির শিল্প', 'নতুন বাজার, টাঙ্গাইল', 'হাবিবুর রহমান', 'স্বামী', 94250, 10000, br1, centerIds[3], off2],
    ['M-1005', 'PB-105', 'মোঃ মিজানুর রহমান', 'বিশেষ সদস্য', '01615345605', 'মোঃ আনোয়ার হোসেন', '1982261055667', 'কৃষি ও মৎস্য খামার', 'কলেজ রোড, টাঙ্গাইল', 'সাজেদা বেগম', 'স্ত্রী', 218500, 50000, br1, centerIds[4], off2],
    ['M-1006', 'PB-106', 'রোকসানা পারভীন', 'মাসিক সঞ্চয় সদস্য', '01716345606', 'মোঃ জসিম উদ্দিন', '1993261066778', 'বুটিক ব্যবসা', 'সন্তোষ পাড়া, টাঙ্গাইল', 'জসিম উদ্দিন', 'স্বামী', 78900, 10000, br1, centerIds[1], off1],
    ['M-1007', 'PB-107', 'মোঃ দেলোয়ার হোসেন', 'ঋণ গ্রহীতা সদস্য', '01817345607', 'মোঃ মজিবর রহমান', '1986261077889', 'অটো রিকশা ব্যবসা', 'কালিহাতী সদর', 'মরিয়ম বেগম', 'স্ত্রী', 64300, 10000, br2, centerIds[5], off2],
    ['M-1008', 'PB-108', 'আয়েশা সিদ্দিকা', 'সাধারণ সদস্য', '01918345608', 'মোঃ শহীদুল ইসলাম', '1990261088990', 'পোল্ট্রি ফার্ম', 'এলেঙ্গা বাজার', 'শহীদুল ইসলাম', 'স্বামী', 105400, 20000, br2, centerIds[6], off2],
    ['M-1009', 'PB-109', 'মোঃ তৌহিদুল ইসলাম', 'ঋণ গ্রহীতা সদস্য', '01719345609', 'মোঃ সিরাজুল ইসলাম', '1988261099001', 'ফার্মেসি', 'মির্জাপুর বাজার', 'তানিয়া সুলতানা', 'স্ত্রী', 124600, 30000, br3, centerIds[7], off1],
    ['M-1010', 'PB-110', 'শিরিন আক্তার', 'দৈনিক সঞ্চয় সদস্য', '01620345610', 'মোঃ নজরুল ইসলাম', '1995261010112', 'দর্জি কাজ', 'গোড়াই, মির্জাপুর', 'নজরুল ইসলাম', 'স্বামী', 58750, 5000, br3, centerIds[8], off1],
    ['M-1011', 'PB-111', 'মোঃ আশরাফুল আলম', 'বিশেষ সদস্য', '01721345611', 'মোঃ খোরশেদ আলম', '1981261021223', 'হার্ডওয়্যার দোকান', 'রূপসী বাজার, টাঙ্গাইল', 'নাসরিন আক্তার', 'স্ত্রী', 162453.10, 40000, br1, centerIds[0], off1],
    ['M-1012', 'PB-112', 'নাজমা বেগম', 'মাসিক সঞ্চয় সদস্য', '01822345612', 'মোঃ বাবুল মিয়া', '1992261032334', 'গাভী পালন', 'পশ্চিম পাড়া, টাঙ্গাইল', 'বাবুল মিয়া', 'স্বামী', 81000, 10000, br1, centerIds[2], off1],
  ];
  const memberIds: number[] = [];
  for (const m of membersData) {
    const r = await query(
      `INSERT INTO members (
        member_code, passbook_no, name_bn, category, mobile, father_or_husband, nid,
        occupation, present_address, nominee_name, nominee_relation, savings_balance,
        share_balance, branch_id, center_id, officer_id, admission_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16, CURRENT_DATE - INTERVAL '90 days')
      RETURNING id`,
      m
    );
    memberIds.push(r.rows[0].id);
  }

  // 6. Savings Transactions (spanning last 6 months for rich dashboard charts!)
  const savingsSeeds = [
    [memberIds[0], 'deposit', 25000, 145500, 'Cash', 'SAV-2601', 'মাসিক সঞ্চয় জমা', 'মোঃ রফিকুল ইসলাম', 2],
    [memberIds[1], 'deposit', 15000, 112800, 'bKash', 'SAV-2602', 'নিয়মিত সঞ্চয়', 'মোঃ রফিকুল ইসলাম', 5],
    [memberIds[2], 'deposit', 12000, 86400, 'Cash', 'SAV-2603', 'সাপ্তাহিক সঞ্চয়', 'মোঃ রফিকুল ইসলাম', 12],
    [memberIds[3], 'withdraw', 5000, 94250, 'Cash', 'SAV-2604', 'জরুরি প্রয়োজনে উত্তোলন', 'সালমা আক্তার', 18],
    [memberIds[4], 'deposit', 45000, 218500, 'Bank Transfer', 'SAV-2605', 'বিশেষ সঞ্চয় জমা', 'সালমা আক্তার', 32],
    [memberIds[5], 'deposit', 18000, 78900, 'Nagad', 'SAV-2606', 'মাসিক সঞ্চয়', 'মোঃ রফিকুল ইসলাম', 42],
    [memberIds[6], 'deposit', 22000, 64300, 'Cash', 'SAV-2607', 'সঞ্চয় জমা', 'সালমা আক্তার', 62],
    [memberIds[7], 'deposit', 35000, 105400, 'Cash', 'SAV-2608', 'মাসিক সঞ্চয়', 'সালমা আক্তার', 95],
    [memberIds[8], 'deposit', 42000, 124600, 'Cash', 'SAV-2609', 'মাসিক সঞ্চয়', 'মোঃ রফিকুল ইসলাম', 125],
    [memberIds[10], 'deposit', 55000, 162453.10, 'Bank Transfer', 'SAV-2610', 'সঞ্চয় জমা', 'মোঃ রফিকুল ইসলাম', 155],
    [memberIds[0], 'fee', 200, 145500, 'Cash', 'FEE-101', 'বার্ষিক সমিতি ফি', 'ডেমো এডমিন', 4],
    [memberIds[1], 'service_charge', 150, 112800, 'Cash', 'SVC-101', 'পাসবই ও সার্ভিস চার্জ', 'ডেমো এডমিন', 7],
  ];
  for (const [mid, typ, amt, bal, pm, rec, note, col, daysAgo] of savingsSeeds) {
    await query(
      `INSERT INTO savings_transactions (member_id, tx_type, amount, balance_after, payment_method, receipt_no, note, collected_by, tx_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8, CURRENT_DATE - ($9 || ' days')::interval)`,
      [mid, typ, amt, bal, pm, rec, note, col, String(daysAgo)]
    );
  }

  // 7. Loan Types
  const lt1 = await query(`INSERT INTO loan_types (name_bn, interest_rate, interest_type, default_installments, frequency, late_fee_rate, max_amount) VALUES ('ক্ষুদ্র ব্যবসা লোন', 12, 'flat', 12, 'monthly', 2, 300000) RETURNING id`);
  const lt2 = await query(`INSERT INTO loan_types (name_bn, interest_rate, interest_type, default_installments, frequency, late_fee_rate, max_amount) VALUES ('কৃষি উন্নয়ন লোন', 10, 'flat', 12, 'monthly', 1.5, 200000) RETURNING id`);
  const lt3 = await query(`INSERT INTO loan_types (name_bn, interest_rate, interest_type, default_installments, frequency, late_fee_rate, max_amount) VALUES ('সাপ্তাহিক ক্ষুদ্রঋণ', 12.5, 'flat', 45, 'weekly', 2, 100000) RETURNING id`);
  const lt4 = await query(`INSERT INTO loan_types (name_bn, interest_rate, interest_type, default_installments, frequency, late_fee_rate, max_amount) VALUES ('জরুরি দৈনিক লোন', 10, 'flat', 100, 'daily', 1, 50000) RETURNING id`);

  // 8. Loans (active, overdue, pending, closed)
  const loansData = [
    ['LN-2601', memberIds[2], lt1.rows[0].id, 'ক্ষুদ্র ব্যবসা লোন', 50000, 12, 6000, 56000, 28000, 28000, 0, 'monthly', 12, 6, 4666.67, 0, 'active', 'মোঃ কামাল উদ্দিন', '01711345601', 1, 1, 0, 120],
    ['LN-2602', memberIds[6], lt3.rows[0].id, 'সাপ্তাহিক ক্ষুদ্রঋণ', 40000, 12.5, 5000, 45000, 15000, 30000, 450, 'weekly', 45, 15, 1000, 35, 'overdue', 'আয়েশা সিদ্দিকা', '01918345608', 1, 0, 1, 110],
    ['LN-2603', memberIds[8], lt1.rows[0].id, 'ক্ষুদ্র ব্যবসা লোন', 100000, 12, 12000, 112000, 44800, 67200, 0, 'monthly', 12, 5, 9333.33, 0, 'active', 'মোঃ আশরাফুল আলম', '01721345611', 2, 1, 0, 95],
    ['LN-2604', memberIds[1], lt2.rows[0].id, 'কৃষি উন্নয়ন লোন', 60000, 10, 6000, 66000, 22000, 44000, 300, 'monthly', 12, 4, 5500, 62, 'overdue', 'মোঃ মিজানুর রহমান', '01615345605', 1, 1, 0, 140],
    ['LN-2605', memberIds[9], lt4.rows[0].id, 'জরুরি দৈনিক লোন', 30000, 10, 3000, 33000, 19800, 13200, 0, 'daily', 100, 60, 330, 0, 'active', 'ফাতেমা খাতুন', '01714345604', 0, 1, 2, 65],
    ['LN-2606', memberIds[11], lt2.rows[0].id, 'কৃষি উন্নয়ন লোন', 75000, 10, 7500, 82500, 20625, 61875, 600, 'monthly', 12, 3, 6875, 95, 'overdue', 'মোঃ সাইফুল ইসলাম', '01913345603', 2, 0, 0, 130],
    ['LN-2607', memberIds[5], lt1.rows[0].id, 'ক্ষুদ্র ব্যবসা লোন', 80000, 12, 9600, 89600, 0, 89600, 0, 'monthly', 12, 0, 7466.67, 0, 'pending', 'জাহানারা বেগম', '01812345602', 1, 1, 0, 3],
    ['LN-2608', memberIds[0], lt1.rows[0].id, 'ক্ষুদ্র ব্যবসা লোন', 40000, 12, 4800, 44800, 44800, 0, 0, 'monthly', 12, 12, 3733.33, 0, 'closed', 'মোঃ আশরাফুল আলম', '01721345611', 1, 0, 0, 200],
  ];
  const loanIds: number[] = [];
  for (const l of loansData) {
    const r = await query(
      `INSERT INTO loans (
        loan_no, member_id, loan_type_id, loan_type_name, principal_amount, profit_rate,
        profit_amount, total_payable, paid_amount, due_amount, late_fee_due, frequency,
        total_installments, paid_installments, installment_amount, overdue_days, status,
        guarantor_name, guarantor_mobile, stamp_100, stamp_50, stamp_20, disburse_date, next_due_date, officer_name
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22, CURRENT_DATE - ($23 || ' days')::interval, CURRENT_DATE, 'মোঃ রফিকুল ইসলাম')
      RETURNING id`,
      [...l.slice(0, 22), String(l[22])]
    );
    loanIds.push(r.rows[0].id);
  }

  // Loan Repayments across last 6 months for chart & recent activity
  const repSeeds = [
    [loanIds[0], memberIds[2], 6, 4666.67, 0, 'Cash', 'RCP-9001', 'মোঃ রফিকুল ইসলাম', 1],
    [loanIds[2], memberIds[8], 5, 9333.33, 0, 'bKash', 'RCP-9002', 'মোঃ রফিকুল ইসলাম', 4],
    [loanIds[4], memberIds[9], 60, 3300, 0, 'Cash', 'RCP-9003', 'সালমা আক্তার', 8],
    [loanIds[1], memberIds[6], 15, 5000, 150, 'Cash', 'RCP-9004', 'সালমা আক্তার', 34],
    [loanIds[2], memberIds[8], 4, 9333.33, 0, 'Cash', 'RCP-9005', 'মোঃ রফিকুল ইসলাম', 38],
    [loanIds[0], memberIds[2], 5, 4666.67, 0, 'Nagad', 'RCP-9006', 'মোঃ রফিকুল ইসলাম', 64],
    [loanIds[3], memberIds[1], 4, 11000, 0, 'Cash', 'RCP-9007', 'মোঃ রফিকুল ইসলাম', 92],
    [loanIds[5], memberIds[11], 3, 13750, 0, 'Cash', 'RCP-9008', 'সালমা আক্তার', 124],
    [loanIds[7], memberIds[0], 12, 14933.33, 0, 'Bank Transfer', 'RCP-9009', 'ডেমো এডমিন', 152],
  ];
  for (const [lid, mid, ino, amt, lf, pm, rcp, col, daysAgo] of repSeeds) {
    await query(
      `INSERT INTO loan_repayments (loan_id, member_id, installment_no, amount, late_fee, payment_method, receipt_no, collector_name, paid_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8, CURRENT_DATE - ($9 || ' days')::interval)`,
      [lid, mid, ino, amt, lf, pm, rcp, col, String(daysAgo)]
    );
  }

  // 9. DPS Schemes & Accounts
  const ds1 = await query(`INSERT INTO dps_schemes (name_bn, duration_years, monthly_installment, dps_type, profit_rate, total_deposit, profit_amount, maturity_amount) VALUES ('৫ বছর মেয়াদী স্বপ্ন DPS (৫০০)', 5, 500, 'ফিক্সড লাভ', 12, 30000, 3600, 33600) RETURNING id`);
  const ds2 = await query(`INSERT INTO dps_schemes (name_bn, duration_years, monthly_installment, dps_type, profit_rate, total_deposit, profit_amount, maturity_amount) VALUES ('৩ বছর মেয়াদী সঞ্চয় DPS (১০০০)', 3, 1000, 'ফিক্সড লাভ', 10, 36000, 3600, 39600) RETURNING id`);
  const ds3 = await query(`INSERT INTO dps_schemes (name_bn, duration_years, monthly_installment, dps_type, profit_rate, total_deposit, profit_amount, maturity_amount) VALUES ('১০ বছর মেয়াদী লাখপতি DPS (২০০০)', 10, 2000, 'ফিক্সড লাভ', 15, 240000, 36000, 276000) RETURNING id`);

  const da1 = await query(`INSERT INTO dps_accounts (account_no, member_id, scheme_id, scheme_name, monthly_amount, duration_years, profit_rate, total_deposited, profit_earned) VALUES ('DPS-501', $1, $2, '৫ বছর মেয়াদী স্বপ্ন DPS (৫০০)', 500, 5, 12, 18500, 2220) RETURNING id`, [memberIds[0], ds1.rows[0].id]);
  const da2 = await query(`INSERT INTO dps_accounts (account_no, member_id, scheme_id, scheme_name, monthly_amount, duration_years, profit_rate, total_deposited, profit_earned) VALUES ('DPS-502', $1, $2, '৩ বছর মেয়াদী সঞ্চয় DPS (১০০০)', 1000, 3, 10, 29000, 2900) RETURNING id`, [memberIds[1], ds2.rows[0].id]);
  const da3 = await query(`INSERT INTO dps_accounts (account_no, member_id, scheme_id, scheme_name, monthly_amount, duration_years, profit_rate, total_deposited, profit_earned) VALUES ('DPS-503', $1, $2, '১০ বছর মেয়াদী লাখপতি DPS (২০০০)', 2000, 10, 15, 32000, 4800) RETURNING id`, [memberIds[4], ds3.rows[0].id]);
  await query(`INSERT INTO dps_transactions (dps_account_id, member_id, tx_type, amount, receipt_no, note) VALUES ($1,$2,'installment',500,'DPS-R1','মাসিক DPS কিস্তি'), ($3,$4,'installment',1000,'DPS-R2','মাসিক DPS কিস্তি'), ($5,$6,'installment',2000,'DPS-R3','মাসিক DPS কিস্তি')`, [da1.rows[0].id, memberIds[0], da2.rows[0].id, memberIds[1], da3.rows[0].id, memberIds[4]]);

  // 10. FDR Schemes & Accounts
  const fs1 = await query(`INSERT INTO fdr_schemes (name_bn, duration_months, profit_rate, payout_frequency, min_amount) VALUES ('১ বছর মেয়াদী মাসিক মুনাফা FDR', 12, 10, 'monthly', 50000) RETURNING id`);
  const fs2 = await query(`INSERT INTO fdr_schemes (name_bn, duration_months, profit_rate, payout_frequency, min_amount) VALUES ('৩ বছর মেয়াদী উচ্চ মুনাফা FDR', 36, 12, 'maturity', 100000) RETURNING id`);
  const fa1 = await query(`INSERT INTO fdr_accounts (account_no, member_id, scheme_id, scheme_name, principal_amount, duration_months, profit_rate, total_profit_paid, maturity_date, officer_name) VALUES ('FDR-701', $1, $2, '১ বছর মেয়াদী মাসিক মুনাফা FDR', 500000, 12, 10, 25000, CURRENT_DATE + INTERVAL '8 months', 'মোঃ আবুল কালাম') RETURNING id`, [memberIds[4], fs1.rows[0].id]);
  const fa2 = await query(`INSERT INTO fdr_accounts (account_no, member_id, scheme_id, scheme_name, principal_amount, duration_months, profit_rate, total_profit_paid, maturity_date, officer_name) VALUES ('FDR-702', $1, $2, '৩ বছর মেয়াদী উচ্চ মুনাফা FDR', 707500, 36, 12, 42450, CURRENT_DATE + INTERVAL '24 months', 'মোঃ আবুল কালাম') RETURNING id`, [memberIds[10], fs2.rows[0].id]);
  await query(`INSERT INTO fdr_transactions (fdr_account_id, member_id, tx_type, amount, receipt_no, note) VALUES ($1,$2,'profit_payout',8333.33,'FDR-P1','মাসিক FDR মুনাফা প্রদান'), ($3,$4,'deposit',707500,'FDR-D2','নতুন FDR জমা')`, [fa1.rows[0].id, memberIds[4], fa2.rows[0].id, memberIds[10]]);

  // 11. Shares
  const sh1 = await query(`INSERT INTO share_accounts (account_no, member_id, share_count, unit_price, total_capital, dividend_balance) VALUES ('SH-101', $1, 50, 500, 25000, 2500) RETURNING id`, [memberIds[0]]);
  const sh2 = await query(`INSERT INTO share_accounts (account_no, member_id, share_count, unit_price, total_capital, dividend_balance) VALUES ('SH-102', $1, 100, 500, 50000, 5000) RETURNING id`, [memberIds[4]]);
  const sh3 = await query(`INSERT INTO share_accounts (account_no, member_id, share_count, unit_price, total_capital, dividend_balance) VALUES ('SH-103', $1, 80, 500, 40000, 4000) RETURNING id`, [memberIds[10]]);
  await query(`INSERT INTO share_transactions (share_account_id, member_id, tx_type, share_count, amount, receipt_no, note) VALUES ($1,$2,'buy',50,25000,'SH-R1','শেয়ার ইস্যু'), ($3,$4,'buy',100,50000,'SH-R2','শেয়ার ইস্যু'), ($5,$6,'buy',80,40000,'SH-R3','শেয়ার ইস্যু')`, [sh1.rows[0].id, memberIds[0], sh2.rows[0].id, memberIds[4], sh3.rows[0].id, memberIds[10]]);

  // 12. Investments
  const inv1 = await query(`INSERT INTO investments (inv_no, project_name, inv_type, partner_name, capital_amount, duration_months, expected_profit_rate, expected_profit, total_receivable, total_collected, note) VALUES ('INV-301', 'রূপসী মৎস্য ও এগ্রো খামার প্রকল্প', 'কৃষি ও এগ্রো', 'মোঃ মিজানুর রহমান', 250000, 12, 18, 45000, 295000, 120000, 'ত্রৈমাসিক লাভ বণ্টন চুক্তি') RETURNING id`);
  const inv2 = await query(`INSERT INTO investments (inv_no, project_name, inv_type, partner_name, capital_amount, duration_months, expected_profit_rate, expected_profit, total_receivable, total_collected, note) VALUES ('INV-302', 'টাঙ্গাইল তাঁতবস্ত্র রপ্তানি যৌথ প্রকল্প', 'ব্যবসায়িক প্রকল্প', 'মোঃ আশরাফুল আলম', 180000, 12, 15, 27000, 207000, 65000, 'মাসিক লভ্যাংশ আদায়') RETURNING id`);
  await query(`INSERT INTO investment_transactions (investment_id, tx_type, amount, receipt_no, note) VALUES ($1,'collection',60000,'INV-C1','১ম ও ২য় কিস্তি লাভ আদায়'), ($2,'collection',35000,'INV-C2','প্রকল্প লভ্যাংশ আদায়')`, [inv1.rows[0].id, inv2.rows[0].id]);

  // 13. Insurance / Welfare Fund
  await query(`INSERT INTO insurance_transactions (member_id, tx_type, amount, receipt_no, note) VALUES ($1,'deposit',15000,'INS-01','সদস্য নিরাপত্তা তহবিল জমা'), ($2,'deposit',18500,'INS-02','ঋণ বীমা প্রিমিয়াম জমা'), ($3,'deposit',12000,'INS-03','কল্যাণ তহবিল চাঁদা')`, [memberIds[0], memberIds[2], memberIds[4]]);

  // 14. Expense Heads & Vouchers
  const eh1 = await query(`INSERT INTO expense_heads (name_bn, head_type) VALUES ('অফিস ভাড়া', 'expense') RETURNING id`);
  const eh2 = await query(`INSERT INTO expense_heads (name_bn, head_type) VALUES ('স্টাফ বেতন ও ভাতা', 'expense') RETURNING id`);
  const eh3 = await query(`INSERT INTO expense_heads (name_bn, head_type) VALUES ('বিদ্যুৎ ও ইন্টারনেট বিল', 'expense') RETURNING id`);
  const eh4 = await query(`INSERT INTO expense_heads (name_bn, head_type) VALUES ('স্টেশনারি ও প্রিন্টিং', 'expense') RETURNING id`);
  const eh5 = await query(`INSERT INTO expense_heads (name_bn, head_type) VALUES ('ফরম বিক্রি ও বিবিধ আয়', 'income') RETURNING id`);
  await query(`INSERT INTO vouchers (voucher_no, head_id, head_name, voucher_type, amount, recipient_name, designation, payment_method, note) VALUES
    ('VCH-001', NULL, 'প্রারম্ভিক ক্যাশ তহবিল', 'opening_cash', 450000, 'প্রধান কোষাধ্যক্ষ', 'ক্যাশিয়ার', 'Cash', 'অর্থবছরের প্রারম্ভিক হাতে নগদ'),
    ('VCH-002', $1, 'অফিস ভাড়া', 'expense', 18000, 'রূপসী কমপ্লেক্স মালিক', 'বাড়িওয়ালা', 'Cash', 'চলতি মাসের অফিস ভাড়া'),
    ('VCH-003', $2, 'স্টাফ বেতন ও ভাতা', 'salary', 147000, 'সকল স্টাফ (৫ জন)', 'স্টাফ বেতন', 'Bank Transfer', 'মাসিক বেতন পরিশোধ'),
    ('VCH-004', $3, 'বিদ্যুৎ ও ইন্টারনেট বিল', 'expense', 4850, 'পল্লী বিদ্যুৎ ও আইএসপি', 'ইউটিলিটি', 'bKash', 'অফিস ইউটিলিটি বিল'),
    ('VCH-005', $4, 'স্টেশনারি ও প্রিন্টিং', 'expense', 3200, 'টাঙ্গাইল প্রিন্টিং প্রেস', 'সরবরাহকারী', 'Cash', 'রসিদ বই ও ফরম প্রিন্ট'),
    ('VCH-006', $5, 'ফরম বিক্রি ও বিবিধ আয়', 'income', 14500, 'সমিতি ক্যাশ', 'ক্যাশিয়ার', 'Cash', 'সদস্য ভর্তি ও ফরম বিক্রি আয়')`,
    [eh1.rows[0].id, eh2.rows[0].id, eh3.rows[0].id, eh4.rows[0].id, eh5.rows[0].id]
  );

  // 15. Bank Accounts & Transactions
  const bk1 = await query(`INSERT INTO bank_accounts (bank_name, branch_name, account_name, account_type, account_no, opening_balance, current_balance) VALUES ('সোনালী ব্যাংক পিএলসি', 'টাঙ্গাইল সদর শাখা', 'শাপলা সমবায় সমিতি লিঃ', 'চলতি হিসাব', '0102340056789', 350000, 385000) RETURNING id`);
  const bk2 = await query(`INSERT INTO bank_accounts (bank_name, branch_name, account_name, account_type, account_no, opening_balance, current_balance) VALUES ('ইসলামী ব্যাংক বাংলাদেশ পিএলসি', 'রূপসী বাজার শাখা', 'শাপলা রিজার্ভ ফান্ড', 'সঞ্চয়ী হিসাব', '205011802004512', 192500, 192500) RETURNING id`);
  await query(`INSERT INTO bank_transactions (bank_account_id, tx_type, amount, reference_no, note) VALUES ($1,'deposit',35000,'BNK-101','দৈনিক উদ্বৃত্ত নগদ ব্যাংক জমা'), ($2,'deposit',50000,'BNK-102','FDR রিজার্ভ জমা')`, [bk1.rows[0].id, bk2.rows[0].id]);

  // 16. External Loans & Karj
  await query(`INSERT INTO external_loans (party_name, party_phone, category, principal_amount, profit_amount, paid_amount, note) VALUES
    ('বাংলাদেশ সমবায় ব্যাংক লিঃ', '01711009988', 'borrow', 300000, 24000, 120000, 'সমিতি তহবিল বৃদ্ধির প্রাতিষ্ঠানিক ঋণ'),
    ('হাজী মোঃ সুলতান মিয়া (কর্জ-ই-হাসানা)', '01811223399', 'karj', 100000, 0, 40000, 'সুদমুক্ত কর্জ প্রদান')`);

  // 17. Store Inventory (Passbooks & Stamps)
  await query(`INSERT INTO store_items (item_type, name_bn, unit_price, stock_qty, sold_qty, due_amount) VALUES
    ('passbook', 'সদস্য সঞ্চয় ও ঋণ পাসবই', 50, 240, 160, 450),
    ('stamp_100', '১০০ টাকার রেভিনিউ/নন-জুডিশিয়াল স্ট্যাম্প', 100, 85, 45, 0),
    ('stamp_50', '৫০ টাকার রেভিনিউ স্ট্যাম্প', 50, 120, 60, 0),
    ('stamp_20', '২০ টাকার রেভিনিউ স্ট্যাম্প', 20, 150, 80, 0),
    ('form', 'সদস্য ভর্তি ও ঋণ আবেদন ফরম', 20, 310, 190, 0)`);

  // 18. Notices & Meetings
  await query(`INSERT INTO notices_meetings (record_type, title, body, published_public, meeting_date, attendees, decisions) VALUES
    ('notice', 'বার্ষিক সাধারণ সভা (AGM) ২০২৬ এবং লভ্যাংশ ঘোষণা', 'আগামী ২৫ ডিসেম্বর সকাল ১০টায় রূপসী কমপ্লেক্সে শাপলা সমবায় সমিতি লিঃ-এর বার্ষিক সাধারণ সভা অনুষ্ঠিত হবে। সকল শেয়ারহোল্ডার ও সদস্যকে উপস্থিত থাকার অনুরোধ করা হলো।', true, CURRENT_DATE + INTERVAL '14 days', 'সকল সদস্য ও পরিচালনা পর্ষদ', 'শেয়ারহোল্ডারদের ১০% লভ্যাংশ ঘোষণা'),
    ('notice', 'ডিসেম্বর মাসের সঞ্চয় ও ঋণের কিস্তি পরিশোধ সংক্রান্ত জরুরি বিজ্ঞপ্তি', 'প্রতি মাসের ১ থেকে ৩০ তারিখের মধ্যে নিয়মিত কিস্তি পরিশোধ করে বিলম্ব ফি (লেট ফি) এড়িয়ে চলুন।', true, CURRENT_DATE, 'সকল ঋণগ্রহীতা সদস্য', 'সময়মতো কিস্তি পরিশোধে অগ্রাধিকার'),
    ('meeting', 'মাসিক নির্বাহী কমিটির সভা — নভেম্বর ২০২৬', 'নতুন শাখা সম্প্রসারণ, বকেয়া ঋণ পুনরুদ্ধার ও ডিজিটাল CMS ওয়েবসাইট চালুর বিষয়ে আলোচনা হয়।', false, CURRENT_DATE - INTERVAL '15 days', 'সভাপতি, সম্পাদক, কোষাধ্যক্ষ ও ২ জন শাখা ব্যবস্থাপক', '১. নতুন ৫০ জন সদস্য ভর্তি লক্ষ্যমাত্রা\n২. বকেয়া কিস্তিতে অটো SMS রিমাইন্ডার চালু')`);

  // 19. SMS / Email Logs & Support Tickets & Audit Logs
  await query(`INSERT INTO sms_email_logs (channel, recipient, message, status, cost) VALUES
    ('sms', '01711345601', 'সম্মানিত মোঃ কামাল উদ্দিন, আপনার ২৫,০০০ টাকা সঞ্চয় জমা সফলভাবে গৃহীত হয়েছে। ব্যালেন্স: ১,৪৫,৫০০ টাকা। - শাপলা সমবায় সমিতি', 'sent', 0.35),
    ('sms', '01817345607', 'সতর্কতা: মোঃ দেলোয়ার হোসেন, আপনার লোন LN-2602 এর কিস্তি বকেয়া রয়েছে। দ্রুত পরিশোধ করুন।', 'sent', 0.35),
    ('email', 'manager@shaplasomity.com', 'দৈনিক কালেকশন ও ক্যাশ ক্লোজিং সামারি রিপোর্ট সংযুক্ত করা হলো।', 'sent', 0)`);

  await query(`INSERT INTO support_tickets (ticket_no, subject, message, priority, status) VALUES
    ('TKT-101', 'ব্লুটুথ থার্মাল প্রিন্টার বাংলা ফন্ট সেটআপ সহায়তা', 'আমাদের কালিহাতী শাখার ৮০মিমি প্রিন্টারে বাংলা রসিদ প্রিন্ট সেটআপ করে দিন।', 'high', 'open')`);

  await query(`INSERT INTO audit_logs (username, action, module, detail) VALUES
    ('demo', 'সিস্টেম ইনিশিয়ালাইজেশন', 'settings', 'শাপলা সমবায় সমিতি লিঃ ডেটাবেজ ও CMS সেটআপ সম্পন্ন'),
    ('officer1', 'কিস্তি আদায় এন্ট্রি', 'loans', 'LN-2601 এর ৪,৬৬৬.৬৭ টাকা কিস্তি আদায় (রসিদ: RCP-9001)')`);
}
