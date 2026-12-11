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

const TENANT_TABLES = [
  'branches', 'users', 'designations', 'centers', 'members', 'savings_schemes',
  'savings_transactions', 'loan_types', 'loans', 'loan_repayments', 'dps_schemes',
  'dps_accounts', 'dps_transactions', 'fdr_schemes', 'fdr_accounts', 'fdr_transactions',
  'share_accounts', 'share_transactions', 'investments', 'investment_transactions',
  'insurance_transactions', 'expense_heads', 'vouchers', 'journal_entries', 'cash_closings',
  'bank_accounts', 'bank_transactions', 'external_loans', 'staff_attendance',
  'store_items', 'notices_meetings', 'sms_email_logs', 'support_tickets', 'audit_logs',
];

async function runInit(): Promise<void> {
  // 1. Ensure tenants & new gap tables exist
  await query(`
    CREATE TABLE IF NOT EXISTS tenants (
      id SERIAL PRIMARY KEY,
      slug VARCHAR(64) UNIQUE NOT NULL,
      name_bn VARCHAR(200) NOT NULL,
      name_en VARCHAR(200) DEFAULT '',
      plan_name VARCHAR(60) DEFAULT 'এন্টারপ্রাইজ',
      max_members INTEGER DEFAULT 20000,
      owner_phone VARCHAR(40) DEFAULT '',
      owner_email VARCHAR(120) DEFAULT '',
      address TEXT DEFAULT '',
      status VARCHAR(24) DEFAULT 'active',
      expires_at DATE DEFAULT (CURRENT_DATE + INTERVAL '365 days'),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS savings_schemes (
      id SERIAL PRIMARY KEY,
      tenant_id INTEGER DEFAULT 1,
      name_bn VARCHAR(160) NOT NULL,
      frequency VARCHAR(32) DEFAULT 'monthly',
      min_deposit NUMERIC(14,2) DEFAULT 200,
      profit_rate NUMERIC(6,2) DEFAULT 6,
      status VARCHAR(24) DEFAULT 'active',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS journal_entries (
      id SERIAL PRIMARY KEY,
      tenant_id INTEGER DEFAULT 1,
      entry_no VARCHAR(60) NOT NULL,
      entry_date DATE DEFAULT CURRENT_DATE,
      debit_account VARCHAR(160) NOT NULL,
      credit_account VARCHAR(160) NOT NULL,
      amount NUMERIC(14,2) NOT NULL DEFAULT 0,
      narration TEXT DEFAULT '',
      created_by VARCHAR(120) DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS cash_closings (
      id SERIAL PRIMARY KEY,
      tenant_id INTEGER DEFAULT 1,
      closing_date DATE NOT NULL,
      opening_cash NUMERIC(14,2) DEFAULT 0,
      total_cash_in NUMERIC(14,2) DEFAULT 0,
      total_cash_out NUMERIC(14,2) DEFAULT 0,
      closing_cash NUMERIC(14,2) DEFAULT 0,
      physical_cash NUMERIC(14,2) DEFAULT 0,
      variance NUMERIC(14,2) DEFAULT 0,
      closed_by VARCHAR(120) DEFAULT '',
      note TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(tenant_id, closing_date)
    );
  `);

  // 2. Add tenant_id & extra columns idempotently to existing tables
  for (const tbl of TENANT_TABLES) {
    await query(`ALTER TABLE IF EXISTS ${tbl} ADD COLUMN IF NOT EXISTS tenant_id INTEGER DEFAULT 1`);
  }
  await query(`
    ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS is_platform_admin BOOLEAN DEFAULT false;
    ALTER TABLE IF EXISTS members ADD COLUMN IF NOT EXISTS savings_scheme_id INTEGER;
    ALTER TABLE IF EXISTS members ADD COLUMN IF NOT EXISTS savings_status VARCHAR(24) DEFAULT 'active';
    ALTER TABLE IF EXISTS loans ADD COLUMN IF NOT EXISTS guarantor_photo_url TEXT DEFAULT '';
    ALTER TABLE IF EXISTS loans ADD COLUMN IF NOT EXISTS guarantor_nid_photo_url TEXT DEFAULT '';
    ALTER TABLE IF EXISTS bank_transactions ADD COLUMN IF NOT EXISTS reconciled BOOLEAN DEFAULT false;
    ALTER TABLE IF EXISTS society_settings ADD COLUMN IF NOT EXISTS tenant_id INTEGER DEFAULT 1;
  `);

  // Drop old unique constraints that conflict across tenants (safely)
  await query(`
    ALTER TABLE IF EXISTS users DROP CONSTRAINT IF EXISTS users_username_key;
    ALTER TABLE IF EXISTS branches DROP CONSTRAINT IF EXISTS branches_code_key;
    ALTER TABLE IF EXISTS centers DROP CONSTRAINT IF EXISTS centers_code_key;
    ALTER TABLE IF EXISTS members DROP CONSTRAINT IF EXISTS members_member_code_key;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_tenant_username ON users (tenant_id, LOWER(username));
  `);

  // 3. Ensure default tenants exist (Tenant 1: shapla, Tenant 2: padma)
  await query(`
    INSERT INTO tenants (id, slug, name_bn, name_en, plan_name, max_members, owner_phone, owner_email, address, status)
    VALUES (1, 'shapla', 'শাপলা সমবায় সমিতি লিঃ', 'Shapla Cooperative Society Ltd.', 'এন্টারপ্রাইজ', 20000, '01963841630', 'info@shaplasomity.com', 'রূপসী কমপ্লেক্স, টাঙ্গাইল সদর', 'active')
    ON CONFLICT (slug) DO NOTHING;
  `);
  await query(`SELECT setval(pg_get_serial_sequence('tenants', 'id'), GREATEST((SELECT COALESCE(MAX(id),1) FROM tenants), 1))`);

  // Mark demo user on tenant 1 as platform_admin
  await query(`UPDATE users SET is_platform_admin = true WHERE tenant_id = 1 AND username = 'demo'`);

  // Ensure CMS & Society Settings exist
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
    `INSERT INTO society_settings (key, value, tenant_id) VALUES ('tenant_1', $1::jsonb, 1) ON CONFLICT (key) DO NOTHING`,
    [JSON.stringify(DEFAULT_SOCIETY_SETTINGS)]
  );

  // Seed default Savings Schemes & Journal Entries for tenant 1 if empty
  const ssRes = await query('SELECT COUNT(*)::int AS cnt FROM savings_schemes WHERE tenant_id = 1');
  if ((ssRes.rows[0]?.cnt ?? 0) === 0) {
    await query(`
      INSERT INTO savings_schemes (tenant_id, name_bn, frequency, min_deposit, profit_rate) VALUES
      (1, 'সাধারণ সঞ্চয় স্কিম', 'monthly', 500, 6.5),
      (1, 'দৈনিক সঞ্চয় স্কিম', 'daily', 50, 7.0),
      (1, 'সাপ্তাহিক মহিলা সঞ্চয় স্কিম', 'weekly', 200, 7.5),
      (1, 'বিশেষ উচ্চ মুনাফা সঞ্চয়', 'monthly', 2000, 9.0)
    `);
  }
  const jRes = await query('SELECT COUNT(*)::int AS cnt FROM journal_entries WHERE tenant_id = 1');
  if ((jRes.rows[0]?.cnt ?? 0) === 0) {
    await query(`
      INSERT INTO journal_entries (tenant_id, entry_no, debit_account, credit_account, amount, narration, created_by) VALUES
      (1, 'JRN-1001', 'হাতে নগদ (Cash in Hand)', 'সদস্য সাধারণ সঞ্চয় তহবিল', 125000, 'মাসিক সঞ্চয় কালেকশন সমন্বয়', 'ডেমো এডমিন'),
      (1, 'JRN-1002', 'সদস্য ঋণ পোর্টফোলিও (Loan Receivable)', 'হাতে নগদ (Cash in Hand)', 80000, 'ক্ষুদ্র ব্যবসা ঋণ বিতরণ', 'ডেমো এডমিন'),
      (1, 'JRN-1003', 'অফিস ভাড়া ও স্টাফ বেতন ব্যয়', 'সোনালী ব্যাংক পিএলসি', 165000, 'মাসিক পরিচালনা ব্যয় পরিশোধ', 'ডেমো এডমিন')
    `);
  }

  // Seed Tenant #2 (padma) if not present so multi-tenant switching is ready out-of-the-box!
  const padmaCheck = await query("SELECT id FROM tenants WHERE slug = 'padma'");
  if (padmaCheck.rows.length === 0) {
    await provisionNewTenant({
      slug: 'padma',
      name_bn: 'পদ্মা ক্ষুদ্রঋণ ও সঞ্চয় সমিতি',
      name_en: 'Padma Microcredit & Savings Society',
      plan_name: 'প্রফেশনাল',
      max_members: 7500,
      owner_phone: '01711889900',
      owner_email: 'admin@padmasomity.com',
      address: 'সাহেব বাজার, রাজশাহী সদর',
      admin_username: 'demo',
      admin_password: '123456',
      admin_name: 'পদ্মা এডমিন',
    });
  }
}

