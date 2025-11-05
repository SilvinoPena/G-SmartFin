import React, { useMemo } from 'react';
import type { Entry, ChartAccount } from '../types';

interface JournalLedgerProps {
    entries: Entry[];
    accounts: ChartAccount[];
}

export const JournalLedger: React.FC<JournalLedgerProps> = ({ entries, accounts }) => {
    // FIX: Correctly initialize the Map with key-value pairs [id, account] for efficient lookup.
    const accountMap = useMemo(() => new Map(accounts.map(acc => [acc.id, acc])), [accounts]);
    
    const getAccountName = (id: string) => {
        // FIX: Use the created map for more efficient account name retrieval.
        const account = accountMap.get(id);
        return account ? `${account.code} - ${account.name}` : 'Conta não encontrada';
    }

    return (
        <div className="space-y-4">
             <h3 className="text-xl font-bold text-foreground">Livro Diário</h3>
             <p className="text-sm text-muted-foreground">
                Todos os lançamentos contábeis (partidas dobradas) gerados a partir das suas transações no período.
            </p>
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-muted-foreground">
                    <thead className="text-xs uppercase bg-secondary/50">
                        <tr>
                            <th scope="col" className="px-4 py-3 w-28">Data</th>
                            <th scope="col" className="px-4 py-3">Descrição / Contas</th>
                            <th scope="col" className="px-4 py-3 text-right w-36">Débito</th>
                            <th scope="col" className="px-4 py-3 text-right w-36">Crédito</th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.length === 0 && (
                            <tr>
                                <td colSpan={4} className="text-center p-8">Nenhum lançamento contábil no período selecionado.</td>
                            </tr>
                        )}
                        {entries.map(entry => (
                            <React.Fragment key={entry.id}>
                                <tr className="bg-secondary/20 border-b border-t border-border">
                                    <td className="px-4 py-2 whitespace-nowrap font-semibold">{new Date(entry.date + 'T00:00:00').toLocaleDateString('pt-BR')}</td>
                                    <td colSpan={3} className="px-4 py-2 font-semibold text-foreground">{entry.description}</td>
                                </tr>
                                {entry.items.map((item, index) => (
                                    <tr key={index}>
                                        <td></td>
                                        <td className={`px-4 py-1 ${item.type === 'CREDIT' ? 'pl-10' : ''}`}>
                                            {getAccountName(item.accountId)}
                                        </td>
                                        <td className="px-4 py-1 text-right font-mono text-red-600 dark:text-red-500">
                                            {item.type === 'DEBIT' ? item.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : ''}
                                        </td>
                                        <td className="px-4 py-1 text-right font-mono text-green-600 dark:text-green-500">
                                            {item.type === 'CREDIT' ? item.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : ''}
                                        </td>
                                    </tr>
                                ))}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};