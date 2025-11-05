import React, { useState, useMemo } from 'react';
import type { Entry, ChartAccount } from '../types';
import { Icons } from './Icons';

interface AnnualClosingProps {
    allEntries: Entry[];
    accounts: ChartAccount[];
    closedPeriods: { year: number, month: number }[];
    closedYears: number[];
    onCloseYear: (year: number) => void;
}

interface YearSummary {
    year: number;
    status: 'ABERTO' | 'FECHADO' | 'PARCIALMENTE FECHADO';
    netResult: number;
    isClosable: boolean;
}

export const AnnualClosing: React.FC<AnnualClosingProps> = ({ allEntries, accounts, closedPeriods, closedYears, onCloseYear }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedYearSummary, setSelectedYearSummary] = useState<YearSummary | null>(null);

    const yearlySummaries = useMemo<YearSummary[]>(() => {
        const years = [...new Set(allEntries.map(e => new Date(e.date + 'T00:00:00').getFullYear()))];
        
        return years.map(year => {
            const monthsWithTransactions = [...new Set(
                allEntries
                    .filter(e => new Date(e.date + 'T00:00:00').getFullYear() === year && !e.transactionId.startsWith('closing-'))
                    .map(e => new Date(e.date + 'T00:00:00').getMonth() + 1)
            )];

            const allMonthsClosed = monthsWithTransactions.length > 0 && monthsWithTransactions.every(month =>
                closedPeriods.some(p => p.year === year && p.month === month)
            );

            const isYearClosed = closedYears.includes(year);
            const status: YearSummary['status'] = isYearClosed ? 'FECHADO' : allMonthsClosed ? 'ABERTO' : 'PARCIALMENTE FECHADO';
            
            const closingEntries = allEntries.filter(e => e.transactionId.startsWith(`closing-${year}-`));
            
            const netResult = closingEntries.reduce((sum, entry) => {
                 const profitItem = entry.items.find(i => i.accountId === '3.2.1.01'); // Lucros Acumulados
                 if (!profitItem) return sum;
                 return sum + (profitItem.type === 'CREDIT' ? profitItem.amount : -profitItem.amount);
            }, 0);

            return {
                year,
                status,
                netResult,
                isClosable: status === 'ABERTO'
            };
        }).sort((a, b) => b.year - a.year);

    }, [allEntries, closedPeriods, closedYears]);

    const handlePrepareClosing = (summary: YearSummary) => {
        setSelectedYearSummary(summary);
        setIsModalOpen(true);
    };

    const handleConfirmClosing = () => {
        if (selectedYearSummary) {
            onCloseYear(selectedYearSummary.year);
        }
        setIsModalOpen(false);
        setSelectedYearSummary(null);
    };

    return (
        <>
            <div className="space-y-4">
                <h3 className="text-xl font-bold text-foreground">Fechamento Anual</h3>
                <p className="text-sm text-muted-foreground">
                    Consolide e encerre o exercício anual. Para fechar um ano, todos os meses com transações devem estar fechados.
                </p>

                <div className="mt-4 space-y-3">
                    {yearlySummaries.map(summary => (
                        <div key={summary.year} className="flex items-center justify-between p-4 bg-secondary/30 dark:bg-dark-bg rounded-lg border border-border">
                            <div>
                                <p className="font-semibold text-foreground">Ano de {summary.year}</p>
                                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                    summary.status === 'FECHADO' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                    summary.status === 'ABERTO' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                }`}>
                                    {summary.status}
                                </span>
                            </div>
                            <button
                                onClick={() => handlePrepareClosing(summary)}
                                disabled={!summary.isClosable}
                                className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg shadow-md disabled:bg-slate-400 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors flex items-center gap-2"
                            >
                                <Icons.archive className="w-4 h-4" /> Fechar Ano
                            </button>
                        </div>
                    ))}
                </div>
            </div>

             {isModalOpen && selectedYearSummary && (
                 <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-card text-card-foreground rounded-xl shadow-xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
                        <div className="p-6">
                             <h2 className="text-xl font-bold">Confirmar Fechamento do Ano</h2>
                             <p className="text-sm text-muted-foreground mt-1">Você está prestes a consolidar e fechar o ano de <span className="font-semibold">{selectedYearSummary.year}</span>.</p>
                            
                            <div className="my-4 p-4 bg-secondary/50 rounded-lg space-y-2">
                                <div className={`flex justify-between items-baseline pt-2 font-bold text-lg ${selectedYearSummary.netResult >= 0 ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}>
                                    <span>Resultado Líquido do Ano:</span>
                                    <span className="font-mono">{selectedYearSummary.netResult.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span>
                                </div>
                                <p className="text-xs text-muted-foreground">Este é o resultado consolidado de todos os fechamentos mensais do ano.</p>
                            </div>

                             <div className="mt-4 p-3 bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 text-sm rounded-lg flex items-start gap-3">
                                <Icons.alertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5"/>
                                <div>
                                    <strong className="font-semibold">Ação irreversível.</strong>
                                    <p className="text-xs">Após o fechamento, não será mais possível realizar lançamentos ou edições neste ano.</p>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 bg-secondary/30 px-6 py-4 rounded-b-xl border-t border-border">
                            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80">
                                Cancelar
                            </button>
                            <button type="button" onClick={handleConfirmClosing} className="px-6 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 shadow-sm flex items-center gap-2">
                                <Icons.archive className="w-4 h-4"/> Confirmar Fechamento Anual
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
