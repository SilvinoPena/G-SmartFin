import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Transaction, Entry, ChartAccount, EntryItem, AccountNature } from '../types';
import { geminiService } from '../services/geminiService';
import { Icons } from './Icons';

interface TransactionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (transaction: Transaction, entries: Entry[]) => void;
    accounts: ChartAccount[];
    transactionToEdit?: Transaction | null;
    allEntries: Entry[];
    isPeriodLocked: (dateString: string) => boolean;
}

type Step = 'input' | 'review';
type FormType = 'Despesa' | 'Receita' | 'Transferência' | 'Compra de Ativo' | 'Venda de Ativo' | 'Aquisição de Empréstimo' | 'Pagamento de Empréstimo' | 'Pagamento de Fatura' | 'Integralização de Capital' | 'Estorno de Despesa' | 'Ajuste de Avaliação Patrimonial';
type AssetPaymentType = 'full' | 'installments' | 'financed';

// System Account IDs
const PREPAID_INSTALLMENT_ACCOUNT_ID = '1.1.4.02';
const ACCUMULATED_DEPRECIATION_ACCOUNT_ID = '1.2.1.09';
const ASSET_SALE_GAIN_ACCOUNT_ID = '4.3.1.01';
const ASSET_SALE_LOSS_ACCOUNT_ID = '5.5.1.01';
const INTEREST_EXPENSE_ACCOUNT_ID = '5.3.1.01';
const CAPITAL_ACCOUNT_ID = '3.1.1.01';
const ASSET_VALUATION_ADJUSTMENT_ACCOUNT_ID = '3.5.01';


