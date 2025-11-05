import React, { useState } from 'react';
import { JournalLedger } from '../components/JournalLedger';
import { GeneralLedger } from '../components/GeneralLedger';
import { MonthlyClosing } from '../components/MonthlyClosing';
import { AnnualClosing } from '../components/AnnualClosing';
import type { Entry, ChartAccount } from '../types';
import { Icons } from '../components/Icons';

interface AccountingProps {
    entriesForPeriod: Entry[];
    allEntries: Entry[];
    accounts: ChartAccount[];
    closedPeriods: { year: number; month: number }[];
    onCloseMonth: (year: number, month: number) => void;
    closedYears: number[];
    onCloseYear: (year: number) => void;
}

type AccountingTab = 'journal' | 'ledger' | 'closing' | 'annual';

export const Accounting: React.FC<AccountingProps> = ({ entriesForPeriod, allEntries, accounts, closedPeriods, onCloseMonth, closedYears, onCloseYear }) => {
    const [activeTab, setActiveTab] = useState<AccountingTab>('journal');

    const renderTabContent = () => {
        switch (activeTab) {
            case 'journal':
                return <JournalLedger entries={entriesForPeriod} accounts={accounts} />;
            case 'ledger':
                return <GeneralLedger allEntries={allEntries} accounts={accounts} />;
            case 'closing':
                return <MonthlyClosing 
                            allEntries={allEntries} 
                            accounts={accounts} 
                            closedPeriods={closedPeriods}
                            onCloseMonth={onCloseMonth} 
                        />;
            case 'annual':
                return <AnnualClosing
                           allEntries={allEntries}
                           accounts={accounts}
                           closedPeriods={closedPeriods}
                           closedYears={closedYears}
                           onCloseYear={onCloseYear}
                        />;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-card rounded-xl shadow-sm border border-border">
                <div className="border-b border-border">
                    <nav className="-mb-px flex space-x-6 px-6" aria-label="Tabs">
                        <TabButton 
                            label="Livro Diário" 
                            icon={<Icons.bookOpen className="w-4 h-4 mr-2" />}
                            isActive={activeTab === 'journal'} 
                            onClick={() => setActiveTab('journal')}
                        />
                        <TabButton 
                            label="Livro Razão" 
                            icon={<Icons.scale className="w-4 h-4 mr-2"/>}
                            isActive={activeTab === 'ledger'} 
                            onClick={() => setActiveTab('ledger')}
                        />
                        <TabButton 
                            label="Fechamento Mensal" 
                             icon={<Icons.lock className="w-4 h-4 mr-2"/>}
                            isActive={activeTab === 'closing'} 
                            onClick={() => setActiveTab('closing')}
                        />
                        <TabButton 
                            label="Fechamento Anual" 
                             icon={<Icons.archive className="w-4 h-4 mr-2"/>}
                            isActive={activeTab === 'annual'} 
                            onClick={() => setActiveTab('annual')}
                        />
                    </nav>
                </div>
                <div className="p-6">
                    {renderTabContent()}
                </div>
            </div>
        </div>
    );
};

const TabButton: React.FC<{ label: string, isActive: boolean, onClick: () => void, icon: React.ReactNode }> = ({ label, isActive, onClick, icon }) => {
    return (
        <button
            onClick={onClick}
            className={`flex items-center whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                ${isActive
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-gray-300 dark:hover:border-gray-600'
                }`
            }
        >
            {icon}
            {label}
        </button>
    );
};
