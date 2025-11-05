import type { FC, PropsWithChildren } from 'react';
import React, { useState } from 'react';
import type { Page, Theme, User, DateRange } from '../types';
import { Icons } from './Icons';
import { Button } from './ui';

export type Period = 'current_month' | 'previous_month' | 'full_year';
type QuickPeriod = 'current_month' | 'last_30_days' | 'full_year' | 'custom';


interface LayoutProps {
  user: User;
  onLogout: () => void;
  activePage: Page;
  setActivePage: (page: Page) => void;
  theme: Theme;
  toggleTheme: () => void;
  dateRange: DateRange;
  setDateRange: (range: DateRange) => void;
}

const navItems: { id: Page; label: string; icon: FC<any> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Icons.dashboard },
  { id: 'analysis', label: 'Análises', icon: Icons.analysis },
  { id: 'transactions', label: 'Transações', icon: Icons.transactions },
  { id: 'accounts', label: 'Plano de Contas', icon: Icons.accounts },
  { id: 'accounting', label: 'Contabilidade', icon: Icons.bookOpen },
  { id: 'reports', label: 'Relatórios', icon: Icons.reports },
];

const Sidebar: FC<Pick<LayoutProps, 'activePage' | 'setActivePage'>> = ({ activePage, setActivePage }) => (
  <aside className="hidden md:flex md:flex-col md:w-64 bg-secondary/50 border-r">
    <div className="flex items-center h-16 px-6 border-b">
      <Icons.sparkles className="h-8 w-8 text-primary" />
      <span className="ml-2 text-xl font-bold text-primary">G-FinWise</span>
    </div>
    <nav className="flex-1 px-4 py-4 space-y-1">
      {navItems.map((item) => (
        <Button
          key={item.id}
          variant={activePage === item.id ? 'secondary' : 'ghost'}
          className="w-full justify-start"
          onClick={() => setActivePage(item.id)}
        >
          <item.icon className="mr-2 h-5 w-5" />
          {item.label}
        </Button>
      ))}
    </nav>
  </aside>
);

const Header: FC<Pick<LayoutProps, 'user' | 'onLogout' | 'theme' | 'toggleTheme' | 'setActivePage' | 'dateRange' | 'setDateRange'>> = ({ user, onLogout, theme, toggleTheme, setActivePage, dateRange, setDateRange }) => {
    const [activeQuickPeriod, setActiveQuickPeriod] = useState<QuickPeriod>('current_month');

    const handleQuickPeriodChange = (period: QuickPeriod) => {
        const now = new Date();
        let start = new Date();
        let end = new Date();

        switch (period) {
            case 'current_month':
                start = new Date(now.getFullYear(), now.getMonth(), 1);
                end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                break;
            case 'last_30_days':
                start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                end = now;
                break;
            case 'full_year':
                start = new Date(now.getFullYear(), 0, 1);
                end = new Date(now.getFullYear(), 11, 31);
                break;
        }
        setActiveQuickPeriod(period);
        setDateRange({ start, end });
    };
    
    const handleDateChange = (part: 'start' | 'end', value: string) => {
        const newDate = new Date(value + 'T00:00:00'); // Adjust for timezone
        setActiveQuickPeriod('custom');
        setDateRange({ ...dateRange, [part]: newDate });
    };

    const formatDateForInput = (date: Date) => {
        return date.toISOString().split('T')[0];
    };

    return (
      <header className="flex items-center justify-between h-16 px-4 md:px-8 border-b bg-background">
        <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center p-1 bg-secondary/60 rounded-lg">
                <Button variant={activeQuickPeriod === 'current_month' ? 'secondary' : 'ghost'} size="sm" onClick={() => handleQuickPeriodChange('current_month')}>Mês Atual</Button>
                <Button variant={activeQuickPeriod === 'last_30_days' ? 'secondary' : 'ghost'} size="sm" onClick={() => handleQuickPeriodChange('last_30_days')}>Últimos 30 dias</Button>
                <Button variant={activeQuickPeriod === 'full_year' ? 'secondary' : 'ghost'} size="sm" onClick={() => handleQuickPeriodChange('full_year')}>Este Ano</Button>
            </div>
             <div className="flex items-center gap-2 text-sm">
                <label htmlFor="startDate" className="text-muted-foreground">De:</label>
                <input type="date" id="startDate" value={formatDateForInput(dateRange.start)} onChange={(e) => handleDateChange('start', e.target.value)} className="input-field h-9 w-36"/>
                <label htmlFor="endDate" className="text-muted-foreground">Até:</label>
                <input type="date" id="endDate" value={formatDateForInput(dateRange.end)} onChange={(e) => handleDateChange('end', e.target.value)} className="input-field h-9 w-36"/>
            </div>
        </div>
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            {theme === 'light' ? <Icons.moon className="h-5 w-5" /> : <Icons.sun className="h-5 w-5" />}
          </Button>
          <Button variant="ghost" onClick={() => setActivePage('settings')} className="flex items-center space-x-2">
            <span>{user.fullName.split(' ')[0]}</span>
             <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                {user.fullName.charAt(0)}
             </div>
          </Button>
          <Button variant="ghost" size="icon" onClick={onLogout}>
            <Icons.logout className="h-5 w-5" />
          </Button>
        </div>
      </header>
    );
};


export const Layout: FC<PropsWithChildren<LayoutProps>> = ({ children, ...props }) => {
  return (
    <div className={`flex h-screen bg-background text-foreground`}>
      <Sidebar activePage={props.activePage} setActivePage={props.setActivePage} />
      <div className="flex flex-col flex-1">
        <Header {...props} />
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
          {children}
        </main>
        <footer className="text-center p-2 border-t border-border bg-background text-xs text-muted-foreground">
            Desenvolvido por SP Tecnologia & Automação, todos os direitos reservados.
        </footer>
      </div>
    </div>
  );
};