import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { User, Page, Theme, ChartAccount, Transaction, Entry, DateRange, SettingsConfig } from './types';
import { supabaseService } from './services/api';
import { Auth } from './pages/Auth';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Transactions } from './pages/Transactions';
import { Settings } from './pages/Settings';
import { Accounts } from './pages/Accounts';
import { Accounting } from './pages/Accounting';
import { Reports } from './pages/Reports';
import { Analysis } from './pages/Analysis';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activePage, setActivePage] = useState<Page>('dashboard');
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('theme') as Theme) || 'light';
  });

  const [accounts, setAccounts] = useState<ChartAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  });

  const [closedPeriods, setClosedPeriods] = useState<{ year: number; month: number }[]>([]);
  const [closedYears, setClosedYears] = useState<number[]>([]);
  const [settings, setSettings] = useState<SettingsConfig>({ currency: 'BRL' });


  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
        const [fetchedAccounts, fetchedTransactions, fetchedEntries] = await Promise.all([
            supabaseService.getAccounts(),
            supabaseService.getTransactions(),
            supabaseService.getEntries(),
        ]);
        setAccounts(fetchedAccounts);
        setTransactions(fetchedTransactions);
        setEntries(fetchedEntries);
    } catch (error) {
        console.error("Failed to fetch app data:", error);
    } finally {
        setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);


  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);
  
  const isPeriodLocked = useCallback((dateString: string): boolean => {
    if (!dateString) return false;
    const date = new Date(dateString + 'T00:00:00');
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    if (closedYears.includes(year)) {
        return true;
    }

    return closedPeriods.some(p => p.year === year && p.month === month);
  }, [closedPeriods, closedYears]);


  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    setActivePage('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
  };
  
  const handleSaveTransaction = async (transaction: Transaction, newEntries: Entry[]) => {
      if (isPeriodLocked(transaction.date)) {
        alert("Não é possível salvar lançamentos em um período já fechado.");
        return;
      }
      await supabaseService.saveTransaction(transaction, newEntries);
      fetchData(); // Refetch all data to ensure consistency
  };

  const handleImportData = async (data: { transactions: Transaction[], entries: Entry[] }) => {
      await supabaseService.importData(data);
      fetchData();
  };

  const handleCloseMonth = (year: number, month: number) => {
    const accumulatedProfitsAccount = accounts.find(a => a.id === '3.2.1.01');
    if (!accumulatedProfitsAccount) {
        throw new Error("Conta 'Lucros Acumulados' (3.2.1.01) não encontrada.");
    }
    
    if (closedPeriods.some(p => p.year === year && p.month === month)) return;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const entriesForMonth = entries.filter(e => {
        const entryDate = new Date(e.date + 'T00:00:00');
        return entryDate >= startDate && entryDate <= endDate && !e.transactionId.startsWith('closing-');
    });

    const revenueAccounts = accounts.filter(acc => acc.type === 'RECEITA' && acc.isAnalytic);
    const expenseAccounts = accounts.filter(acc => acc.type === 'DESPESA' && acc.isAnalytic);
    const accountMap = new Map(accounts.map(acc => [acc.id, acc]));

    const getBalance = (accountId: string) => {
        let balance = 0;
        const account = accountMap.get(accountId);
        if(!account) return 0;
        const isDebitNature = account.type === 'ATIVO' || account.type === 'DESPESA';
        const effect = (isDebitNature && !account.isReducer) || (!isDebitNature && account.isReducer) ? 1 : -1;

        for (const entry of entriesForMonth) {
            for (const item of entry.items) {
                if (item.accountId === accountId) {
                    balance += item.amount * (item.type === 'DEBIT' ? effect : -effect);
                }
            }
        }
        return balance;
    };


    const closingItems: Entry['items'] = [];
    let totalRevenue = 0;
    let totalExpense = 0;

    revenueAccounts.forEach(acc => {
        const balance = getBalance(acc.id);
        if (Math.abs(balance) > 0.005) {
            closingItems.push({ accountId: acc.id, type: 'DEBIT', amount: Math.abs(balance) });
            totalRevenue += Math.abs(balance);
        }
    });

    expenseAccounts.forEach(acc => {
        const balance = getBalance(acc.id);
        if (Math.abs(balance) > 0.005) {
            closingItems.push({ accountId: acc.id, type: 'CREDIT', amount: balance });
            totalExpense += balance;
        }
    });

    const netResult = totalRevenue - totalExpense;

    if (Math.abs(netResult) > 0.005) {
      if (netResult > 0) { // Profit
          closingItems.push({ accountId: accumulatedProfitsAccount.id, type: 'CREDIT', amount: netResult });
      } else { // Loss
          closingItems.push({ accountId: accumulatedProfitsAccount.id, type: 'DEBIT', amount: -netResult });
      }
    }
    
    if (closingItems.length > 0) {
        const closingTransactionId = `closing-${year}-${month}`;
        const closingEntry: Entry = {
            id: `entry-${closingTransactionId}`,
            transactionId: closingTransactionId,
            date: endDate.toISOString().split('T')[0],
            description: `ARE - Apuração de Resultado ${month}/${year}`,
            items: closingItems,
        };
        setEntries(prev => [...prev, closingEntry]);
        // Note: In a real app, this would be an atomic API call
    }
    
    setClosedPeriods(prev => [...prev, { year, month }]);
  };

  const handleCloseYear = (year: number) => {
    if (closedYears.includes(year)) return;
    setClosedYears(prev => [...prev, year]);
  };

  const { filteredTransactions, filteredEntries, allEntriesToDate } = useMemo(() => {
    const { start: startDate, end: endDate } = dateRange;
    
    const filterByDate = <T extends { date: string }>(items: T[]) => {
      return items.filter(item => {
        const itemDate = new Date(item.date + 'T00:00:00');
        return itemDate >= startDate && itemDate <= endDate;
      });
    };
    
    const entriesUpToPeriodEnd = entries.filter(item => {
        const itemDate = new Date(item.date + 'T00:00:00');
        return itemDate <= endDate;
    });
    
    return {
        filteredTransactions: filterByDate(transactions),
        filteredEntries: filterByDate(entries),
        allEntriesToDate: entriesUpToPeriodEnd,
    };
  }, [dateRange, transactions, entries]);


  const renderPage = useCallback(() => {
    if (loading && !user) {
        return <div className="flex items-center justify-center h-screen">Carregando...</div>
    }

    switch(activePage) {
      case 'dashboard':
        return <Dashboard 
            entriesForPeriod={filteredEntries}
            allEntriesToDate={allEntriesToDate}
            allEntries={entries}
            accounts={accounts}
            dateRange={dateRange}
            settings={settings}
        />;
      case 'analysis':
        return <Analysis 
            entriesForPeriod={filteredEntries}
            allEntriesToDate={allEntriesToDate}
            allEntries={entries}
            accounts={accounts}
            settings={settings}
        />;
      case 'transactions':
        return <Transactions 
                    transactions={filteredTransactions} 
                    allTransactions={transactions}
                    allEntries={entries}
                    onSaveTransaction={handleSaveTransaction}
                    onImportData={handleImportData}
                    accounts={accounts}
                    isPeriodLocked={isPeriodLocked}
                />;
      case 'settings':
        return <Settings user={user!} theme={theme} toggleTheme={toggleTheme} />;
      case 'accounts':
        return <Accounts />;
      case 'accounting':
        return <Accounting 
            entriesForPeriod={filteredEntries}
            allEntries={entries}
            accounts={accounts}
            closedPeriods={closedPeriods}
            onCloseMonth={handleCloseMonth}
            closedYears={closedYears}
            onCloseYear={handleCloseYear}
        />;
      case 'reports':
        return <Reports
            user={user!}
            dateRange={dateRange}
            entriesForPeriod={filteredEntries}
            allEntriesToDate={allEntriesToDate}
            accounts={accounts}
        />;
      default:
        return <Dashboard 
             entriesForPeriod={filteredEntries}
            allEntriesToDate={allEntriesToDate}
            allEntries={entries}
            accounts={accounts}
            dateRange={dateRange}
            settings={settings}
        />;
    }
  }, [activePage, user, theme, accounts, transactions, entries, loading, filteredTransactions, filteredEntries, handleSaveTransaction, handleImportData, handleCloseMonth, handleCloseYear, isPeriodLocked, allEntriesToDate, dateRange, settings, closedPeriods, closedYears]);


  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <Layout
      user={user}
      onLogout={handleLogout}
      activePage={activePage}
      setActivePage={setActivePage}
      theme={theme}
      toggleTheme={toggleTheme}
      dateRange={dateRange}
      setDateRange={setDateRange}
    >
        {renderPage()}
    </Layout>
  );
}

export default App;