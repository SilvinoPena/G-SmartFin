import React, { useState, useMemo, useRef } from 'react';
import type { Transaction, Entry, ChartAccount } from '../types';
import { TransactionModal } from '../components/TransactionModal';
import { ImportReviewModal } from '../components/ImportReviewModal';
import { Icons } from '../components/Icons';

interface TransactionsProps {
    transactions: Transaction[]; // Filtered transactions for display
    allTransactions: Transaction[]; // All transactions for export
    allEntries: Entry[]; // All entries for export
    onSaveTransaction: (transaction: Transaction, entries: Entry[]) => void;
    onImportData: (data: { transactions: Transaction[], entries: Entry[] }) => void;
    accounts: ChartAccount[];
    isPeriodLocked: (dateString: string) => boolean;
}

export const Transactions: React.FC<TransactionsProps> = ({ 
    transactions, 
    allTransactions,
    allEntries,
    onSaveTransaction, 
    onImportData,
    accounts,
    isPeriodLocked,
}) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [transactionToEdit, setTransactionToEdit] = useState<Transaction | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [dataToImport, setDataToImport] = useState<{ transactions: Transaction[], entries: Entry[] } | null>(null);
    
    const displayedTransactions = useMemo(() => {
        if (!searchQuery) {
            return transactions;
        }

        const lowercasedQuery = searchQuery.toLowerCase();

        return transactions.filter(t => {
            const formattedDate = new Date(t.date + 'T00:00:00').toLocaleDateString('pt-BR');
            const formattedAmount = t.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

            return (
                t.description.toLowerCase().includes(lowercasedQuery) ||
                (t.category || 'Lançamento Múltiplo').toLowerCase().includes(lowercasedQuery) ||
                formattedDate.includes(lowercasedQuery) ||
                formattedAmount.toLowerCase().includes(lowercasedQuery) ||
                t.amount.toString().includes(lowercasedQuery)
            );
        });
    }, [transactions, searchQuery]);


    const handleExport = () => {
        try {
            const dataToExport = {
                type: 'g-finwise-data',
                version: '1.0',
                transactions: allTransactions,
                entries: allEntries,
            };
            const jsonString = JSON.stringify(dataToExport, null, 2);
            const blob = new Blob([jsonString], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const date = new Date().toISOString().split('T')[0];
            link.download = `g-finwise_export_${date}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Erro ao exportar dados:", error);
            alert("Ocorreu um erro ao exportar os dados.");
        }
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result;
                if (typeof text !== 'string') {
                    throw new Error("Falha ao ler o arquivo.");
                }
                const importedData = JSON.parse(text);

                if (importedData?.type !== 'g-finwise-data' || !Array.isArray(importedData.transactions) || !Array.isArray(importedData.entries)) {
                    throw new Error("Arquivo inválido ou incompatível. Selecione um arquivo de dados (transações e lançamentos) exportado do G-FinWise.");
                }

                setDataToImport(importedData);
                setIsReviewModalOpen(true);
            } catch (error) {
                console.error("Erro ao importar dados:", error);
                alert(`Ocorreu um erro ao processar o arquivo de importação: ${error instanceof Error ? error.message : 'Arquivo JSON inválido'}`);
            } finally {
                if (event.target) event.target.value = '';
            }
        };
        reader.onerror = () => {
             alert("Erro ao ler o arquivo.");
             if (event.target) event.target.value = '';
        }
        reader.readAsText(file);
    };

    const handleConfirmImport = () => {
        if (dataToImport) {
            onImportData(dataToImport);
        }
        setIsReviewModalOpen(false);
        setDataToImport(null);
    };
    
    const handleEdit = (transaction: Transaction) => {
        setTransactionToEdit(transaction);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setTransactionToEdit(null);
    };


    return (
        <>
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".json"
                style={{ display: 'none' }}
            />
            <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
                    <h2 className="text-2xl font-bold">Transações</h2>
                    <div className="flex items-center gap-4 flex-wrap justify-end">
                        <div className="relative">
                            <Icons.search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                            <input
                                type="text"
                                placeholder="Buscar transações..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full sm:w-64 pl-10 pr-4 py-2 rounded-lg bg-background border border-border focus:bg-card focus:border-primary focus:outline-none transition-colors"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={handleImportClick}
                                className="bg-secondary hover:bg-secondary/80 text-secondary-foreground font-bold py-2 px-4 rounded-lg shadow-sm flex items-center gap-2"
                            >
                            <Icons.upload className="w-4 h-4"/> Importar
                            </button>
                            <button 
                                onClick={handleExport}
                                className="bg-secondary hover:bg-secondary/80 text-secondary-foreground font-bold py-2 px-4 rounded-lg shadow-sm flex items-center gap-2"
                            >
                            <Icons.download className="w-4 h-4"/> Exportar
                            </button>
                            <button 
                                onClick={() => setIsModalOpen(true)}
                                className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold py-2 px-4 rounded-lg shadow-md"
                            >
                                + Novo Lançamento
                            </button>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-muted-foreground">
                        <thead className="text-xs uppercase bg-secondary/50">
                            <tr>
                                <th scope="col" className="px-6 py-3">Data</th>
                                <th scope="col" className="px-6 py-3">Descrição</th>
                                <th scope="col" className="px-6 py-3">Categoria</th>
                                <th scope="col" className="px-6 py-3">Origem/Destino</th>
                                <th scope="col" className="px-6 py-3 text-right">Valor</th>
                                <th scope="col" className="px-6 py-3 text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {displayedTransactions.length > 0 ? displayedTransactions.map(t => {
                                const locked = isPeriodLocked(t.date);
                                return (
                                <tr key={t.id} className="bg-card border-b border-border hover:bg-accent transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        {new Date(t.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                                    </td>
                                    <td className="px-6 py-4 font-medium text-foreground">
                                        {t.description}
                                    </td>
                                    <td className="px-6 py-4">{t.category || 'Múltiplas'}</td>
                                    <td className="px-6 py-4">{t.origin || 'Múltiplas'}</td>
                                    <td className={`px-6 py-4 text-right font-semibold font-mono ${t.type === 'Receita' ? 'text-success' : t.type === 'Despesa' ? 'text-danger' : 'text-muted-foreground'}`}>
                                        {t.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex justify-center items-center gap-2">
                                            {locked ? (
                                                // FIX: Wrap icon in a span to apply the title attribute, as 'title' is not a valid prop for the SVG component.
                                                <span title="Período fechado">
                                                    <Icons.lock className="w-4 h-4 text-muted-foreground" />
                                                </span>
                                            ) : (
                                                <button
                                                    onClick={() => handleEdit(t)}
                                                    className="p-1 text-muted-foreground hover:text-primary transition-colors"
                                                    title="Editar Lançamento"
                                                >
                                                    <Icons.edit className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            )}) : (
                                <tr>
                                    <td colSpan={6} className="text-center py-8 text-muted-foreground">
                                         {searchQuery 
                                            ? `Nenhuma transação encontrada para "${searchQuery}".` 
                                            : 'Nenhuma transação encontrada.'
                                        }
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <ImportReviewModal 
                isOpen={isReviewModalOpen}
                onClose={() => {
                    setIsReviewModalOpen(false);
                    setDataToImport(null);
                }}
                onConfirm={handleConfirmImport}
                dataToImport={dataToImport}
            />

            {isModalOpen && (
                <TransactionModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    onSave={onSaveTransaction}
                    accounts={accounts}
                    transactionToEdit={transactionToEdit}
                    allEntries={allEntries}
                    isPeriodLocked={isPeriodLocked}
                />
            )}
        </>
    );
};