import React, { useState, useMemo } from 'react';
import type { Entry, ChartAccount } from '../types';
import { Icons } from './Icons';

interface PeriodRow {
    id: string;
    year: number;
    month: number;
    status: 'ABERTO' | 'FECHADO';
}

interface MonthlyClosingProps {
    allEntries: Entry[];
    accounts: ChartAccount[];
    closedPeriods: { year: number, month: number }[];
    onCloseMonth: (year: number, month: number) => void;
}

interface ClosingSummary {
    year: number;
    month: number;
    totalRevenue: number;
    totalExpense: number;
    netResult: number;
}

const getAnalyticAccountBalanceForPeriod = (accountId: string, entries: Entry[], accountMap: Map<string, ChartAccount>): number => {
    let balance = 0;
    const account = accountMap.get(accountId);
    if (!account) return 0;

    const isDebitNature = account.type === 'ATIVO' || account.type === 'DESPESA';
    const effect = (isDebitNature && !account.isReducer) || (!isDebitNature && account.isReducer) ? 1 : -1;

    for (const entry of entries) {
        for (const item of entry.items) {
            if (item.accountId === accountId) {
                const change = item.type === 'DEBIT' ? item.amount : -item.amount;
                balance += change * effect;
            }
        }
    }
    return balance;
};


