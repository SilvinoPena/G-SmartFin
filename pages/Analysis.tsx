import React, { useMemo, useState, useCallback } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Legend, Line, CartesianGrid } from 'recharts';
import KpiCard from '../components/KpiCard';
import type { KPI, Entry, ChartAccount, SettingsConfig } from '../types';
import { BarChart2, PieChart as PieChartIcon, ArrowRightLeft, Scale } from 'lucide-react';


interface AnalysisProps {
    entriesForPeriod: Entry[];
    allEntriesToDate: Entry[];
    allEntries: Entry[];
    accounts: ChartAccount[];
    settings: SettingsConfig;
}


const getAccountBalance = (accountId: string, entries: Entry[], accountMap: Map<string, ChartAccount>): number => {
    let balance = 0;
    const account = accountMap.get(accountId);
    if (!account) return 0;
    
    const isDebitNature = account.type === 'ATIVO' || account.type === 'DESPESA';
    // Inverte o efeito se for redutora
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

const getTotalForType = (type: ChartAccount['type'], accounts: ChartAccount[], entries: Entry[], accountMap: Map<string, ChartAccount>): number => {
    let total = 0;
    for (const entry of entries) {
        for (const item of entry.items) {
            const account = accountMap.get(item.accountId);
            if (account && account.type === type) {
                const isDebitNature = account.type === 'ATIVO' || account.type === 'DESPESA';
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
        total += getAccountBalance(acc.id, entries, accountMap);
    }
    return total;
};

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-card p-3 rounded-lg shadow-lg border border-border">
                <p className="font-bold text-foreground">{label}</p>
                <ul className="mt-1">
                    {payload.filter((p: any) => p.value > 0).map((p: any, index: number) => (
                         <li key={index} style={{ color: p.color }}>
                             <span className="text-sm">{`${p.name}: ${p.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`}</span>
                         </li>
                    ))}
                </ul>
            </div>
        );
    }
    return null;
};

const COLORS = ["#3b82f6", "#10b981", "#f97316", "#8b5cf6", "#ec4899", "#06b6d4", "#f59e0b", "#6366f1", "#d946ef"];

const DrilldownPieChart: React.FC<{
    title: string;
    data: { name: string; value: number; id: string, isAnalytic: boolean }[];
    path: ChartAccount[];
    rootName: string;
    onSliceClick: (data: any) => void;
    onNavClick: (index: number) => void;
    onRootClick: () => void;
}> = ({ title, data, path, rootName, onSliceClick, onNavClick, onRootClick }) => {

    const renderBreadcrumbs = () => (
        <div className="flex items-center text-sm text-muted-foreground mb-2 flex-wrap h-5 overflow-hidden">
            {path.length > 0 && (
                <>
                    <button onClick={onRootClick} className="hover:underline font-semibold">{rootName}</button>
                    {path.map((p, index) => (
                        <React.Fragment key={p.id}>
                            <span className="mx-2">/</span>
                            <button onClick={() => onNavClick(index + 1)} className="hover:underline truncate">{p.name}</button>
                        </React.Fragment>
                    ))}
                </>
            )}
        </div>
    );

    const handleMouseEnter = (data: any, index: number, e: React.MouseEvent) => {
        if (!data.isAnalytic) {
            (e.target as SVGPathElement).style.cursor = 'pointer';
            (e.target as SVGPathElement).style.opacity = '0.8';
        }
    };

    const handleMouseLeave = (data: any, index: number, e: React.MouseEvent) => {
        (e.target as SVGPathElement).style.cursor = 'default';
        (e.target as SVGPathElement).style.opacity = '1';
    };

    return (
        <div>
            <h3 className="font-semibold text-foreground">{title}</h3>
            {renderBreadcrumbs()}
            <div style={{ height: 300 }}>
             {data.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie 
                            data={data} 
                            dataKey="value" 
                            nameKey="name" 
                            cx="50%" 
                            cy="50%" 
                            outerRadius={100} 
                            labelLine={false} 
                            label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                            onClick={onSliceClick}
                            onMouseEnter={handleMouseEnter}
                            onMouseLeave={handleMouseLeave}
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip 
                            formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                            contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                        />
                        <Legend wrapperStyle={{fontSize: "12px"}}/>
                    </PieChart>
                </ResponsiveContainer>
             ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                    Nenhum dado para exibir neste nível.
                </div>
             )}
            </div>
        </div>
    );
};


