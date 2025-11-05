import React, { useState, useEffect, useMemo } from 'react';
import KpiCard from '../components/KpiCard';
import { geminiService } from '../services/geminiService';
// FIX: Moved DateRange import from '../App' to '../types' to resolve module not found error.
import type { FinancialHealthScore, KPI, Entry, ChartAccount, SettingsConfig, HealthMetrics, DateRange } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, Line, CartesianGrid } from 'recharts';
import { Icons } from '../components/Icons';

// FIX: Defined DashboardProps interface to resolve 'Cannot find name' error.
interface DashboardProps {
    entriesForPeriod: Entry[];
    allEntriesToDate: Entry[];
    allEntries: Entry[];
    accounts: ChartAccount[];
    dateRange: DateRange;
    settings: SettingsConfig;
}

const getTotalForType = (type: ChartAccount['type'], accounts: ChartAccount[], entries: Entry[], accountMap: Map<string, ChartAccount>): number => {
    let total = 0;
    for (const entry of entries) {
        for (const item of entry.items) {
            const account = accountMap.get(item.accountId);
            if (account && account.type === type) {
                const isDebitNature = account.type === 'ATIVO' || account.type === 'DESPESA';
                // Inverte o efeito se for redutora
                const effect = (isDebitNature && !account.isReducer) || (!isDebitNature && account.isReducer) ? 1 : -1;
                const change = item.type === 'DEBIT' ? item.amount : -item.amount;
                total += change * effect;
            }
        }
    }
    return total;
};

const getTotalForParentCode = (parentCode: string, accounts: ChartAccount[], entries: Entry[], accountMap: Map<string, ChartAccount>): number => {
    let total = 0;
    const relevantAccounts = accounts.filter(acc => acc.code.startsWith(parentCode));

    for (const acc of relevantAccounts) {
        let accountBalance = 0;
        const isDebitNature = acc.type === 'ATIVO' || acc.type === 'DESPESA';
        const effect = (isDebitNature && !acc.isReducer) || (!isDebitNature && acc.isReducer) ? 1 : -1;

        for (const entry of entries) {
            for (const item of entry.items) {
                if (item.accountId === acc.id) {
                    const change = item.type === 'DEBIT' ? item.amount : -item.amount;
                    accountBalance += change * effect;
                }
            }
        }
        total += accountBalance;
    }
    return total;
};