export const TransactionModal: React.FC<TransactionModalProps> = ({ isOpen, onClose, onSave, accounts, transactionToEdit, allEntries, isPeriodLocked }) => {
    const [step, setStep] = useState<Step>('input');
    const [isManualEdit, setIsManualEdit] = useState(false);
    const [formType, setFormType] = useState<FormType>('Despesa');
    
    // Common fields
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [installments, setInstallments] = useState('1');

    // Expense/Revenue fields
    const [categoryId, setCategoryId] = useState('');
    const [paymentAccountId, setPaymentAccountId] = useState('');
    
    // Transfer fields
    const [fromAccountId, setFromAccountId] = useState('');
    const [toAccountId, setToAccountId] = useState('');

    // Asset Purchase fields
    const [assetAccountId, setAssetAccountId] = useState('');
    const [assetPaymentType, setAssetPaymentType] = useState<AssetPaymentType>('full');
    const [downPayment, setDownPayment] = useState('');
    const [financingAccountId, setFinancingAccountId] = useState('');
    
    // Asset Sale fields
    const [saleAssetAccountId, setSaleAssetAccountId] = useState('');
    const [saleReceivingAccountId, setSaleReceivingAccountId] = useState('');
    const [originalCost, setOriginalCost] = useState('');
    const [accumulatedDepreciation, setAccumulatedDepreciation] = useState('');

    // Loan Acquisition fields
    const [loanLiabilityAccountId, setLoanLiabilityAccountId] = useState('');
    const [loanDepositAccountId, setLoanDepositAccountId] = useState('');
    
    // Loan Payment fields
    const [interestAmount, setInterestAmount] = useState('');
    
    // Bill Payment fields
    const [billAccountId, setBillAccountId] = useState('');
    
    // Capital Subscription fields
    const [capitalItems, setCapitalItems] = useState([{ assetType: 'Dinheiro', accountId: '', amount: '' }]);

    // Expense Reversal fields
    const [reversalExpenseAccountId, setReversalExpenseAccountId] = useState('');

    // Asset Valuation
    const [assetToAdjustId, setAssetToAdjustId] = useState('');
    const [newAssetValue, setNewAssetValue] = useState('');
    const [currentBookValue, setCurrentBookValue] = useState<number | null>(null);


    // UI State
    const [isProcessingAi, setIsProcessingAi] = useState(false);
    const [showAiBadge, setShowAiBadge] = useState(false);
    const [generatedItems, setGeneratedItems] = useState<EntryItem[]>([]);

    const periodIsLocked = useMemo(() => isPeriodLocked(date), [date, isPeriodLocked]);

    const { 
        expenseAccounts, 
        revenueAccounts, 
        paymentAccounts,
        assetAccounts,
        financingAccounts,
        transferAccounts,
        creditCardAccounts,
        loanLiabilityAccounts,
        allAnalyticAccounts,
        cashAccounts,
        fixedAssetAccounts,
        realEstateAccounts
    } = useMemo(() => {
        const activeAnalyticAccounts = accounts.filter(a => a.isAnalytic && a.isActive);
        return {
            expenseAccounts: activeAnalyticAccounts.filter(a => a.type === 'DESPESA').sort((a, b) => a.code.localeCompare(b.code)),
            revenueAccounts: activeAnalyticAccounts.filter(a => a.type === 'RECEITA').sort((a, b) => a.code.localeCompare(b.code)),
            paymentAccounts: activeAnalyticAccounts.filter(a => a.type === 'ATIVO' || a.type === 'PASSIVO').sort((a, b) => a.name.localeCompare(b.name)),
            assetAccounts: activeAnalyticAccounts.filter(a => a.type === 'ATIVO' && !a.code.startsWith('1.1')).sort((a, b) => a.code.localeCompare(b.code)),
            financingAccounts: activeAnalyticAccounts.filter(a => a.type === 'PASSIVO' && a.code.startsWith('2.2')).sort((a, b) => a.code.localeCompare(b.code)),
            transferAccounts: activeAnalyticAccounts.filter(a => a.type === 'ATIVO').sort((a, b) => a.name.localeCompare(b.name)),
            creditCardAccounts: activeAnalyticAccounts.filter(a => a.type === 'PASSIVO' && a.code.startsWith('2.1.3')).sort((a, b) => a.name.localeCompare(b.name)),
            loanLiabilityAccounts: activeAnalyticAccounts.filter(a => a.type === 'PASSIVO').sort((a, b) => a.code.localeCompare(b.code)),
            allAnalyticAccounts: activeAnalyticAccounts.sort((a, b) => a.code.localeCompare(b.code)),
            cashAccounts: activeAnalyticAccounts.filter(a => a.type === 'ATIVO' && (a.code.startsWith('1.1.1') || a.code.startsWith('1.1.2'))).sort((a, b) => a.name.localeCompare(b.name)),
            fixedAssetAccounts: activeAnalyticAccounts.filter(a => a.type === 'ATIVO' && a.code.startsWith('1.2.1')).sort((a, b) => a.name.localeCompare(b.name)),
            realEstateAccounts: activeAnalyticAccounts.filter(a => a.type === 'ATIVO' && a.code.startsWith('1.2.3')).sort((a, b) => a.name.localeCompare(b.name)),
        };
    }, [accounts]);
    
    const accountMap = useMemo(() => new Map(accounts.map(acc => [acc.id, acc])), [accounts]);
    
    const getAccountBalanceAtDate = useCallback((accountId: string, allEntries: Entry[], upToDate: string, accountMap: Map<string, ChartAccount>): number => {
        const targetDate = new Date(upToDate + 'T23:59:59');
        
        const relevantEntries = allEntries.filter(e => {
            const entryDate = new Date(e.date + 'T00:00:00');
            return entryDate <= targetDate;
        });
    
        let balance = 0;
        const account = accountMap.get(accountId);
        if (!account) return 0;
        
        const isDebitNature = account.type === 'ATIVO' || account.type === 'DESPESA';
        const effect = (isDebitNature && !account.isReducer) || (!isDebitNature && account.isReducer) ? 1 : -1;
    
        for (const entry of relevantEntries) {
            for (const item of entry.items) {
                if (item.accountId === accountId) {
                    const change = item.type === 'DEBIT' ? item.amount : -item.amount;
                    balance += change * effect;
                }
            }
        }
        return balance;
    }, []);

    const resetForm = useCallback(() => {
        setStep('input');
        setFormType('Despesa');
        setDescription('');
        setAmount('');
        setDate(new Date().toISOString().split('T')[0]);
        setCategoryId('');
        setPaymentAccountId('');
        setFromAccountId('');
        setToAccountId('');
        setInstallments('1');
        setShowAiBadge(false);
        setGeneratedItems([]);
        setAssetAccountId('');
        setAssetPaymentType('full');
        setDownPayment('');
        setFinancingAccountId('');
        setSaleAssetAccountId('');
        setSaleReceivingAccountId('');
        setLoanLiabilityAccountId('');
        setLoanDepositAccountId('');
        setOriginalCost('');
        setAccumulatedDepreciation('');
        setInterestAmount('');
        setIsManualEdit(false);
        setBillAccountId('');
        setCapitalItems([{ assetType: 'Dinheiro', accountId: '', amount: '' }]);
        setReversalExpenseAccountId('');
        setAssetToAdjustId('');
        setNewAssetValue('');
        setCurrentBookValue(null);
    }, []);

    useEffect(() => {
        if (isOpen) {
            if (transactionToEdit) {
                setDescription(transactionToEdit.description);
                setDate(transactionToEdit.date);
                setAmount(transactionToEdit.amount.toString());

                if (transactionToEdit.type === 'Lançamento Múltiplo') {
                    const entry = allEntries.find(e => e.transactionId === transactionToEdit.id);
                    if (entry) {
                        setGeneratedItems(entry.items);
                        setIsManualEdit(true);
                        setStep('review'); // Go directly to manual editor
                    }
                } else { // Simple transaction
                    setIsManualEdit(false);
                    const entry = allEntries.find(e => e.transactionId === transactionToEdit.id);
                    if (!entry) return;

                    if (transactionToEdit.type === 'Despesa') {
                        setFormType('Despesa');
                        const debitItem = entry.items.find(i => i.type === 'DEBIT');
                        const creditItem = entry.items.find(i => i.type === 'CREDIT');
                        if (debitItem && creditItem) {
                            setCategoryId(debitItem.accountId);
                            setPaymentAccountId(creditItem.accountId);
                        }
                    } else if (transactionToEdit.type === 'Receita') {
                        setFormType('Receita');
                        const debitItem = entry.items.find(i => i.type === 'DEBIT');
                        const creditItem = entry.items.find(i => i.type === 'CREDIT');
                        if (debitItem && creditItem) {
                            setPaymentAccountId(debitItem.accountId);
                            setCategoryId(creditItem.accountId);
                        }
                    }
                }
            } else {
                resetForm();
            }
        }
    }, [isOpen, transactionToEdit, allEntries, resetForm]);

    // AI Suggestion Logic
    useEffect(() => {
        // Only run for new transactions of type Despesa or Receita, when description is long enough
        if (transactionToEdit || description.length < 5 || (formType !== 'Despesa' && formType !== 'Receita')) {
            setShowAiBadge(false);
            return;
        };

        const handler = setTimeout(async () => {
            setIsProcessingAi(true);
            setShowAiBadge(false);

            const categories = formType === 'Despesa' ? expenseAccounts : revenueAccounts;
            if (categories.length > 0) {
                const suggestion = await geminiService.getAiTransactionSuggestion(description, formType, categories);
            
                if (suggestion.categoryId) {
                    setCategoryId(suggestion.categoryId);
                    setShowAiBadge(true);
                }
            }

            setIsProcessingAi(false);
        }, 1000); // Debounce

        return () => clearTimeout(handler);
    }, [description, formType, transactionToEdit, expenseAccounts, revenueAccounts]);

    // Calculate current book value for asset valuation
    useEffect(() => {
        if (formType === 'Ajuste de Avaliação Patrimonial' && assetToAdjustId && date) {
            const balance = getAccountBalanceAtDate(assetToAdjustId, allEntries, date, accountMap);
            setCurrentBookValue(balance);
        } else {
            setCurrentBookValue(null);
        }
    }, [assetToAdjustId, date, formType, allEntries, accountMap, getAccountBalanceAtDate]);


    const handleGoToReview = () => {
        const numericAmount = parseFloat(amount);
        if (formType !== 'Integralização de Capital' && formType !== 'Ajuste de Avaliação Patrimonial' && (!numericAmount || numericAmount <= 0 || !description)) {
            alert('Por favor, preencha a Descrição e o Valor.');
            return;
        }

        let items: EntryItem[] = [];
        let isValid = false;
        const isInstallmentPurchase = formType === 'Despesa' && parseInt(installments, 10) > 1;

        if (formType === 'Despesa' && categoryId && paymentAccountId) {
            const debitAccountId = isInstallmentPurchase ? PREPAID_INSTALLMENT_ACCOUNT_ID : categoryId;
            items = [
                { accountId: debitAccountId, type: 'DEBIT', amount: numericAmount },
                { accountId: paymentAccountId, type: 'CREDIT', amount: numericAmount },
            ];
            isValid = true;
        } else if (formType === 'Receita' && categoryId && paymentAccountId) {
            items = [
                { accountId: paymentAccountId, type: 'DEBIT', amount: numericAmount },
                { accountId: categoryId, type: 'CREDIT', amount: numericAmount },
            ];
            isValid = true;
        } else if (formType === 'Transferência' && fromAccountId && toAccountId && fromAccountId !== toAccountId) {
             items = [
                { accountId: toAccountId, type: 'DEBIT', amount: numericAmount },
                { accountId: fromAccountId, type: 'CREDIT', amount: numericAmount },
            ];
            isValid = true;
        } else if (formType === 'Estorno de Despesa' && reversalExpenseAccountId) {
            items = [
                { accountId: PREPAID_INSTALLMENT_ACCOUNT_ID, type: 'DEBIT', amount: numericAmount },
                { accountId: reversalExpenseAccountId, type: 'CREDIT', amount: numericAmount },
            ];
            isValid = true;
        } else if (formType === 'Ajuste de Avaliação Patrimonial' && assetToAdjustId && newAssetValue) {
            if (currentBookValue === null) return;
            const numericNewValue = parseFloat(newAssetValue);
            const adjustmentAmount = numericNewValue - currentBookValue;
        
            if (Math.abs(adjustmentAmount) < 0.01) {
                alert("O novo valor é igual ao valor contábil. Nenhum ajuste necessário.");
                return;
            }
            
            setAmount(Math.abs(adjustmentAmount).toString()); // Set the transaction amount
        
            if (adjustmentAmount > 0) { // Positive adjustment
                items = [
                    { accountId: assetToAdjustId, type: 'DEBIT', amount: adjustmentAmount },
                    { accountId: ASSET_VALUATION_ADJUSTMENT_ACCOUNT_ID, type: 'CREDIT', amount: adjustmentAmount },
                ];
            } else { // Negative adjustment
                const positiveAdjustment = Math.abs(adjustmentAmount);
                items = [
                    { accountId: ASSET_VALUATION_ADJUSTMENT_ACCOUNT_ID, type: 'DEBIT', amount: positiveAdjustment },
                    { accountId: assetToAdjustId, type: 'CREDIT', amount: positiveAdjustment },
                ];
            }
            isValid = true;
        } else if (formType === 'Integralização de Capital') {
            const totalCapital = capitalItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
            if (totalCapital <= 0 || capitalItems.some(i => !i.accountId || !i.amount)) {
                alert('Preencha todos os ativos e valores para integralizar o capital.');
                return;
            }
            const debitItems = capitalItems.map(item => ({
                accountId: item.accountId,
                type: 'DEBIT' as 'DEBIT',
                amount: parseFloat(item.amount) || 0,
            }));
            const creditItem = {
                accountId: CAPITAL_ACCOUNT_ID,
                type: 'CREDIT' as 'CREDIT',
                amount: totalCapital,
            };
            items = [...debitItems, creditItem];
            isValid = true;
        }
        else if (formType === 'Venda de Ativo' && saleAssetAccountId && saleReceivingAccountId && originalCost && accumulatedDepreciation !== '') {
            const salePrice = numericAmount;
            const cost = parseFloat(originalCost);
            const depreciation = parseFloat(accumulatedDepreciation);
            const bookValue = cost - depreciation;
            const gainOrLoss = salePrice - bookValue;

            items.push({ accountId: saleReceivingAccountId, type: 'DEBIT', amount: salePrice }); // Dinheiro entrando
            if (depreciation > 0) {
                 items.push({ accountId: ACCUMULATED_DEPRECIATION_ACCOUNT_ID, type: 'DEBIT', amount: depreciation }); // Zerando a depreciação
            }
            items.push({ accountId: saleAssetAccountId, type: 'CREDIT', amount: cost }); // Baixando o ativo pelo custo

            if (gainOrLoss > 0) { // Lucro
                 items.push({ accountId: ASSET_SALE_GAIN_ACCOUNT_ID, type: 'CREDIT', amount: gainOrLoss });
            } else if (gainOrLoss < 0) { // Prejuízo
                 items.push({ accountId: ASSET_SALE_LOSS_ACCOUNT_ID, type: 'DEBIT', amount: Math.abs(gainOrLoss) });
            }
            isValid = true;

        } else if (formType === 'Aquisição de Empréstimo' && loanLiabilityAccountId && loanDepositAccountId) {
            items = [
                { accountId: loanDepositAccountId, type: 'DEBIT', amount: numericAmount },
                { accountId: loanLiabilityAccountId, type: 'CREDIT', amount: numericAmount },
            ];
            isValid = true;
        } else if (formType === 'Pagamento de Empréstimo' && loanLiabilityAccountId && paymentAccountId && interestAmount !== '') {
            const totalPayment = numericAmount;
            const interest = parseFloat(interestAmount);
            const principal = totalPayment - interest;

            if (principal <= 0) {
                alert("O valor dos juros não pode ser maior ou igual ao pagamento total.");
                return;
            }
            
            items = [
                { accountId: loanLiabilityAccountId, type: 'DEBIT', amount: principal }, // Amortização
                { accountId: INTEREST_EXPENSE_ACCOUNT_ID, type: 'DEBIT', amount: interest }, // Despesa de Juros
                { accountId: paymentAccountId, type: 'CREDIT', amount: totalPayment } // Saída do caixa
            ];
            isValid = true;
        }
         else if (formType === 'Pagamento de Fatura' && billAccountId && paymentAccountId) {
            items = [
                { accountId: billAccountId, type: 'DEBIT', amount: numericAmount },
                { accountId: paymentAccountId, type: 'CREDIT', amount: numericAmount },
            ];
            isValid = true;
        }
         else if (formType === 'Compra de Ativo' && assetAccountId) {
            switch (assetPaymentType) {
                case 'full':
                    if (paymentAccountId) {
                        items = [
                            { accountId: assetAccountId, type: 'DEBIT', amount: numericAmount },
                            { accountId: paymentAccountId, type: 'CREDIT', amount: numericAmount },
                        ];
                        isValid = true;
                    }
                    break;
                case 'installments':
                    if (paymentAccountId) {
                         items = [
                            { accountId: assetAccountId, type: 'DEBIT', amount: numericAmount },
                            { accountId: paymentAccountId, type: 'CREDIT', amount: numericAmount },
                        ];
                        isValid = true;
                    }
                    break;
                case 'financed':
                    const numericDownPayment = parseFloat(downPayment) || 0;
                    const financedAmount = numericAmount - numericDownPayment;
                    if (paymentAccountId && financingAccountId && financedAmount > 0) {
                        items = [{ accountId: assetAccountId, type: 'DEBIT', amount: numericAmount }];
                        if (numericDownPayment > 0) {
                            items.push({ accountId: paymentAccountId, type: 'CREDIT', amount: numericDownPayment });
                        }
                        items.push({ accountId: financingAccountId, type: 'CREDIT', amount: financedAmount });
                        isValid = true;
                    }
                    break;
            }
        }

        if (isValid) {
            setGeneratedItems(items);
            setStep('review');
        } else {
            alert('Por favor, selecione todas as contas e preencha todos os campos necessários para este tipo de lançamento.');
        }
    };
    
    const handleItemChange = (index: number, field: keyof EntryItem, value: string | number) => {
        setGeneratedItems(prev => {
            const newItems = [...prev];
            (newItems[index] as any)[field] = field === 'amount' ? parseFloat(value as string) || 0 : value;
            return newItems;
        });
    };

    const handleAddItem = () => {
        setGeneratedItems(prev => [...prev, { accountId: '', type: 'DEBIT', amount: 0 }]);
    };

    const handleRemoveItem = (index: number) => {
        setGeneratedItems(prev => prev.filter((_, i) => i !== index));
    };


    const handleSubmit = () => {
        const transactionId = transactionToEdit?.id || new Date().getTime().toString();
        
        const totalDebit = generatedItems.filter(i => i.type === 'DEBIT').reduce((sum, i) => sum + i.amount, 0);
        let totalAmount;
        if (isManualEdit) {
            totalAmount = totalDebit;
        } else if (formType === 'Integralização de Capital') {
            totalAmount = capitalItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
        } else {
            totalAmount = parseFloat(amount);
        }

        const numInstallments = parseInt(installments, 10) || 1;

        let finalDescription = description;
        if (formType === 'Despesa' && numInstallments > 1) finalDescription = `${description} (1/${numInstallments})`;
        if (formType === 'Compra de Ativo' && assetPaymentType === 'installments' && numInstallments > 1) finalDescription = `${description} (${numInstallments}x)`;
        if (formType === 'Aquisição de Empréstimo' && numInstallments > 1) finalDescription = `${description} (${numInstallments} parcelas)`;
        if (formType === 'Ajuste de Avaliação Patrimonial') finalDescription = `Ajuste de Avaliação - ${accountMap.get(assetToAdjustId)?.name || 'Ativo'}`;

        const isComplexTransaction = isManualEdit || !['Receita', 'Despesa'].includes(formType) || (formType === 'Despesa' && numInstallments > 1);

        const newTransaction: Transaction = {
            id: transactionId,
            date,
            description: finalDescription || 'Lançamento',
            amount: totalAmount,
            type: (formType === 'Despesa' || formType === 'Receita') && !isComplexTransaction ? formType : 'Lançamento Múltiplo',
            category: isComplexTransaction ? 'Múltiplas' : accountMap.get(categoryId)?.name,
            origin: isComplexTransaction ? 'Múltiplas' : accountMap.get(paymentAccountId)?.name,
        };
        
        const entriesToSave: Entry[] = [];

        if (formType === 'Despesa' && numInstallments > 1 && !isManualEdit) {
            const purchaseEntry: Entry = {
                id: `entry-${transactionId}-purchase`,
                transactionId,
                date,
                description: `Compra parcelada: ${description}`,
                items: [
                    { accountId: PREPAID_INSTALLMENT_ACCOUNT_ID, type: 'DEBIT', amount: totalAmount },
                    { accountId: paymentAccountId, type: 'CREDIT', amount: totalAmount },
                ],
            };
            entriesToSave.push(purchaseEntry);

            const installmentAmount = Math.round((totalAmount / numInstallments) * 100) / 100;
            for (let i = 0; i < numInstallments; i++) {
                const installmentDate = new Date(date + 'T00:00:00');
                installmentDate.setMonth(installmentDate.getMonth() + i);
                
                const monthlyEntry: Entry = {
                    id: `entry-${transactionId}-inst-${i + 1}`,
                    transactionId,
                    date: installmentDate.toISOString().split('T')[0],
                    description: `${description} (Parcela ${i + 1}/${numInstallments})`,
                    items: [
                        { accountId: categoryId, type: 'DEBIT', amount: installmentAmount },
                        { accountId: PREPAID_INSTALLMENT_ACCOUNT_ID, type: 'CREDIT', amount: installmentAmount },
                    ],
                };
                entriesToSave.push(monthlyEntry);
            }
        } else {
            const singleEntry: Entry = {
                id: `entry-${transactionId}`,
                transactionId,
                date,
                description: description,
                items: generatedItems,
            };
            entriesToSave.push(singleEntry);
        }

        onSave(newTransaction, entriesToSave);
        onClose();
    };
    
    const isBalanced = useMemo(() => {
        if (generatedItems.length < 2 && !isManualEdit) return false;
        if (generatedItems.length === 0 && isManualEdit) return false;
        const totals = generatedItems.reduce((acc, item) => {
            if (item.type === 'DEBIT') acc.debit += item.amount;
            if (item.type === 'CREDIT') acc.credit += item.amount;
            return acc;
        }, { debit: 0, credit: 0 });
        return Math.abs(totals.debit - totals.credit) < 0.01 && totals.debit > 0;
    }, [generatedItems, isManualEdit]);

    if (!isOpen) return null;

    // Capital Subscription Item Handlers
    const handleCapitalItemChange = (index: number, field: string, value: string) => {
        const newItems = [...capitalItems];
        (newItems[index] as any)[field] = value;
        if (field === 'assetType') {
            newItems[index].accountId = '';
        }
        setCapitalItems(newItems);
    };

    const addCapitalItem = () => {
        setCapitalItems([...capitalItems, { assetType: 'Dinheiro', accountId: '', amount: '' }]);
    };

    const removeCapitalItem = (index: number) => {
        setCapitalItems(capitalItems.filter((_, i) => i !== index));
    };

    const renderExpenseRevenueForm = (type: 'Despesa' | 'Receita') => (
        <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="categoryId" className="label-style">Categoria</label>
                    <select name="categoryId" value={categoryId} onChange={e => setCategoryId(e.target.value)} className="input-field" required>
                        <option value="">Selecione...</option>
                        {(type === 'Despesa' ? expenseAccounts : revenueAccounts).map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="paymentAccountId" className="label-style">{type === 'Despesa' ? 'Pago com' : 'Recebido em'}</label>
                    <select name="paymentAccountId" value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} className="input-field" required>
                        <option value="">Selecione...</option>
                        {paymentAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                </div>
                 {type === 'Despesa' && accountMap.get(paymentAccountId)?.type === 'PASSIVO' && (
                      <div className="md:col-span-2">
                        <label htmlFor="installments" className="label-style">Número de Parcelas</label>
                        <input type="number" name="installments" value={installments} onChange={e => setInstallments(e.target.value)} className="input-field" min="1" step="1" />
                     </div>
                 )}
            </div>
        </>
    );

    const renderTransferForm = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           <div>
               <label htmlFor="fromAccountId" className="label-style">Conta de Origem</label>
               <select name="fromAccountId" value={fromAccountId} onChange={e => setFromAccountId(e.target.value)} className="input-field" required>
                    <option value="">Selecione...</option>
                    {transferAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
               </select>
           </div>
            <div>
               <label htmlFor="toAccountId" className="label-style">Conta de Destino</label>
               <select name="toAccountId" value={toAccountId} onChange={e => setToAccountId(e.target.value)} className="input-field" required>
                   <option value="">Selecione...</option>
                   {transferAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
               </select>
           </div>
       </div>
    );
    
    const renderAssetPurchaseForm = () => (
        <div className="space-y-4">
            <div>
                <label htmlFor="assetAccountId" className="label-style">Conta do Ativo</label>
                <select name="assetAccountId" value={assetAccountId} onChange={e => setAssetAccountId(e.target.value)} className="input-field" required>
                    <option value="">Selecione o ativo...</option>
                    {assetAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                </select>
            </div>

            <div>
                 <span className="label-style">Forma de Pagamento</span>
                 <div className="flex items-center gap-4 mt-1">
                    {(['full', 'installments', 'financed'] as AssetPaymentType[]).map(type => (
                        <label key={type} className="flex items-center text-sm">
                            <input type="radio" name="assetPaymentType" value={type} checked={assetPaymentType === type} onChange={() => setAssetPaymentType(type)} className="form-radio text-primary" />
                            <span className="ml-2">{type === 'full' ? 'À Vista' : type === 'installments' ? 'Parcelado' : 'Financiado'}</span>
                        </label>
                    ))}
                 </div>
            </div>

            {assetPaymentType === 'full' && (
                <div>
                    <label htmlFor="paymentAccountId" className="label-style">Pago com</label>
                    <select name="paymentAccountId" value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} className="input-field" required>
                        <option value="">Selecione a conta...</option>
                        {paymentAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                </div>
            )}

            {assetPaymentType === 'installments' && (
                <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label htmlFor="paymentAccountId" className="label-style">Cartão de Crédito</label>
                        <select name="paymentAccountId" value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} className="input-field" required>
                            <option value="">Selecione o cartão...</option>
                            {creditCardAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                        </select>
                    </div>
                     <div>
                        <label htmlFor="installments" className="label-style">Nº de Parcelas</label>
                        <input type="number" name="installments" value={installments} onChange={e => setInstallments(e.target.value)} className="input-field" min="1" step="1" />
                     </div>
                </div>
            )}

            {assetPaymentType === 'financed' && (
                 <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 dark:bg-dark-bg rounded-lg">
                     <div>
                        <label htmlFor="downPayment" className="label-style">Valor da Entrada (R$)</label>
                        <input type="number" name="downPayment" value={downPayment} onChange={e => setDownPayment(e.target.value)} className="input-field" placeholder="0.00" />
                    </div>
                    <div>
                        <label htmlFor="paymentAccountId" className="label-style">Entrada paga com</label>
                        <select name="paymentAccountId" value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} className="input-field" required={parseFloat(downPayment) > 0}>
                            <option value="">Selecione a conta...</option>
                            {paymentAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                        </select>
                    </div>
                    <div className="col-span-2">
                        <label htmlFor="financingAccountId" className="label-style">Conta do Financiamento</label>
                         <select name="financingAccountId" value={financingAccountId} onChange={e => setFinancingAccountId(e.target.value)} className="input-field" required>
                            <option value="">Selecione a conta...</option>
                            {financingAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                        </select>
                    </div>
                 </div>
            )}
        </div>
    );
    
    const renderAssetSaleForm = () => (
         <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                   <label htmlFor="saleAssetAccountId" className="label-style">Ativo Vendido</label>
                   <select name="saleAssetAccountId" value={saleAssetAccountId} onChange={e => setSaleAssetAccountId(e.target.value)} className="input-field" required>
                        <option value="">Selecione o ativo...</option>
                        {assetAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                   </select>
               </div>
                <div>
                   <label htmlFor="saleReceivingAccountId" className="label-style">Valor Recebido em</label>
                   <select name="saleReceivingAccountId" value={saleReceivingAccountId} onChange={e => setSaleReceivingAccountId(e.target.value)} className="input-field" required>
                       <option value="">Selecione a conta...</option>
                       {transferAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                   </select>
               </div>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3 bg-gray-50 dark:bg-dark-bg rounded-lg">
                <div>
                    <label htmlFor="originalCost" className="label-style">Custo de Aquisição (R$)</label>
                    <input type="number" name="originalCost" value={originalCost} onChange={e => setOriginalCost(e.target.value)} className="input-field" placeholder="0.00" required />
                </div>
                <div>
                    <label htmlFor="accumulatedDepreciation" className="label-style">Depreciação Acumulada (R$)</label>
                    <input type="number" name="accumulatedDepreciation" value={accumulatedDepreciation} onChange={e => setAccumulatedDepreciation(e.target.value)} className="input-field" placeholder="0.00" required />
                </div>
                <p className="text-xs text-gray-500 col-span-2">Informe o custo original do ativo e o total de depreciação até a data da venda para apurar o Ganho ou Perda de Capital.</p>
            </div>
        </div>
    );
    
    const renderLoanAcquisitionForm = () => (
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           <div>
               <label htmlFor="loanLiabilityAccountId" className="label-style">Conta do Empréstimo (Obrigação)</label>
               <select name="loanLiabilityAccountId" value={loanLiabilityAccountId} onChange={e => setLoanLiabilityAccountId(e.target.value)} className="input-field" required>
                    <option value="">Selecione a obrigação...</option>
                    {loanLiabilityAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
               </select>
           </div>
            <div>
               <label htmlFor="loanDepositAccountId" className="label-style">Valor Depositado em</label>
               <select name="loanDepositAccountId" value={loanDepositAccountId} onChange={e => setLoanDepositAccountId(e.target.value)} className="input-field" required>
                   <option value="">Selecione a conta...</option>
                   {transferAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
               </select>
           </div>
            <div className="md:col-span-2">
                <label htmlFor="installments" className="label-style">Número de Parcelas</label>
                <input type="number" name="installments" value={installments} onChange={e => setInstallments(e.target.value)} className="input-field" min="1" step="1" />
            </div>
       </div>
    );

    const renderLoanPaymentForm = () => (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                   <label htmlFor="loanLiabilityAccountId" className="label-style">Pagamento do Empréstimo</label>
                   <select name="loanLiabilityAccountId" value={loanLiabilityAccountId} onChange={e => setLoanLiabilityAccountId(e.target.value)} className="input-field" required>
                        <option value="">Selecione a obrigação...</option>
                        {loanLiabilityAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                   </select>
                </div>
                <div>
                   <label htmlFor="paymentAccountId" className="label-style">Pago com</label>
                   <select name="paymentAccountId" value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} className="input-field" required>
                       <option value="">Selecione a conta...</option>
                       {paymentAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                   </select>
                </div>
            </div>
             <div className="p-3 bg-gray-50 dark:bg-dark-bg rounded-lg">
                <label htmlFor="interestAmount" className="label-style">Valor dos Juros nesta Parcela (R$)</label>
                <input type="number" name="interestAmount" value={interestAmount} onChange={e => setInterestAmount(e.target.value)} className="input-field" placeholder="0.00" required />
                <p className="text-xs text-gray-500 mt-1">O valor restante será usado para amortizar o principal da dívida.</p>
            </div>
        </div>
    );

    const renderBillPaymentForm = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           <div>
               <label htmlFor="billAccountId" className="label-style">Fatura a Pagar</label>
               <select name="billAccountId" value={billAccountId} onChange={e => setBillAccountId(e.target.value)} className="input-field" required>
                    <option value="">Selecione a fatura...</option>
                    {creditCardAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
               </select>
           </div>
            <div>
               <label htmlFor="paymentAccountId" className="label-style">Pago com</label>
               <select name="paymentAccountId" value={paymentAccountId} onChange={e => setPaymentAccountId(e.target.value)} className="input-field" required>
                   <option value="">Selecione a conta...</option>
                   {transferAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
               </select>
           </div>
       </div>
    );
    
    const renderCapitalSubscriptionForm = () => {
        const totalCapital = capitalItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
        return (
            <div className="space-y-3">
                {capitalItems.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-center">
                        <select
                            value={item.assetType}
                            onChange={(e) => handleCapitalItemChange(index, 'assetType', e.target.value)}
                            className="input-field col-span-12 sm:col-span-3"
                        >
                            <option value="Dinheiro">Dinheiro</option>
                            <option value="Imobilizado">Imobilizado</option>
                            <option value="Imóvel">Imóvel</option>
                        </select>
                        <select
                            value={item.accountId}
                            onChange={(e) => handleCapitalItemChange(index, 'accountId', e.target.value)}
                            className="input-field col-span-12 sm:col-span-5"
                        >
                            <option value="">Selecione a conta de ativo...</option>
                            {item.assetType === 'Dinheiro' && cashAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                            {item.assetType === 'Imobilizado' && fixedAssetAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                            {item.assetType === 'Imóvel' && realEstateAccounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                        </select>
                        <input
                            type="number"
                            placeholder="Valor"
                            value={item.amount}
                            onChange={(e) => handleCapitalItemChange(index, 'amount', e.target.value)}
                            className="input-field col-span-9 sm:col-span-3 text-right"
                        />
                        <div className="col-span-3 sm:col-span-1 flex justify-end">
                            {capitalItems.length > 1 && (
                                <button type="button" onClick={() => removeCapitalItem(index)} className="p-2 text-gray-400 hover:text-destructive rounded-full"><Icons.trash className="w-4 h-4" /></button>
                            )}
                        </div>
                    </div>
                ))}
                <button type="button" onClick={addCapitalItem} className="text-sm font-semibold text-primary hover:underline">+ Adicionar Ativo</button>
                <div className="pt-2 border-t dark:border-dark-border flex justify-end font-bold text-lg">
                    <span>Total: {totalCapital.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
            </div>
        );
    };

    const renderExpenseReversalForm = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label htmlFor="reversalExpenseAccountId" className="label-style">Conta de Despesa a Estornar (Creditar)</label>
                <select name="reversalExpenseAccountId" value={reversalExpenseAccountId} onChange={e => setReversalExpenseAccountId(e.target.value)} className="input-field" required>
                    <option value="">Selecione a despesa...</option>
                    {expenseAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                </select>
                <p className="text-xs text-gray-400 mt-1">Esta conta de despesa será reduzida.</p>
            </div>
            <div className="flex items-center justify-center bg-gray-100 dark:bg-dark-bg rounded-lg p-3">
                 <p className="text-sm text-center text-gray-600 dark:text-dark-secondary-text">
                    A contrapartida será um <strong>débito</strong> na conta <br/>"<strong>{accountMap.get(PREPAID_INSTALLMENT_ACCOUNT_ID)?.name || 'Cartão/Parcelamentos'}</strong>".
                </p>
            </div>
        </div>
    );
    
    const renderAssetValuationForm = () => {
        const adjustment = (currentBookValue !== null && newAssetValue) ? parseFloat(newAssetValue) - currentBookValue : 0;
        return (
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="assetToAdjustId" className="label-style">Ativo a Reavaliar</label>
                        <select name="assetToAdjustId" value={assetToAdjustId} onChange={e => setAssetToAdjustId(e.target.value)} className="input-field" required>
                            <option value="">Selecione o ativo...</option>
                            {assetAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="label-style">Valor Contábil Atual</label>
                        <div className="input-field bg-gray-100 dark:bg-dark-bg">
                            {currentBookValue === null ? 'Selecione um ativo' : currentBookValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </div>
                    </div>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                    <div>
                        <label htmlFor="newAssetValue" className="label-style">Novo Valor de Mercado (R$)</label>
                        <input type="number" name="newAssetValue" value={newAssetValue} onChange={e => setNewAssetValue(e.target.value)} className="input-field" placeholder="0.00" required />
                    </div>
                    <div>
                         <label className="label-style">Valor do Ajuste</label>
                         <div className={`input-field font-mono font-semibold ${adjustment > 0 ? 'text-green-600' : adjustment < 0 ? 'text-red-600' : ''}`}>
                            {adjustment.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </div>
                    </div>
                 </div>
            </div>
        );
    };

    const formTypes: { key: FormType, label: string, icon: React.FC<any> }[] = [
        { key: 'Despesa', label: 'Despesa', icon: Icons.arrowDownCircle },
        { key: 'Receita', label: 'Receita', icon: Icons.arrowUpCircle },
        { key: 'Transferência', label: 'Transferência', icon: Icons.arrowRightLeft },
        { key: 'Integralização de Capital', label: 'Capital Inicial', icon: Icons.home },
        { key: 'Pagamento de Fatura', label: 'Pagar Fatura', icon: Icons.creditCard },
        { key: 'Compra de Ativo', label: 'Compra de Ativo', icon: Icons.building },
        { key: 'Venda de Ativo', label: 'Venda de Ativo', icon: Icons.landmark },
        { key: 'Ajuste de Avaliação Patrimonial', label: 'Ajuste Ativo', icon: Icons.scale },
        { key: 'Aquisição de Empréstimo', label: 'Empréstimo', icon: Icons.badgePercent },
        { key: 'Pagamento de Empréstimo', label: 'Pagar Parcela', icon: Icons.handCoins },
        { key: 'Estorno de Despesa', label: 'Estornar Despesa', icon: Icons.undo2 },
    ];

    const renderInputStep = () => (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6">
            {/* Left Column */}
            <div className="space-y-4">
                 <div>
                    <label htmlFor="description" className="label-style">1. Descrição do Lançamento</label>
                    <div className="relative">
                        <input type="text" name="description" value={description} onChange={e => setDescription(e.target.value)} className="input-field" required autoFocus placeholder="Ex: Salário, Bens iniciais, Compra de notebook..."/>
                         <div className="absolute top-0 right-0 flex items-center h-full mr-2">
                            {isProcessingAi && <Icons.loader className="w-4 h-4 animate-spin text-gray-400" />}
                            {showAiBadge && !isProcessingAi && <div className="flex items-center gap-1 text-xs bg-indigo-100 text-primary font-medium px-2 py-0.5 rounded-full"><Icons.sparkles className="w-3 h-3" /> Sugestão da IA</div>}
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="amount" className="label-style">Valor Total (R$)</label>
                        <input type="number" name="amount" value={amount} onChange={e => setAmount(e.target.value)} className="input-field" placeholder="0.00" required={formType !== 'Integralização de Capital' && formType !== 'Ajuste de Avaliação Patrimonial'} disabled={formType === 'Integralização de Capital' || formType === 'Ajuste de Avaliação Patrimonial'} />
                         {(formType === 'Integralização de Capital' || formType === 'Ajuste de Avaliação Patrimonial') && <p className="text-xs text-gray-400 mt-1">Calculado automaticamente</p>}
                    </div>
                     <div>
                        <label htmlFor="date" className="label-style">Data</label>
                        <input type="date" name="date" value={date} onChange={e => setDate(e.target.value)} className="input-field" required />
                    </div>
                </div>
            </div>
            
            {/* Right Column */}
            <div className="space-y-4">
                <div>
                    <label className="label-style">2. Tipo de Lançamento</label>
                    <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                        {formTypes.map(({ key, label, icon: Icon }) => (
                            <button type="button" key={key} onClick={() => setFormType(key)}
                                className={`p-2 rounded-lg border-2 text-center transition-colors flex flex-col items-center justify-center ${formType === key ? 'border-primary bg-indigo-50 dark:bg-indigo-900/50' : 'border-transparent bg-secondary/50 hover:bg-secondary dark:bg-dark-bg dark:hover:bg-gray-700'}`}>
                                <Icon className={`mx-auto mb-1 h-5 w-5 ${formType === key ? 'text-primary' : 'text-gray-500 dark:text-gray-400'}`}/>
                                <span className={`text-xs font-semibold ${formType === key ? 'text-primary' : 'text-secondary-foreground'}`}>{label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
            
            {/* Details Section (Full Width) */}
            <div className="lg:col-span-2 space-y-2">
                <label className="label-style">3. Detalhes da Operação</label>
                <div className="p-4 bg-secondary/30 dark:bg-dark-bg rounded-lg border border-border">
                    { formType === 'Despesa' && renderExpenseRevenueForm('Despesa') }
                    { formType === 'Receita' && renderExpenseRevenueForm('Receita') }
                    { formType === 'Transferência' && renderTransferForm() }
                    { formType === 'Integralização de Capital' && renderCapitalSubscriptionForm() }
                    { formType === 'Compra de Ativo' && renderAssetPurchaseForm() }
                    { formType === 'Venda de Ativo' && renderAssetSaleForm() }
                    { formType === 'Ajuste de Avaliação Patrimonial' && renderAssetValuationForm() }
                    { formType === 'Aquisição de Empréstimo' && renderLoanAcquisitionForm() }
                    { formType === 'Pagamento de Empréstimo' && renderLoanPaymentForm() }
                    { formType === 'Pagamento de Fatura' && renderBillPaymentForm() }
                    { formType === 'Estorno de Despesa' && renderExpenseReversalForm() }
                </div>
            </div>

            {/* Actions (Full Width) */}
            <div className="lg:col-span-2 flex justify-end items-center gap-4 pt-4 border-t border-border">
                {periodIsLocked && (
                    <p className="text-sm text-destructive mr-auto flex items-center gap-2">
                        <Icons.lock className="w-4 h-4" />
                        O período para esta data está fechado e não pode ser alterado.
                    </p>
                )}
                <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80">Cancelar</button>
                <button type="button" onClick={handleGoToReview} disabled={periodIsLocked} className="px-6 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90 shadow-sm flex items-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed">
                    Verificar Lançamento <Icons.arrowRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );

    const renderReviewStep = () => (
        <>
            <h3 className="text-lg font-bold text-foreground">{isManualEdit ? 'Editor de Lançamento Manual' : 'Conferência do Lançamento'}</h3>
            <p className="text-sm text-muted-foreground mb-4">{isManualEdit ? 'Ajuste os débitos e créditos deste lançamento complexo.' : 'Verifique o lançamento gerado.'}</p>
            
            <div className="bg-secondary/30 dark:bg-dark-bg p-4 rounded-lg space-y-2 mb-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <label className="label-style">Descrição:
                        <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="input-field mt-0" disabled={!isManualEdit && formType !== 'Ajuste de Avaliação Patrimonial'} />
                    </label>
                    <label className="label-style">Data:
                         <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field mt-0" disabled={!isManualEdit} />
                    </label>
                 </div>
            </div>

            <div className="space-y-2">
                <div className="grid grid-cols-12 gap-2 text-xs font-bold text-muted-foreground px-2">
                    <span className="col-span-2">D/C</span>
                    <span className="col-span-6">Conta</span>
                    <span className="col-span-3 text-right">Valor</span>
                    <span className="col-span-1"></span>
                </div>
                {generatedItems.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-center">
                        <select value={item.type} onChange={e => handleItemChange(index, 'type', e.target.value)} className="input-field col-span-2" disabled={!isManualEdit}>
                            <option value="DEBIT">Débito</option>
                            <option value="CREDIT">Crédito</option>
                        </select>
                        <select value={item.accountId} onChange={e => handleItemChange(index, 'accountId', e.target.value)} className="input-field col-span-6" disabled={!isManualEdit}>
                            {allAnalyticAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                        </select>
                        <input type="number" value={item.amount} onChange={e => handleItemChange(index, 'amount', e.target.value)} className="input-field col-span-3 text-right" disabled={!isManualEdit} />
                        <div className="col-span-1 flex justify-center">
                            {isManualEdit && (
                                <button onClick={() => handleRemoveItem(index)} className="p-1 text-muted-foreground hover:text-destructive" title="Remover linha"><Icons.trash className="w-4 h-4" /></button>
                            )}
                        </div>
                    </div>
                ))}
                 {isManualEdit && (
                     <button onClick={handleAddItem} className="mt-2 text-sm text-primary font-semibold hover:underline">+ Adicionar Linha</button>
                 )}
            </div>
             <div className="mt-4 pt-4 border-t border-border flex justify-between items-center gap-2">
                 <p className="text-xs text-muted-foreground">Total D: {generatedItems.filter(i=>i.type==='DEBIT').reduce((s, i) => s + i.amount, 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})} / C: {generatedItems.filter(i=>i.type==='CREDIT').reduce((s, i) => s + i.amount, 0).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}</p>
                {isBalanced ? (
                    <span className="text-sm flex items-center gap-2 text-green-600"><Icons.checkCircle className="w-4 h-4"/> Lançamento Balanceado</span>
                ) : (
                    <span className="text-sm flex items-center gap-2 text-destructive"><Icons.alertTriangle className="w-4 h-4"/> Lançamento Desbalanceado!</span>
                )}
            </div>
            
            <div className="flex justify-end items-center gap-4 pt-6">
                 {periodIsLocked && (
                    <p className="text-sm text-destructive mr-auto flex items-center gap-2">
                        <Icons.lock className="w-4 h-4" />
                        Período fechado.
                    </p>
                )}
                 <button type="button" onClick={() => { if(isManualEdit) onClose(); else setStep('input'); }} className="px-4 py-2 text-sm font-medium rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80">{isManualEdit ? 'Cancelar' : 'Voltar e Editar'}</button>
                 <button type="button" onClick={handleSubmit} disabled={!isBalanced || periodIsLocked} className="px-6 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 disabled:bg-gray-400 disabled:cursor-not-allowed">Salvar Lançamento</button>
            </div>
        </>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-card rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="sticky top-0 bg-card z-10 px-6 pt-6 pb-3 border-b border-border">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold">{step === 'input' ? (transactionToEdit ? 'Editar Lançamento' : 'Novo Lançamento Inteligente') : (isManualEdit ? 'Editor Manual' : 'Conferência')}</h2>
                        <button onClick={onClose} className="p-1 rounded-full text-2xl leading-none hover:bg-accent">&times;</button>
                    </div>
                </div>
                 <div className="p-6">
                    {step === 'input' ? renderInputStep() : renderReviewStep()}
                 </div>
            </div>
        </div>
    );
};