export const MonthlyClosing: React.FC<MonthlyClosingProps> = ({ allEntries, accounts, closedPeriods, onCloseMonth }) => {
    const [isLoading, setIsLoading] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<{type: 'success' | 'error', message: string} | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [closingSummary, setClosingSummary] = useState<ClosingSummary | null>(null);

    const accountMap = useMemo(() => new Map(accounts.map(acc => [acc.id, acc])), [accounts]);

    const periodsToDisplay = useMemo<PeriodRow[]>(() => {
        const periodMap = new Map<string, { year: number, month: number }>();
        
        allEntries.forEach(entry => {
            if(entry.transactionId.startsWith('closing-')) return;
            const date = new Date(entry.date + 'T00:00:00');
            const year = date.getFullYear();
            const month = date.getMonth() + 1;
            const key = `${year}-${month}`;
            if (!periodMap.has(key)) {
                periodMap.set(key, { year, month });
            }
        });
        
        return Array.from(periodMap.values())
            .map(period => {
                // FIX: Explicitly type the status to ensure it matches PeriodRow['status']
                const status: 'ABERTO' | 'FECHADO' = closedPeriods.some(cp => cp.year === period.year && cp.month === period.month) ? 'FECHADO' : 'ABERTO';
                return {
                    ...period,
                    id: `${period.year}-${period.month}`,
                    status: status
                };
            })
            .sort((a, b) => b.year - a.year || b.month - a.month);
    }, [allEntries, closedPeriods]);
    
    const handlePrepareClosing = (period: PeriodRow) => {
        if (period.status === 'FECHADO' || isLoading) return;

        const startDate = new Date(period.year, period.month - 1, 1);
        const endDate = new Date(period.year, period.month, 0);
        
        const entriesForMonth = allEntries.filter(e => {
            const entryDate = new Date(e.date + 'T00:00:00');
            return entryDate >= startDate && entryDate <= endDate && !e.transactionId.startsWith('closing-');
        });
        
        const totalRevenue = accounts
            .filter(acc => acc.type === 'RECEITA' && acc.isAnalytic)
            .reduce((sum, acc) => sum + getAnalyticAccountBalanceForPeriod(acc.id, entriesForMonth, accountMap), 0);
            
        const totalExpense = accounts
            .filter(acc => acc.type === 'DESPESA' && acc.isAnalytic)
            .reduce((sum, acc) => sum + getAnalyticAccountBalanceForPeriod(acc.id, entriesForMonth, accountMap), 0);

        setClosingSummary({
            year: period.year,
            month: period.month,
            totalRevenue,
            totalExpense,
            netResult: totalRevenue - totalExpense
        });
        setIsModalOpen(true);
    };

    const handleConfirmClosing = () => {
        if (!closingSummary) return;

        const { year, month } = closingSummary;
        const periodId = `${year}-${month}`;

        setIsLoading(periodId);
        setFeedback(null);
        setIsModalOpen(false);

        setTimeout(() => {
            try {
                onCloseMonth(year, month);
                setFeedback({ type: 'success', message: `Mês de ${new Date(year, month - 1).toLocaleString('pt-BR', { month: 'long' })} fechado com sucesso! Lançamentos de encerramento gerados.` });
            } catch (error) {
                console.error("Erro ao fechar o mês:", error);
                const errorMessage = error instanceof Error ? error.message : "Ocorreu um erro desconhecido.";
                setFeedback({ type: 'error', message: `Falha ao fechar o mês: ${errorMessage}` });
            } finally {
                setIsLoading(null);
                setClosingSummary(null);
            }
        }, 100);
    };


    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    return (
        <>
            <div className="space-y-4">
                <h3 className="text-xl font-bold text-foreground">Fechamento Mensal (ARE)</h3>
                <p className="text-sm text-muted-foreground">
                    Finalize o período contábil para apurar o resultado (lucro/prejuízo) e transferi-lo para o Patrimônio Líquido.
                </p>

                {feedback && (
                    <div className={`mt-4 p-3 text-sm text-center rounded-lg ${feedback.type === 'error' ? 'text-destructive-foreground bg-destructive/80' : 'text-green-800 bg-green-100 dark:bg-green-900/50 dark:text-green-200'}`}>
                        {feedback.message}
                    </div>
                )}

                <div className="mt-4 space-y-3">
                    {periodsToDisplay.length > 0 ? periodsToDisplay.map(period => {
                        const isPastMonth = period.year < currentYear || (period.year === currentYear && period.month < currentMonth);
                        const isClosable = period.status === 'ABERTO';

                        let buttonTitle = '';
                        if (period.status === 'FECHADO') {
                            buttonTitle = 'Este mês já foi fechado.';
                        } else {
                            buttonTitle = 'Iniciar fechamento do mês';
                        }
                    
                        return (
                            <div key={period.id} className="flex items-center justify-between p-4 bg-secondary/30 dark:bg-dark-bg rounded-lg border border-border">
                                <div>
                                    <p className="font-semibold text-foreground">
                                        {new Date(period.year, period.month - 1).toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}
                                    </p>
                                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                        period.status === 'ABERTO' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                    }`}>
                                        {period.status}
                                    </span>
                                </div>
                                <button
                                    onClick={() => handlePrepareClosing(period)}
                                    disabled={!isClosable || !!isLoading}
                                    title={buttonTitle}
                                    className="bg-primary text-primary-foreground font-bold py-2 px-4 rounded-lg shadow-md disabled:bg-slate-400 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors flex items-center gap-2"
                                >
                                    {isLoading === period.id ? <><Icons.loader className="animate-spin" /> Processando...</> : <><Icons.bookOpen className="w-4 h-4"/> Fechar Mês</>}
                                </button>
                            </div>
                        )
                    }) : (
                        <div className="text-center py-8 text-muted-foreground">
                            Nenhum período com lançamentos encontrado.
                        </div>
                    )}
                </div>
            </div>

            {isModalOpen && closingSummary && (
                 <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-card text-card-foreground rounded-xl shadow-xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
                        <div className="p-6">
                             <h2 className="text-xl font-bold">Confirmar Fechamento do Período</h2>
                             <p className="text-sm text-muted-foreground mt-1">Você está prestes a apurar o resultado e fechar o mês de <span className="font-semibold">{new Date(closingSummary.year, closingSummary.month - 1).toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}</span>.</p>
                            
                            <div className="my-4 p-4 bg-secondary/50 rounded-lg space-y-2">
                                <div className="flex justify-between items-baseline">
                                    <span className="text-sm">Receitas do Período:</span>
                                    <span className="font-mono font-semibold text-green-600 dark:text-green-500">{closingSummary.totalRevenue.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span>
                                </div>
                                <div className="flex justify-between items-baseline">
                                    <span className="text-sm">Despesas do Período:</span>
                                    <span className="font-mono font-semibold text-red-600 dark:text-red-500">{closingSummary.totalExpense.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span>
                                </div>
                                <div className={`flex justify-between items-baseline pt-2 border-t border-border font-bold text-lg ${closingSummary.netResult >= 0 ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}>
                                    <span>Resultado Líquido:</span>
                                    <span className="font-mono">{closingSummary.netResult.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</span>
                                </div>
                            </div>

                             <div className="mt-4 p-3 bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 text-sm rounded-lg flex items-start gap-3">
                                <Icons.alertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5"/>
                                <div>
                                    <strong className="font-semibold">Esta ação é irreversível.</strong>
                                    <ul className="list-disc list-inside mt-1 text-xs">
                                        <li>Será gerado um lançamento para zerar as contas de resultado.</li>
                                        <li>O resultado será transferido para a conta "Lucros Acumulados".</li>
                                        <li>O período será bloqueado para novas transações ou edições.</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 bg-secondary/30 px-6 py-4 rounded-b-xl border-t border-border">
                            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80">
                                Cancelar
                            </button>
                            <button type="button" onClick={handleConfirmClosing} className="px-6 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 shadow-sm flex items-center gap-2">
                                <Icons.bookOpen className="w-4 h-4"/> Confirmar Fechamento
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};