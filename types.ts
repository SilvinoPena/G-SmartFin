
export type AccountNature = 'ATIVO' | 'PASSIVO' | 'PL' | 'RECEITA' | 'DESPESA';
export type AccountType = 'Sintética' | 'Analítica';

export interface ChartAccount {
  id: string;
  name: string;
  description?: string;
  type: AccountNature;
  isAnalytic: boolean;
  parentId?: string | null;
  isReducer: boolean;
  isActive: boolean;
  code: string;
}

export interface Transaction {
  id: string;
  date: string; // ISO string YYYY-MM-DD
  description: string;
  amount: number;
  type: 'Despesa' | 'Receita' | 'Lançamento Múltiplo';
  category?: string; // e.g., 'Alimentação', 'Salário'
  origin?: string;   // e.g., 'Banco do Brasil', 'Cartão de Crédito'
}

export interface EntryItem {
    accountId: string;
    type: 'DEBIT' | 'CREDIT';
    amount: number;
}

export interface Entry {
    id: string;
    transactionId: string;
    date: string; // ISO string YYYY-MM-DD
    description: string;
    items: EntryItem[];
}

export interface User {
  id: string;
  fullName: string;
  email: string;
}

export interface DreLine {
    label: string;
    value: number;
    level: number;
    isTotal?: boolean;
    isNegative?: boolean;
}

export interface ReportNode extends ChartAccount {
    balance: number;
    children: ReportNode[];
}

export interface DateRange {
    start: Date;
    end: Date;
}

export interface KPI {
    title: string;
    value: string | number;
    description?: string;
    change?: string;
    changeType?: 'increase' | 'decrease';
    indicator?: 'success' | 'warning' | 'danger';
}

export interface FinancialHealthScore {
    score: number;
    summary: string;
}

export interface HealthMetrics {
    month: string;
    netWorthEnd: number;
    netWorthStart: number;
    income: number;
    expenses: number;
    topExpenseChanges: { name: string; change: number; amount: number }[];
    debtReduction: number;
    totalAssets: number;
    totalLiabilities: number;
    liquidAssets: number;
    averageMonthlyExpenses: number;
    creditCardBalance: number;
}

export interface SettingsConfig {
    currency: 'BRL' | 'USD';
}


export type Page = 'dashboard' | 'transactions' | 'accounts' | 'accounting' | 'reports' | 'settings' | 'analysis';
export type Theme = 'light' | 'dark';