export const Dashboard: React.FC<DashboardProps> = ({ entriesForPeriod, allEntriesToDate, allEntries, accounts, dateRange, settings }) => {
    const [scoreData, setScoreData] = useState<FinancialHealthScore | null>(null);
    const [summary, setSummary] = useState<string | null>(null);
    const [alerts, setAlerts] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    // FIX: Explicitly typed useMemo to ensure accountMap is Map<string, ChartAccount>, resolving multiple type errors.
    const accountMap = useMemo<Map<string, ChartAccount>>(() => new Map(accounts.map(acc => [acc.id, acc])), [accounts]);

    const kpis: KPI[] = useMemo(() => {
        const receitaPeriodo = getTotalForType('RECEITA', accounts, entriesForPeriod, accountMap);
        const despesaPeriodo = getTotalForType('DESPESA', accounts, entriesForPeriod, accountMap);
        const resultadoPeriodo = receitaPeriodo - despesaPeriodo;
        
        const ativoTotal = getTotalForType('ATIVO', accounts, allEntriesToDate, accountMap);
        const passivoTotal = getTotalForType('PASSIVO', accounts, allEntriesToDate, accountMap);
        const patrimonioLiquido = ativoTotal - passivoTotal;
        
        const duration = dateRange.end.getTime() - dateRange.start.getTime();
        const prevStart = new Date(dateRange.start.getTime() - duration - 1);
        const prevEnd = new Date(dateRange.start.getTime() - 1);
        
        const entriesForPreviousPeriod = allEntries.filter(e => {
            const entryDate = new Date(e.date + 'T00:00:00');
            return entryDate >= prevStart && entryDate <= prevEnd;
        });

        const receitaAnterior = getTotalForType('RECEITA', accounts, entriesForPreviousPeriod, accountMap);
        const despesaAnterior = getTotalForType('DESPESA', accounts, entriesForPreviousPeriod, accountMap);

        const calculateChange = (current: number, previous: number) => {
            if (previous === 0) return current > 0 ? '+∞%' : '0%';
            const change = ((current - previous) / Math.abs(previous)) * 100;
            return `${change > 0 ? '+' : ''}${change.toFixed(1)}%`;
        };
        
        const receitaChange = calculateChange(receitaPeriodo, receitaAnterior);
        const despesaChange = calculateChange(despesaPeriodo, despesaAnterior);
        
        return [
            { title: 'Patrimônio Líquido', value: patrimonioLiquido, description: 'Ativos - Passivos no fim do período' },
            { title: 'Receita do Período', value: receitaPeriodo, change: receitaChange, changeType: receitaPeriodo >= receitaAnterior ? 'increase' : 'decrease'},
            { title: 'Despesa do Período', value: despesaPeriodo, change: despesaChange, changeType: despesaPeriodo > despesaAnterior ? 'increase' : 'decrease'},
            { title: 'Resultado do Período', value: resultadoPeriodo, indicator: resultadoPeriodo >= 0 ? 'success' : 'danger' },
        ];
    }, [accounts, entriesForPeriod, allEntriesToDate, allEntries, dateRange, accountMap]);

    const allMetrics = useMemo<HealthMetrics>(() => {
        const prevPeriodEnd = new Date(dateRange.start.getTime() - 1);
        prevPeriodEnd.setHours(23, 59, 59, 999);
        
        const allEntriesToPrevDate = allEntries.filter(e => new Date(e.date + 'T00:00:00') <= prevPeriodEnd);

        const totalAssets = getTotalForType('ATIVO', accounts, allEntriesToDate, accountMap);
        const totalLiabilities = getTotalForType('PASSIVO', accounts, allEntriesToDate, accountMap);
        const netWorthEnd = totalAssets - totalLiabilities;
        const netWorthStart = getTotalForType('ATIVO', accounts, allEntriesToPrevDate, accountMap) - getTotalForType('PASSIVO', accounts, allEntriesToPrevDate, accountMap);

        const income = getTotalForType('RECEITA', accounts, entriesForPeriod, accountMap);
        const expenses = getTotalForType('DESPESA', accounts, entriesForPeriod, accountMap);

        const getExpensesByCategory = (entries: Entry[]) => {
            const expenseMap = new Map<string, { name: string, amount: number }>();
            const expenseAccounts = accounts.filter(a => a.type === 'DESPESA' && a.isAnalytic);

            for (const acc of expenseAccounts) {
                const parent = accountMap.get(acc.parentId || '');
                if (parent) {
                    const balance = getTotalForType('DESPESA', [acc], entries, accountMap);
                    if (balance > 0) {
                        const current = expenseMap.get(parent.id) || { name: parent.name, amount: 0 };
                        current.amount += balance;
                        expenseMap.set(parent.id, current);
                    }
                }
            }
            return expenseMap;
        };

        const currentExpensesByCategory = getExpensesByCategory(entriesForPeriod);
        
        const prevPeriodStart = new Date(dateRange.start.getFullYear(), dateRange.start.getMonth() - 1, 1);
        const prevEntries = allEntries.filter(e => {
             const d = new Date(e.date + 'T00:00:00');
             return d >= prevPeriodStart && d < dateRange.start;
        });
        const prevExpensesByCategory = getExpensesByCategory(prevEntries);

        const topExpenseChanges = Array.from(currentExpensesByCategory.keys()).map(parentId => {
            const current = currentExpensesByCategory.get(parentId)!;
            const prev = prevExpensesByCategory.get(parentId);
            const prevAmount = prev ? prev.amount : 0;
            const change = prevAmount > 0 ? ((current.amount - prevAmount) / prevAmount) * 100 : (current.amount > 0 ? Infinity : 0);
            return { name: current.name, change, amount: current.amount };
        }).sort((a, b) => b.change - a.change).slice(0, 3);
        
        const debtReduction = entriesForPeriod
            .flatMap(e => e.items)
            .filter(item => {
                const acc = accountMap.get(item.accountId);
                return item.type === 'DEBIT' && acc?.type === 'PASSIVO' && acc.code.startsWith('2.2');
            })
            .reduce((sum, item) => sum + item.amount, 0);

        const liquidAssets = getTotalForParentCode('1.1.1', accounts, allEntriesToDate, accountMap) + getTotalForParentCode('1.1.2', accounts, allEntriesToDate, accountMap);
        const creditCardBalance = getTotalForParentCode('2.1.3', accounts, allEntriesToDate, accountMap);

        let totalMonthlyExpenses = 0;
        let monthsWithExpenses = 0;
        const now = new Date();
        for (let i = 0; i < 6; i++) {
            const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
            const entriesForMonth = allEntries.filter(e => {
                const d = new Date(e.date + 'T00:00:00');
                return d >= monthStart && d <= monthEnd;
            });
            const monthExpenses = getTotalForType('DESPESA', accounts, entriesForMonth, accountMap);
            if (monthExpenses > 0) {
                totalMonthlyExpenses += monthExpenses;
                monthsWithExpenses++;
            }
        }
        const averageMonthlyExpenses = monthsWithExpenses > 0 ? totalMonthlyExpenses / monthsWithExpenses : expenses > 0 ? expenses : 0;
        
        return {
            month: dateRange.start.toLocaleString('pt-BR', { month: 'long', year: 'numeric' }),
            netWorthEnd,
            netWorthStart,
            income,
            expenses,
            topExpenseChanges,
            debtReduction,
            totalAssets,
            totalLiabilities,
            liquidAssets,
            averageMonthlyExpenses,
            creditCardBalance: Math.abs(creditCardBalance),
        };
    }, [dateRange, allEntries, allEntriesToDate, entriesForPeriod, accounts, accountMap]);
    
     const cashFlowData = useMemo(() => {
        const data: { [key: string]: { name: string; Receitas: number; Despesas: number; Resultado: number } } = {};
        const now = new Date();

        for (let i = 5; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthName = date.toLocaleString('pt-BR', { month: 'short' });
            const year = date.getFullYear().toString().slice(-2);
            const key = `${date.getFullYear()}-${date.getMonth()}`;
            data[key] = { name: `${monthName}/${year}`, Receitas: 0, Despesas: 0, Resultado: 0 };
        }

        for (const entry of allEntries) {
            const entryDate = new Date(entry.date + 'T00:00:00');
            const key = `${entryDate.getFullYear()}-${entryDate.getMonth()}`;

            if (data[key]) {
                if (entry.items.some(i => accountMap.get(i.accountId)?.type === 'RECEITA')) {
                    data[key].Receitas += getTotalForType('RECEITA', accounts, [entry], accountMap);
                }
                if (entry.items.some(i => accountMap.get(i.accountId)?.type === 'DESPESA')) {
                    data[key].Despesas += getTotalForType('DESPESA', accounts, [entry], accountMap);
                }
            }
        }
        
        return Object.values(data).map(monthData => ({
            ...monthData,
            Resultado: monthData.Receitas - monthData.Despesas,
        }));

    }, [allEntries, accounts, accountMap]);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [score, summaryHtml, aiAlerts] = await Promise.all([
                    geminiService.getFinancialHealthScore(allMetrics),
                    geminiService.generateDynamicExecutiveSummary(allMetrics),
                    geminiService.getAiAlerts(allMetrics),
                ]);
                setScoreData(score);
                setSummary(summaryHtml);
                setAlerts(aiAlerts);
            } catch (error) {
                console.error("Failed to fetch dashboard AI data:", error);
                setSummary('<p class="text-destructive dark:text-dark-danger">Erro ao carregar a análise executiva.</p>');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [allMetrics]);

    const renderSkeleton = (className: string) => <div className={`bg-slate-200 dark:bg-slate-700 rounded-md animate-pulse ${className}`}></div>;
    
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {kpis.map(kpi => <KpiCard key={kpi.title} kpi={kpi} settings={settings} />)}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                     <div className="bg-card p-6 rounded-xl shadow-sm border border-border min-h-[230px]">
                         {loading ? (
                            <>
                                {renderSkeleton('h-6 w-1/3 mb-4')}
                                {renderSkeleton('h-4 w-full mb-2')}
                                {renderSkeleton('h-4 w-full mb-2')}
                                {renderSkeleton('h-4 w-3/4')}
                            </>
                         ) : summary ? (
                             <div className="prose dark:prose-invert max-w-none prose-h3:mt-0" dangerouslySetInnerHTML={{ __html: summary }} />
                         ) : (
                             <p>Não foi possível carregar o resumo executivo.</p>
                         )}
                     </div>

                    <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                        <h3 className="font-semibold text-foreground mb-4">Fluxo de Caixa (Últimos 6 Meses)</h3>
                        <ResponsiveContainer width="100%" height={250}>
                             <BarChart data={cashFlowData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2}/>
                                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(value) => `R$${Number(value)/1000}k`}/>
                                <Tooltip formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)} cursor={{fill: 'hsl(var(--accent))'}} contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}/>
                                <Legend wrapperStyle={{fontSize: "12px"}}/>
                                <Bar dataKey="Receitas" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} name="Receitas" />
                                <Bar dataKey="Despesas" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Despesas" />
                                <Line type="monotone" dataKey="Resultado" stroke="hsl(var(--warning))" strokeWidth={2} name="Resultado" dot={{ r: 4 }} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="space-y-8">
                    <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                        <h3 className="font-semibold text-foreground mb-4 text-center">Saúde Financeira (IA)</h3>
                        {loading ? renderSkeleton('w-40 h-40 mx-auto rounded-full') : scoreData ? (
                            <>
                                <p className="text-center text-3xl font-bold">{scoreData.score}<span className="text-base font-normal text-muted-foreground">/100</span></p>
                                <p className="text-center mt-2 text-sm text-muted-foreground">{scoreData.summary}</p>
                            </>
                        ) : (
                            <p>Não foi possível carregar a pontuação.</p>
                        )}
                    </div>

                    <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                        <h3 className="font-semibold text-foreground mb-4">Alertas e Oportunidades (IA)</h3>
                         <ul className="space-y-3">
                            {loading ? (
                                <>
                                    <li className="flex items-start gap-3">{renderSkeleton('w-6 h-6 rounded-full flex-shrink-0')} {renderSkeleton('h-4 w-full')}</li>
                                    <li className="flex items-start gap-3">{renderSkeleton('w-6 h-6 rounded-full flex-shrink-0')} {renderSkeleton('h-4 w-full')}</li>
                                    <li className="flex items-start gap-3">{renderSkeleton('w-6 h-6 rounded-full flex-shrink-0')} {renderSkeleton('h-4 w-4/5')}</li>
                                </>
                            ) : alerts.length > 0 ? (
                                alerts.map((alert, index) => (
                                    <li key={index} className="flex items-start gap-3 text-sm">
                                        <Icons.alertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                                        <span className="text-muted-foreground">{alert}</span>
                                    </li>
                                ))
                            ) : (
                                <p className="text-sm text-muted-foreground">Nenhum alerta no momento.</p>
                            )}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};
