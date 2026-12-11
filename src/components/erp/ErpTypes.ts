export interface BootstrapData {
  user: {
    id: number;
    tenant_id: number;
    tenant_slug: string;
    tenant_name: string;
    username: string;
    full_name: string;
    role: string;
    is_platform_admin?: boolean;
    branch_id: number;
    designation: string;
    permissions?: Record<string, boolean>;
  };
  tenant: {
    id: number;
    slug: string;
    name_bn: string;
    name_en: string;
    plan_name: string;
    max_members: number;
    expires_at?: string;
    status?: string;
  };
  kpi: {
    active_members: number;
    total_members: number;
    total_centers: number;
    total_savings: number;
    today_savings: number;
    total_due_loans: number;
    active_loans_count: number;
    pending_loans_count: number;
    overdue_loans_count: number;
    overdue_installments: number;
    today_loan_collection: number;
    total_dps: number;
    total_fdr: number;
    total_shares: number;
    total_investments: number;
    total_bank: number;
    insurance_fund: number;
    cash_in_hand: number;
  };
  chart: Array<{ ym: string; label: string; savings: number; loans: number }>;
  recentTransactions: Array<{
    source: string;
    id: number;
    member_name: string;
    member_code: string;
    label: string;
    signed_amount: number;
    payment_method: string;
    receipt_no: string;
    tx_date: string;
  }>;
  par: {
    par_30: number;
    par_60: number;
    par_90_plus: number;
    total_portfolio: number;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  branches: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  centers: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  staff: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  loanTypes: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  savingsSchemes: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dpsSchemes: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fdrSchemes: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  expenseHeads: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  settings: Record<string, any>;
}

export interface ReceiptData {
  title: string;
  receiptNo: string;
  date: string;
  memberName: string;
  amount: number;
  method?: string;
  note?: string;
  extraLines?: Array<{ label: string; value: string }>;
}

export interface ModuleSharedProps {
  route: string;
  lang: 'bn' | 'en';
  bootstrap: BootstrapData;
  onNavigate: (route: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
  onRefreshBootstrap: () => Promise<void>;
  onPrintReceipt: (receipt: ReceiptData) => void;
}

export async function runErpAction(action: string, payload: Record<string, unknown>) {
  const res = await fetch('/api/erp/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'অপারেশন ব্যর্থ হয়েছে');
  }
  return data;
}
