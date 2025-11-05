import React, { useMemo, useCallback } from 'react';
import type { Entry, ChartAccount, User, DreLine, DateRange, ReportNode } from '../types';
import { generateFinancialReportPDF } from '../services/pdfGenerator';
import { Icons } from '../components/Icons';


interface ReportsProps {
    user: User;
    dateRange: DateRange;
    entriesForPeriod: Entry[];
    allEntriesToDate: Entry[];
    accounts: ChartAccount[];
}

// Helper to calculate the balance of a single analytic account
const getAnalyticAccountBalance = (accountId: string, entries: Entry[], accountMap: Map<string, ChartAccount>): number => {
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

// Recursive function to build the report tree and calculate balances (for Balance Sheet)
const buildReportTree = (
    accounts: ChartAccount[],
    entries: Entry[],
    rootParentId: string | null
): ReportNode[] => {
    const accountMap = new Map(accounts.map(acc => [acc.id, acc]));
    const nodeMap = new Map<string, ReportNode>();

    // Initialize all accounts as nodes
    accounts.forEach(acc => {
        nodeMap.set(acc.id, { ...acc, balance: 0, children: [] });
    });

    // Calculate balances for analytic accounts first
    accounts.forEach(acc => {
        if (acc.isAnalytic) {
            const node = nodeMap.get(acc.id)!;
            node.balance = getAnalyticAccountBalance(acc.id, entries, accountMap);
        }
    });

    // Bubble up balances from children to parents
    const reversedAccounts = [...accounts].sort((a,b) => (b.code.match(/\./g) || []).length - (a.code.match(/\./g) || []).length);
    reversedAccounts.forEach(acc => {
        if (acc.parentId) {
            const parentNode = nodeMap.get(acc.parentId);
            const childNode = nodeMap.get(acc.id);
            if (parentNode && childNode && !parentNode.children.some(c => c.id === childNode.id)) {
                 parentNode.balance += childNode.balance;
            }
        }
    });

    // Build the final tree structure
    const tree: ReportNode[] = [];
    accounts.forEach(acc => {
        const node = nodeMap.get(acc.id)!;
        if (acc.parentId === rootParentId) {
            tree.push(node);
        } else if (acc.parentId) {
            const parentNode = nodeMap.get(acc.parentId);
            if (parentNode && !parentNode.children.some(c => c.id === node.id)) {
                parentNode.children.push(node);
            }
        }
    });

    return tree;
};


// --- Component Definitions ---

const ReportNodeRow: React.FC<{ node: ReportNode; level: number }> = ({ node, level }) => {
    if (Math.abs(node.balance) < 0.01 && node.children.length === 0) {
        return null; // Don't render accounts with zero balance and no children
    }
    const isRoot = level === 0;
    const isTotal = !node.isAnalytic;

    return (
        <div 
            className={`flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800 
                ${isTotal ? 'font-semibold' : ''} 
                ${isRoot ? 'text-lg font-bold text-primary dark:text-dark-primary border-t-2 border-slate-300 dark:border-slate-600 mt-4' : ''}`}
        >
            <span 
                className={`text-left ${isRoot ? '' : 'text-light-text dark:text-dark-text'}`} 
                style={{ paddingLeft: `${level * 20}px` }}
            >
                {node.code} - {node.name}
            </span>
            <span className="font-mono text-right text-light-text dark:text-dark-text">
                {node.balance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
        </div>
    );
};

const BalanceSheetTree: React.FC<{ nodes: ReportNode[]; level?: number }> = ({ nodes, level = 0 }) => {
    return (
        <>
            {nodes.map(node => (
                <React.Fragment key={node.id}>
                    <ReportNodeRow node={node} level={level} />
                    {node.children && node.children.length > 0 && (
                        <BalanceSheetTree nodes={node.children.sort((a,b) => a.code.localeCompare(b.code))} level={level + 1} />
                    )}
                </React.Fragment>
            ))}
        </>
    );
};

const IncomeStatement: React.FC<{ data: DreLine[] }> = ({ data }) => {
    const formatCurrency = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    return (
        <div className="space-y-1">
            {data.map((line, index) => {
                 const valueColor = line.isTotal && line.value < 0 ? 'text-danger dark:text-dark-danger' : line.isTotal && line.value > 0 ? 'text-success dark:text-dark-success' : 'text-light-text dark:text-dark-text';
                return (
                    <div
                        key={index}
                        className={`flex justify-between py-1.5 
                            ${line.isTotal ? 'font-bold border-t border-light-border dark:border-dark-border pt-2' : ''}
                        `}
                    >
                        <span style={{ paddingLeft: `${line.level * 24}px` }} className="text-light-text dark:text-dark-text">
                            {line.isNegative ? `(-) ${line.label}` : line.label}
                        </span>
                        <span className={`font-mono ${valueColor}`}>
                            {formatCurrency(line.value)}
                        </span>
                    </div>
                );
            })}
        </div>
    );
};


export const Reports: React.FC<ReportsProps> = ({ user, dateRange, entriesForPeriod, allEntriesToDate, accounts }) => {
    
    const accountMap = useMemo(() => new Map(accounts.map(acc => [acc.id, acc])), [accounts]);

    const balanceSheetTree = useMemo(() => {
        const roots = accounts.filter(a => a.parentId === null && (a.type === 'ATIVO' || a.type === 'PASSIVO' || a.type === 'PL'));
        return roots.flatMap(root => buildReportTree(accounts, allEntriesToDate, root.id));
    }, [accounts, allEntriesToDate]);

    const incomeStatementData = useMemo<DreLine[]>(() => {
        const incomeStatementEntries = entriesForPeriod.filter(e => !e.transactionId.startsWith('closing-'));
        const lines: DreLine[] = [];

        const getCorrectedGroupBalance = (parentCode: string): number => {
            let total = 0;
            const relevantAccounts = accounts.filter(acc => acc.code.startsWith(parentCode) && acc.isAnalytic);

            for (const acc of relevantAccounts) {
                 const balance = getAnalyticAccountBalance(acc.id, incomeStatementEntries, accountMap);
                 // O helper agora retorna valores com o sinal correto para a DRE:
                 // Receitas: positivo
                 // Despesas: positivo
                 // Deduções (redutora da receita): negativo
                 // O balanço já tem o sinal correto para ser somado/subtraído
                 total += balance;
            }
            return total;
        }

        const receitaBruta = getCorrectedGroupBalance('4.1');
        lines.push({ label: 'Receita Operacional Bruta', value: receitaBruta, level: 0 });

        const deducoes = getCorrectedGroupBalance('4.4');
        lines.push({ label: 'Deduções da Receita Bruta', value: Math.abs(deducoes), level: 1, isNegative: true });

        const receitaLiquida = receitaBruta + deducoes; // deducoes é negativo
        lines.push({ label: '(=) Receita Operacional Líquida', value: receitaLiquida, level: 0, isTotal: true });
        
        const custos = getCorrectedGroupBalance('6');
        lines.push({ label: 'Custo dos Produtos/Serviços', value: custos, level: 1, isNegative: true });

        const lucroBruto = receitaLiquida - custos;
        lines.push({ label: '(=) Resultado Operacional Bruto (Lucro Bruto)', value: lucroBruto, level: 0, isTotal: true });

        const despesasVendas = getCorrectedGroupBalance('5.1');
        if (despesasVendas > 0) lines.push({ label: 'Despesas com Vendas', value: despesasVendas, level: 1, isNegative: true });

        const despesasAdmin = getCorrectedGroupBalance('5.2');
        if (despesasAdmin > 0) lines.push({ label: 'Despesas Gerais e Administrativas', value: despesasAdmin, level: 1, isNegative: true });

        const outrasReceitasOp = getCorrectedGroupBalance('4.3');
        if (outrasReceitasOp > 0) lines.push({ label: 'Outras Receitas Operacionais', value: outrasReceitasOp, level: 1 });
        
        const outrasDespesasOp = getCorrectedGroupBalance('5.5');
        if (outrasDespesasOp > 0) lines.push({ label: 'Outras Despesas Operacionais', value: outrasDespesasOp, level: 1, isNegative: true });

        const totalDespesasOp = despesasVendas + despesasAdmin + outrasDespesasOp;
        const resultadoOperacional = lucroBruto - totalDespesasOp + outrasReceitasOp;
        lines.push({ label: '(=) Resultado Operacional (EBIT)', value: resultadoOperacional, level: 0, isTotal: true });

        const receitasFinanceiras = getCorrectedGroupBalance('4.2');
        lines.push({ label: 'Receitas Financeiras', value: receitasFinanceiras, level: 1 });

        const despesasFinanceiras = getCorrectedGroupBalance('5.3');
        lines.push({ label: 'Despesas Financeiras', value: despesasFinanceiras, level: 1, isNegative: true });

        const resultadoFinanceiro = receitasFinanceiras - despesasFinanceiras;
        lines.push({ label: '(=) Resultado Financeiro', value: resultadoFinanceiro, level: 0, isTotal: true });
        
        const resultadoAntesImpostos = resultadoOperacional + resultadoFinanceiro;
        lines.push({ label: '(=) Resultado Antes dos Tributos', value: resultadoAntesImpostos, level: 0, isTotal: true });
        
        lines.push({ label: '(-) Provisão para IR e CSLL', value: 0, level: 1 });
        
        const resultadoLiquido = resultadoAntesImpostos;
        lines.push({ label: '(=) RESULTADO LÍQUIDO DO PERÍODO', value: resultadoLiquido, level: 0, isTotal: true });

        return lines.filter(l => l.isTotal || Math.abs(l.value) > 0.001);
    }, [accounts, entriesForPeriod, accountMap]);

    const handleGeneratePdf = useCallback(() => {
        const resultadoLiquido = incomeStatementData.find(l => l.label.includes('RESULTADO LÍQUIDO'))?.value ?? 0;
        
        const totalAtivo = balanceSheetTree.find(n => n.type === 'ATIVO')?.balance ?? 0;
        const totalPassivo = balanceSheetTree.find(n => n.type === 'PASSIVO')?.balance ?? 0;
        const totalPL = balanceSheetTree.find(n => n.type === 'PL')?.balance ?? 0;
        
        generateFinancialReportPDF({
            user,
            dateRange,
            balanceSheetTree,
            incomeStatementData,
            totals: {
                totalAtivo,
                totalPassivo,
                totalPL,
                resultadoLiquido
            }
        });
    }, [user, dateRange, balanceSheetTree, incomeStatementData]);

  return (
    <div className="space-y-8">
        <div className="flex flex-wrap gap-4 justify-between items-center">
            <div>
                <h2 className="text-2xl font-bold">Demonstrações Financeiras Pessoais</h2>
                <p className="text-muted-foreground">Relatórios dinâmicos baseados no período selecionado.</p>
            </div>
            <button
                onClick={handleGeneratePdf}
                className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold py-2 px-4 rounded-lg shadow-md flex items-center gap-2"
            >
                <Icons.download className="w-4 h-4" />
                Gerar PDF
            </button>
        </div>
    
        <div className="space-y-8">
            <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                <h3 className="text-xl font-bold text-foreground mb-4 border-b pb-2 border-border">
                    Balanço Patrimonial (BP)
                </h3>
                <BalanceSheetTree nodes={balanceSheetTree} />
            </div>
            
            <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                <h3 className="text-xl font-bold text-foreground mb-4 border-b pb-2 border-border">
                    Demonstração do Resultado do Exercício (DRE)
                </h3>
                <IncomeStatement data={incomeStatementData} />
            </div>
        </div>
    </div>
  );
};