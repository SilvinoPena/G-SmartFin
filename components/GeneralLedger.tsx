

import React, { useState, useMemo } from 'react';
import type { Entry, ChartAccount } from '../types';

interface GeneralLedgerProps {
    allEntries: Entry[]; // Use all entries to calculate starting balance
    accounts: ChartAccount[];
}

export const GeneralLedger: React.FC<GeneralLedgerProps> = ({ allEntries, accounts }) => {
    const analyticAccounts = useMemo(() => accounts.filter(a => a.isAnalytic).sort((a,b) => a.code.localeCompare(b.code, undefined, { numeric: true })), [accounts]);
    const [selectedAccountId, setSelectedAccountId] = useState<string>(analyticAccounts.find(a => a.name === "Banco do Brasil")?.id || analyticAccounts[0]?.id || '');
    
    const ledgerData = useMemo(() => {
        if (!selectedAccountId) return { movements: [], finalBalance: 0 };

        const account = accounts.find(a => a.id === selectedAccountId);
        if (!account) return { movements: [], finalBalance: 0 };
        
        let runningBalance = 0;
        const isDebitNature = account.type === 'ATIVO' || account.type === 'DESPESA';
        const effect = (isDebitNature && !account.isReducer) || (!isDebitNature && account.isReducer) ? 1 : -1;
        
        const movements = allEntries
            .flatMap(entry => entry.items.map(item => ({ ...item, date: entry.date, description: entry.description })))
            .filter(item => item.accountId === selectedAccountId)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.description.localeCompare(b.description))
            .map(item => {
                const isDebit = item.type === 'DEBIT';
                const change = isDebit ? item.amount : -item.amount;
                runningBalance += change * effect;
                
                return {
                    ...item,
                    debit: isDebit ? item.amount : 0,
                    credit: !isDebit ? item.amount : 0,
                    balance: runningBalance
                };
            });
            
        return { movements, finalBalance: runningBalance };

    }, [selectedAccountId, allEntries, accounts]);

    return (
         <div className="space-y-4">
             <h3 className="text-xl font-bold text-foreground">Livro Razão (Extrato por Conta)</h3>
             
             <div>
                <label htmlFor="accountSelect" className="label-style">Selecione uma Conta</label>
                <select 
                    id="accountSelect"
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    className="input-field w-full max-w-sm"
                >
                    <option value="" disabled>Selecione uma conta</option>
                    {analyticAccounts.map(acc => (
                        <option key={acc.id} value={acc.id}>{acc.code} - {acc.name}</option>
                    ))}
                </select>
             </div>
             
             <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-muted-foreground">
                    <thead className="text-xs uppercase bg-secondary/50">
                        <tr>
                            <th scope="col" className="px-4 py-3">Data</th>
                            <th scope="col" className="px-4 py-3">Descrição</th>
                            <th scope="col" className="px-4 py-3 text-right">Débito</th>
                            <th scope="col" className="px-4 py-3 text-right">Crédito</th>
                            <th scope="col" className="px-4 py-3 text-right">Saldo</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ledgerData.movements.length === 0 && (
                             <tr>
                                <td colSpan={5} className="text-center p-8">Nenhuma movimentação para esta conta.</td>
                            </tr>
                        )}
                        {ledgerData.movements.map((item, index) => (
                             <tr key={`${item.date}-${index}-${item.amount}`} className="bg-card border-b border-border hover:bg-accent">
                                <td className="px-4 py-3 whitespace-nowrap">{new Date(item.date + 'T00:00:00').toLocaleDateString('pt-BR')}</td>
                                <td className="px-4 py-3 font-medium text-foreground">{item.description}</td>
                                <td className="px-4 py-3 text-right font-mono text-red-600 dark:text-red-500">{item.debit > 0 ? item.debit.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '-'}</td>
                                <td className="px-4 py-3 text-right font-mono text-green-600 dark:text-green-500">{item.credit > 0 ? item.credit.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '-'}</td>
                                <td className="px-4 py-3 text-right font-mono font-semibold">{item.balance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                            </tr>
                        ))}
                    </tbody>
                     <tfoot className="font-bold">
                        <tr className="bg-secondary/50">
                            <td colSpan={4} className="px-4 py-3 text-right uppercase text-xs">Saldo Final</td>
                            <td className="px-4 py-3 text-right font-mono">{ledgerData.finalBalance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
};