export interface ProvisionTenantInput {
  slug: string;
  name_bn: string;
  name_en?: string;
  plan_name?: string;
  max_members?: number;
  owner_phone?: string;
  owner_email?: string;
  address?: string;
  admin_username: string;
  admin_password: string;
  admin_name: string;
}

export async function provisionNewTenant(input: ProvisionTenantInput) {
  const cleanSlug = input.slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!cleanSlug || cleanSlug.length < 2) {
    throw new Error('সমিতির শর্ট লিংক (slug) কমপক্ষে ২ অক্ষরের ইংরেজি হতে হবে');
  }
  const tRes = await query(
    `INSERT INTO tenants (slug, name_bn, name_en, plan_name, max_members, owner_phone, owner_email, address)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [
      cleanSlug,
      input.name_bn,
      input.name_en || input.name_bn,
      input.plan_name || 'স্ট্যান্ডার্ড',
      input.max_members || 2500,
      input.owner_phone || '',
      input.owner_email || '',
      input.address || '',
    ]
  );
  const tenant = tRes.rows[0];
  const tid = tenant.id;

  // Default branch & center
  const br = await query(
    `INSERT INTO branches (tenant_id, code, name_bn, name_en, address, phone, manager_name)
     VALUES ($1, 'BR-01', 'প্রধান শাখা', 'Head Office', $2, $3, $4) RETURNING id`,
    [tid, input.address || 'প্রধান কার্যালয়', input.owner_phone || '', input.admin_name]
  );
  const brId = br.rows[0].id;

  const hash = await bcrypt.hash(input.admin_password || '123456', 10);
  const fullPerms = {
    dashboard: true, centers: true, members: true, savings: true, loans: true,
    dps: true, fdr: true, shares: true, investments: true, insurance: true,
    expenses: true, bank: true, external_loans: true, reports: true, staff: true,
    sms: true, store: true, office: true, settings: true, cms: false,
  };
  const usr = await query(
    `INSERT INTO users (tenant_id, username, password_hash, full_name, role, designation, phone, email, branch_id, salary, permissions)
     VALUES ($1,$2,$3,$4,'super_admin','সমিতি এডমিন',$5,$6,$7,35000,$8::jsonb) RETURNING id`,
    [tid, input.admin_username, hash, input.admin_name, input.owner_phone || '', input.owner_email || '', brId, JSON.stringify(fullPerms)]
  );
  const uid = usr.rows[0].id;

  const cen = await query(
    `INSERT INTO centers (tenant_id, branch_id, code, name_bn, area, collection_day, officer_id)
     VALUES ($1,$2,'CEN-01','প্রধান কেন্দ্র-০১',$3,'রবিবার',$4) RETURNING id`,
    [tid, brId, input.address || 'সদর এলাকা', uid]
  );

  // Starter loan types, savings schemes, DPS/FDR schemes, expense heads, store items, settings
  await query(
    `INSERT INTO loan_types (tenant_id, name_bn, interest_rate, default_installments, frequency, late_fee_rate, max_amount) VALUES
     ($1,'ক্ষুদ্র ব্যবসা লোন',12,12,'monthly',2,300000),
     ($1,'সাপ্তাহিক ক্ষুদ্রঋণ',12.5,45,'weekly',2,100000)`,
    [tid]
  );
  await query(
    `INSERT INTO savings_schemes (tenant_id, name_bn, frequency, min_deposit, profit_rate) VALUES
     ($1,'সাধারণ মাসিক সঞ্চয়', 'monthly', 500, 6.5),
     ($1,'দৈনিক সঞ্চয় স্কিম', 'daily', 50, 7.0)`,
    [tid]
  );
  await query(
    `INSERT INTO dps_schemes (tenant_id, name_bn, duration_years, monthly_installment, profit_rate, total_deposit, profit_amount, maturity_amount)
     VALUES ($1,'৫ বছর মেয়াদী DPS (৫০০)',5,500,12,30000,3600,33600)`,
    [tid]
  );
  await query(
    `INSERT INTO fdr_schemes (tenant_id, name_bn, duration_months, profit_rate, payout_frequency, min_amount)
     VALUES ($1,'১ বছর মেয়াদী FDR',12,10,'monthly',50000)`,
    [tid]
  );
  await query(
    `INSERT INTO expense_heads (tenant_id, name_bn, head_type) VALUES
     ($1,'অফিস ভাড়া','expense'), ($1,'স্টাফ বেতন','expense'), ($1,'ফরম ও বিবিধ আয়','income')`,
    [tid]
  );
  await query(
    `INSERT INTO store_items (tenant_id, item_type, name_bn, unit_price, stock_qty, sold_qty) VALUES
     ($1,'passbook','সদস্য পাসবই',50,100,0), ($1,'stamp_100','১০০ টাকার স্ট্যাম্প',100,50,0)`,
    [tid]
  );
  await query(
    `INSERT INTO members (tenant_id, member_code, passbook_no, branch_id, center_id, officer_id, name_bn, category, mobile, savings_balance, status)
     VALUES ($1,'M-1001','PB-101',$2,$3,$4,'মোঃ হাসান আলী','সাধারণ সদস্য','01711220011',25000,'active'),
            ($1,'M-1002','PB-102',$2,$3,$4,'রাবেয়া খাতুন','মাসিক সঞ্চয় সদস্য','01811220022',18500,'active')`,
    [tid, brId, cen.rows[0].id, uid]
  );

  const tenantSettings = {
    ...DEFAULT_SOCIETY_SETTINGS,
    orgNameBn: input.name_bn,
    orgNameEn: input.name_en || input.name_bn,
    phone: input.owner_phone || '',
    email: input.owner_email || '',
    address: input.address || '',
    regNo: `রেজি নং: সমবায়-২০২৬/${cleanSlug.toUpperCase()}`,
  };
  await query(
    `INSERT INTO society_settings (key, value, tenant_id) VALUES ($1, $2::jsonb, $3) ON CONFLICT (key) DO NOTHING`,
    [`tenant_${tid}`, JSON.stringify(tenantSettings), tid]
  );

  return { tenant, adminUserId: uid };
}