export const Analysis: React.FC<AnalysisProps> = ({ entriesForPeriod, allEntriesToDate, allEntries, accounts, settings }) => {
    const accountMap = useMemo(() => new Map(accounts.map(acc => [acc.id, acc])), [accounts]);
    const [assetPath, setAssetPath] = useState<ChartAccount[]>([]);
    const [liabilityPath, setLiabilityPath] = useState<ChartAccount[]>([]);
    const [categoryFlowPath, setCategoryFlowPath] = useState<ChartAccount[]>([]);

    const kpis: KPI[] = useMemo(() => {
        const ativoCirculante = getTotalForParentCode('1.1', accounts, allEntriesToDate, accountMap);
        const passivoCirculante = getTotalForParentCode('2.1', accounts, allEntriesToDate, accountMap);
        const passivoTotal = getTotalForType('PASSIVO', accounts, allEntriesToDate, accountMap);
        const ativoTotal = getTotalForType('ATIVO', accounts, allEntriesToDate, accountMap);
        const patrimonioLiquido = ativoTotal - passivoTotal;
        
        const receitaTotalPeriodo = getTotalForType('RECEITA', accounts, entriesForPeriod, accountMap);
        const despesaTotalPeriodo = getTotalForType('DESPESA', accounts, entriesForPeriod, accountMap);
        const resultadoLiquidoPeriodo = receitaTotalPeriodo - despesaTotalPeriodo;

        const liquidezCorrente = passivoCirculante > 0 ? (ativoCirculante / passivoCirculante) : Infinity;
        const endividamento = ativoTotal > 0 ? (passivoTotal / ativoTotal) * 100 : 0;
        const roe = patrimonioLiquido > 0 ? (resultadoLiquidoPeriodo / patrimonioLiquido) * 100 : 0;
        const margemLiquida = receitaTotalPeriodo > 0 ? (resultadoLiquidoPeriodo / receitaTotalPeriodo) * 100 : 0;
        const custoDeVida = receitaTotalPeriodo > 0 ? (despesaTotalPeriodo / receitaTotalPeriodo) * 100 : 0;
        const giroDoAtivo = ativoTotal > 0 ? (receitaTotalPeriodo / ativoTotal) * 100 : 0;

        return [
            { title: 'Liquidez Corrente', value: isFinite(liquidezCorrente) ? liquidezCorrente.toFixed(2) : 'N/A', description: 'Ativo Circ. / Passivo Circ.', indicator: liquidezCorrente >= 1.5 ? 'success' : liquidezCorrente >= 1 ? 'warning' : 'danger' },
            { title: 'Endividamento Total', value: isFinite(endividamento) ? `${endividamento.toFixed(1)}%` : 'N/A', description: 'Passivo Total / Ativo Total', indicator: endividamento < 40 ? 'success' : endividamento < 60 ? 'warning' : 'danger' },
            { title: 'ROE Pessoal (Período)', value: `${roe.toFixed(1)}%`, description: 'Resultado Líq. / Patrimônio Líq.', indicator: roe > 1 ? 'success' : roe > 0 ? 'warning' : 'danger' },
            { title: 'Margem Líquida (Período)', value: `${margemLiquida.toFixed(1)}%`, description: 'Resultado / Receita', indicator: margemLiquida > 20 ? 'success' : margemLiquida > 10 ? 'warning' : 'danger' },
            { title: 'Custo de Vida (Período)', value: `${custoDeVida.toFixed(1)}%`, description: 'Despesa Total / Receita', indicator: custoDeVida < 70 ? 'success' : custoDeVida < 90 ? 'warning' : 'danger' },
            { title: 'Giro do Ativo (Período)', value: `${giroDoAtivo.toFixed(2)}%`, description: 'Receita / Ativo Total' },
        ];
    }, [accounts, entriesForPeriod, allEntriesToDate, accountMap]);
    
    const rootAsset = useMemo(() => accounts.find(acc => acc.code === '1'), [accounts]);
    const rootLiability = useMemo(() => accounts.find(acc => acc.code === '2'), [accounts]);

    const getCompositionData = useCallback((rootNode: ChartAccount | undefined, path: ChartAccount[]) => {
        if (!rootNode) return [];

        const currentParentId = path.length > 0 ? path[path.length - 1].id : rootNode.id;

        const children = accounts.filter(acc => acc.parentId === currentParentId);

        return children.map(child => {
            const balance = getTotalForParentCode(child.code, accounts, allEntriesToDate, accountMap);
            return {
                id: child.id,
                name: child.name,
                value: Math.abs(balance),
                isAnalytic: child.isAnalytic,
            };
        }).filter(item => item.value > 0.01);
    }, [accounts, allEntriesToDate, accountMap]);

    const assetCompositionData = useMemo(() => getCompositionData(rootAsset, assetPath), [rootAsset, assetPath, getCompositionData]);
    const liabilityCompositionData = useMemo(() => getCompositionData(rootLiability, liabilityPath), [rootLiability, liabilityPath, getCompositionData]);
    
    const handleAssetSliceClick = useCallback((data: any) => {
        if (data.payload.isAnalytic === false) {
            const nextAccount = accounts.find(acc => acc.id === data.payload.id);
            if (nextAccount) {
                setAssetPath(prev => [...prev, nextAccount]);
            }
        }
    }, [accounts]);

    const handleLiabilitySliceClick = useCallback((data: any) => {
        if (data.payload.isAnalytic === false) {
            const nextAccount = accounts.find(acc => acc.id === data.payload.id);
            if (nextAccount) {
                setLiabilityPath(prev => [...prev, nextAccount]);
            }
        }
    }, [accounts]);
    
    const handleAssetNavClick = useCallback((index: number) => setAssetPath(prev => prev.slice(0, index)), []);
    const handleLiabilityNavClick = useCallback((index: number) => setLiabilityPath(prev => prev.slice(0, index)), []);

    const patrimonialStructureData = useMemo(() => {
        const totalAtivo = getTotalForType('ATIVO', accounts, allEntriesToDate, accountMap);
        const ativoCirculante = getTotalForParentCode('1.1', accounts, allEntriesToDate, accountMap);
        const ativoNaoCirculante = totalAtivo - ativoCirculante;
        
        const passivoCirculante = getTotalForParentCode('2.1', accounts, allEntriesToDate, accountMap);
        const passivoNaoCirculante = getTotalForParentCode('2.2', accounts, allEntriesToDate, accountMap);
        const patrimonioLiquido = getTotalForType('PL', accounts, allEntriesToDate, accountMap);
        const totalOrigens = passivoCirculante + passivoNaoCirculante + patrimonioLiquido;
        
        if (totalAtivo < 0.01 && totalOrigens < 0.01) {
            return [];
        }

        return [
            {
                name: 'Aplicações (Ativos)',
                'Ativo Circulante': ativoCirculante,
                'Ativo Não Circulante': ativoNaoCirculante,
            },
            {
                name: 'Origens (Passivo + PL)',
                'Passivo Circulante': passivoCirculante,
                'Passivo Não Circulante': passivoNaoCirculante,
                'Patrimônio Líquido': patrimonioLiquido,
            }
        ];
    }, [accounts, allEntriesToDate, accountMap]);


    const evolutionData = useMemo(() => {
        const data: { [key: string]: any } = {};
        const now = new Date();

        for (let i = 5; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthName = date.toLocaleString('pt-BR', { month: 'short' });
            const year = date.getFullYear().toString().slice(-2);
            const key = `${date.getFullYear()}-${date.getMonth()}`;
            data[key] = { name: `${monthName}/${year}`, Receitas: 0, Despesas: 0 };
        }

        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        const relevantEntries = allEntries.filter(e => new Date(e.date + 'T00:00:00') >= sixMonthsAgo);

        for (const entry of relevantEntries) {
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

    const getCategoryFlowData = useCallback((path: ChartAccount[]) => {
        const currentParent = path.length > 0 ? path[path.length - 1] : null;

        if (currentParent) {
            // Drill-down view: Get direct children of the current parent
            const children = accounts.filter(acc => acc.parentId === currentParent.id);

            return children.map(child => {
                let totalReceita = 0;
                let totalDespesa = 0;
                
                const descendantAnalyticAccounts = accounts.filter(acc => acc.code.startsWith(child.code) && acc.isAnalytic);
                for (const analyticAcc of descendantAnalyticAccounts) {
                    const balance = getAccountBalance(analyticAcc.id, entriesForPeriod, accountMap);
                    // FIX: Correctly classify revenue/expense and their reducers to avoid type errors and logical flaws.
                    if (analyticAcc.type === 'RECEITA') {
                        if (analyticAcc.isReducer) {
                            totalDespesa += Math.abs(balance);
                        } else {
                            totalReceita += balance;
                        }
                    } else if (analyticAcc.type === 'DESPESA') {
                        if (analyticAcc.isReducer) {
                             totalReceita += Math.abs(balance);
                        } else {
                            totalDespesa += balance;
                        }
                    }
                }
                
                return {
                    id: child.id,
                    name: child.name,
                    Receita: totalReceita,
                    Despesa: totalDespesa,
                    isAnalytic: child.isAnalytic,
                };
            }).filter(d => d.Receita > 0.01 || d.Despesa > 0.01);

        } else {
            // Top-level view: Show a more granular level by default
            const categoryTotals: { [key: string]: { name: string; Receita: number; Despesa: number; isAnalytic: boolean } } = {};
            const analyticAccountToGroupMap = new Map<string, ChartAccount>();

            accounts.forEach(account => {
                if (account.isAnalytic && (account.type === 'RECEITA' || account.type === 'DESPESA')) {
                    let current = account;
                    let parent = accountMap.get(current.parentId || '');

                    // Walk up the tree until the grandparent is a root ('4' or '5')
                    while (parent && parent.parentId && parent.parentId !== '4' && parent.parentId !== '5') {
                        current = parent;
                        parent = accountMap.get(parent.parentId || '');
                    }
                    
                    if (current) {
                         analyticAccountToGroupMap.set(account.id, current);
                    }
                }
            });

            for (const entry of entriesForPeriod) {
                for (const item of entry.items) {
                    const account = accountMap.get(item.accountId);
                    if (account && account.isAnalytic) {
                        const group = analyticAccountToGroupMap.get(account.id);
                        if (group) {
                            if (!categoryTotals[group.id]) {
                                categoryTotals[group.id] = { name: group.name, Receita: 0, Despesa: 0, isAnalytic: group.isAnalytic };
                            }
                            const balance = getAccountBalance(account.id, [entry], accountMap);
                            // FIX: Correctly classify revenue/expense and their reducers to avoid type errors and logical flaws.
                            if (account.type === 'RECEITA') {
                                if (account.isReducer) {
                                    categoryTotals[group.id].Despesa += Math.abs(balance);
                                } else {
                                    categoryTotals[group.id].Receita += balance;
                                }
                            } else if (account.type === 'DESPESA') {
                                if (account.isReducer) {
                                    categoryTotals[group.id].Receita += Math.abs(balance);
                                } else {
                                    categoryTotals[group.id].Despesa += balance;
                                }
                            }
                        }
                    }
                }
            }
            return Object.entries(categoryTotals).map(([id, data]) => ({ id, ...data })).filter(d => d.Receita > 0.01 || d.Despesa > 0.01);
        }
    }, [entriesForPeriod, accounts, accountMap]);
    
    const categoryFlowData = useMemo(() => getCategoryFlowData(categoryFlowPath), [categoryFlowPath, getCategoryFlowData]);

    const handleCategoryFlowClick = useCallback((data: any) => {
        if (data && data.activePayload && data.activePayload.length > 0) {
            const payload = data.activePayload[0].payload;
            if (payload.isAnalytic === false) {
                const nextAccount = accounts.find(acc => acc.id === payload.id);
                if (nextAccount) {
                    setCategoryFlowPath(prev => [...prev, nextAccount]);
                }
            }
        }
    }, [accounts]);

    const handleCategoryFlowNavClick = useCallback((index?: number) => {
        if (index === undefined) {
            setCategoryFlowPath([]);
        } else {
            setCategoryFlowPath(prev => prev.slice(0, index));
        }
    }, []);


    const renderEmptyState = (icon: React.ReactElement, title: string, description: string) => (
        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            {icon}
            <p className="font-semibold mt-2">{title}</p>
            <p className="text-sm">{description}</p>
        </div>
    );

    return (
        <div className="space-y-8">
             <div className="text-center">
                <h2 className="text-2xl font-bold">Dashboard de Análises (KPIs)</h2>
                <p className="text-muted-foreground">Análise aprofundada da sua saúde financeira.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {kpis.map(kpi => <KpiCard key={kpi.title} kpi={kpi} settings={settings} />)}
            </div>

             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
                <div className="bg-card p-5 rounded-xl shadow-sm border border-border min-h-[350px]">
                    {rootAsset ? (
                        <DrilldownPieChart
                            title="Composição de Ativos"
                            data={assetCompositionData}
                            path={assetPath}
                            rootName={rootAsset.name}
                            onSliceClick={handleAssetSliceClick}
                            onNavClick={handleAssetNavClick}
                            onRootClick={() => setAssetPath([])}
                        />
                    ) : (
                        renderEmptyState(<PieChartIcon size={48} className="text-slate-300 dark:text-slate-600"/>, "Sem Dados de Ativos", "Adicione transações de compra de ativos ou depósitos para ver este gráfico.")
                    )}
                </div>
                 <div className="bg-card p-5 rounded-xl shadow-sm border border-border min-h-[350px]">
                    {rootLiability ? (
                        <DrilldownPieChart
                            title="Composição do Passivo"
                            data={liabilityCompositionData}
                            path={liabilityPath}
                            rootName={rootLiability.name}
                            onSliceClick={handleLiabilitySliceClick}
                            onNavClick={handleLiabilityNavClick}
                            onRootClick={() => setLiabilityPath([])}
                        />
                    ) : (
                        renderEmptyState(<PieChartIcon size={48} className="text-slate-300 dark:text-slate-600"/>, "Sem Dados de Passivos", "Adicione transações de empréstimos ou faturas de cartão para ver este gráfico.")
                    )}
                </div>
                 <div className="lg:col-span-2 bg-card p-5 rounded-xl shadow-sm border border-border min-h-[400px]">
                    <h3 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                        <Scale size={18} />
                        Balanço Patrimonial Visual
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                        Uma representação visual da equação contábil: Ativos = Passivos + Patrimônio Líquido.
                    </p>
                     {patrimonialStructureData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={patrimonialStructureData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }} barGap={50}>
                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(value) => `R$${Number(value)/1000}k`}/>
                                <Tooltip formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)} cursor={{fill: 'hsl(var(--accent))'}} contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                                <Legend wrapperStyle={{fontSize: "12px"}}/>
                                
                                <Bar dataKey="Ativo Circulante" stackId="ativos" fill="#60a5fa" name="Ativo Circulante" />
                                <Bar dataKey="Ativo Não Circulante" stackId="ativos" fill="#3b82f6" name="Ativo Não Circulante" />
                                
                                <Bar dataKey="Passivo Circulante" stackId="passivos" fill="#f87171" name="Passivo Circulante" />
                                <Bar dataKey="Passivo Não Circulante" stackId="passivos" fill="#ef4444" name="Passivo Não Circulante" />
                                <Bar dataKey="Patrimônio Líquido" stackId="passivos" fill="#22c55e" name="Patrimônio Líquido" />
                            </BarChart>
                        </ResponsiveContainer>
                     ) : (
                         renderEmptyState(<Scale size={48} className="text-slate-300 dark:text-slate-600"/>, "Sem Dados Estruturais", "Adicione ativos e passivos para analisar a estrutura patrimonial.")
                     )}
                </div>
                 <div className="lg:col-span-2 bg-card p-5 rounded-xl shadow-sm border border-border min-h-[350px]">
                    <h3 className="font-semibold text-foreground mb-4">Evolução Financeira (Últimos 6 Meses)</h3>
                    {evolutionData.some(d => d.Receitas > 0 || d.Despesas > 0) ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={evolutionData}>
                               <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                               <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                               <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(value) => `R$${Number(value)/1000}k`}/>
                               <Tooltip 
                                    formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                                    cursor={{fill: 'hsl(var(--accent))'}} 
                                    contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                                />
                               <Legend wrapperStyle={{fontSize: "12px"}}/>
                               <Bar dataKey="Receitas" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} name="Receitas"/>
                               <Bar dataKey="Despesas" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Despesas" />
                               <Line type="monotone" dataKey="Resultado" stroke="hsl(var(--warning))" strokeWidth={2} name="Resultado" dot={{ r: 4 }} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        renderEmptyState(<BarChart2 size={48} className="text-slate-300 dark:text-slate-600"/>, "Sem Dados Históricos", "Adicione receitas e despesas para ver a evolução mensal.")
                    )}
                </div>
                 <div className="lg:col-span-2 bg-card p-5 rounded-xl shadow-sm border border-border min-h-[450px]">
                    <h3 className="font-semibold text-foreground mb-0">
                        Fluxo de Caixa por Categoria (Período)
                    </h3>
                    <div className="flex items-center text-sm text-muted-foreground mb-2 flex-wrap h-5 overflow-hidden">
                        <button onClick={() => handleCategoryFlowNavClick()} className="hover:underline font-semibold">Categorias</button>
                        {categoryFlowPath.map((p, index) => (
                            <React.Fragment key={p.id}>
                                <span className="mx-2">/</span>
                                <button onClick={() => handleCategoryFlowNavClick(index + 1)} className="hover:underline truncate">{p.name}</button>
                            </React.Fragment>
                        ))}
                    </div>

                     {categoryFlowData.length > 0 ? (
                         <ResponsiveContainer width="100%" height={400}>
                             <BarChart 
                                data={categoryFlowData} 
                                margin={{ top: 5, right: 30, left: 20, bottom: 80 }}
                                onClick={handleCategoryFlowClick}
                             >
                                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                <XAxis 
                                    type="category" 
                                    dataKey="name" 
                                    stroke="hsl(var(--muted-foreground))" 
                                    fontSize={12} 
                                    interval={0} 
                                    angle={-45} 
                                    textAnchor="end"
                                    height={70}
                                />
                                <YAxis 
                                    type="number" 
                                    stroke="hsl(var(--muted-foreground))" 
                                    fontSize={12} 
                                    tickFormatter={(value) => `R$${Number(value)/1000}k`} 
                                />
                                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--accent))' }} />
                                <Legend wrapperStyle={{ fontSize: "12px" }} verticalAlign="top" />
                                <Bar dataKey="Receita" fill="hsl(var(--success))" name="Receita" radius={[4, 4, 0, 0]} barSize={20} style={{cursor: 'pointer'}} />
                                <Bar dataKey="Despesa" fill="hsl(var(--destructive))" name="Despesa" radius={[4, 4, 0, 0]} barSize={20} style={{cursor: 'pointer'}} />
                             </BarChart>
                         </ResponsiveContainer>
                     ) : (
                         renderEmptyState(<ArrowRightLeft size={48} className="text-slate-300 dark:text-slate-600" />, "Sem Dados no Período", "Não há receitas ou despesas nas categorias para o período selecionado ou nível detalhado.")
                     )}
                </div>
            </div>
        </div>
    );
};
