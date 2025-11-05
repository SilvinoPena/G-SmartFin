import type { FC } from 'react';
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import type { ChartAccount } from '../types';
import { supabaseService } from '../services/api';
import { Icons } from '../components/Icons';
import { Button } from '../components/ui';
import { AccountModal } from '../components/AccountModal';

// Helper component for a single account row
const AccountRow: FC<{
    account: ChartAccount & { children?: (ChartAccount & { children?: ChartAccount[] })[] };
    level: number;
    onToggleActive: (id: string) => void;
    onUpdateName: (id: string, newName: string) => void;
    onDeleteAccount: (id: string) => void;
}> = ({ account, level, onToggleActive, onUpdateName, onDeleteAccount }) => {
    const [isExpanded, setIsExpanded] = useState(level < 2); // Auto-expand first two levels
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(account.name);
    
    const hasChildren = account.children && account.children.length > 0;

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setName(e.target.value);
    };

    const handleNameBlur = () => {
        setIsEditing(false);
        if (name.trim() !== '' && name.trim() !== account.name) {
            onUpdateName(account.id, name);
        } else {
            setName(account.name); // Revert if empty or unchanged
        }
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleNameBlur();
        } else if (e.key === 'Escape') {
            setIsEditing(false);
            setName(account.name);
        }
    };

    return (
        <>
            <div className={`flex items-center justify-between text-sm py-2 px-2 rounded-md ${!account.isActive ? 'text-muted-foreground/50 italic' : 'text-foreground'} hover:bg-accent`}>
                <div className="flex items-center flex-grow" style={{ paddingLeft: `${level * 24}px` }}>
                    {hasChildren ? (
                         <Icons.chevronRight
                            className={`w-4 h-4 mr-2 cursor-pointer transition-transform ${isExpanded ? 'rotate-90' : ''}`} 
                            onClick={() => setIsExpanded(!isExpanded)} 
                        />
                    ) : (
                       <span className="w-4 h-4 mr-2"></span>
                    )}
                    
                    <span className="font-mono text-xs w-24 text-muted-foreground">{account.code}</span>
                    
                    {isEditing && account.isAnalytic ? (
                        <input 
                            type="text"
                            value={name}
                            onChange={handleNameChange}
                            onBlur={handleNameBlur}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            className="bg-transparent border-b border-primary outline-none px-1 py-0 w-full"
                        />
                    ) : (
                        <span className={`font-medium ${!account.isAnalytic ? 'font-bold' : ''}`}>{account.name}</span>
                    )}
                    {account.isReducer && <span className="text-xs text-destructive ml-2">(Redutora)</span>}

                </div>
                <div className="flex items-center space-x-3 pr-2">
                    {account.isAnalytic && (
                         <button onClick={() => setIsEditing(true)} title="Editar nome" className="text-muted-foreground hover:text-primary">
                            <Icons.edit className="w-[14px] h-[14px]"/>
                        </button>
                    )}
                    {account.parentId && (
                         <button onClick={() => onDeleteAccount(account.id)} title="Excluir conta" className="text-muted-foreground hover:text-destructive">
                            <Icons.trash className="w-[14px] h-[14px]"/>
                        </button>
                    )}
                    {account.parentId && (
                        <button onClick={() => onToggleActive(account.id)} title={account.isActive ? 'Desativar' : 'Ativar'}>
                            {account.isActive ? <Icons.eye className="w-4 h-4 text-muted-foreground hover:text-green-500"/> : <Icons.eyeOff className="w-4 h-4 text-muted-foreground hover:text-yellow-500"/>}
                        </button>
                    )}
                </div>
            </div>
            {isExpanded && hasChildren && account.children?.map(child => (
                <AccountRow 
                    key={child.id} 
                    account={child} 
                    level={level + 1} 
                    onToggleActive={onToggleActive} 
                    onUpdateName={onUpdateName}
                    onDeleteAccount={onDeleteAccount}
                />
            ))}
        </>
    );
};


export const Accounts: FC = () => {
    const [accounts, setAccounts] = useState<ChartAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchAccounts = useCallback(async () => {
        setLoading(true);
        try {
            const fetchedAccounts = await supabaseService.getAccounts();
            setAccounts(fetchedAccounts);
        } catch (error) {
            console.error("Failed to fetch accounts:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAccounts();
    }, [fetchAccounts]);

    const accountTree = useMemo(() => {
        type AccountWithChildren = ChartAccount & { children: AccountWithChildren[] };
        const accountMap: { [key: string]: AccountWithChildren } = {};
        const roots: AccountWithChildren[] = [];

        const sortedAccounts = [...accounts].sort((a,b) => a.code.localeCompare(b.code, undefined, { numeric: true }));

        sortedAccounts.forEach(acc => {
            accountMap[acc.id] = { ...acc, children: [] };
        });

        sortedAccounts.forEach(acc => {
            if (acc.parentId && accountMap[acc.parentId]) {
                accountMap[acc.parentId].children.push(accountMap[acc.id]);
            } else {
                roots.push(accountMap[acc.id]);
            }
        });
        return roots;
    }, [accounts]);
    
    const handleSaveAccount = async (accountData: Omit<ChartAccount, 'id' | 'code' | 'children'>) => {
        const parent = accounts.find(a => a.id === accountData.parentId);
        if (!parent) {
            alert("Conta pai não encontrada.");
            return;
        }

        const siblings = accounts.filter(a => a.parentId === accountData.parentId);

        if (siblings.some(s => s.name.toLowerCase() === accountData.name.toLowerCase())) {
            alert("Já existe uma conta com este nome neste grupo.");
            return;
        }

        const lastSiblingCodePart = siblings.reduce((max, s) => {
            const parts = s.code.split('.');
            const lastPart = parseInt(parts[parts.length - 1], 10);
            return Math.max(max, isNaN(lastPart) ? 0 : lastPart);
        }, 0);
        
        const newCodePart = (lastSiblingCodePart + 1).toString().padStart(parent.code.includes('.') ? 2 : 1, '0');
        const newCode = `${parent.code}.${newCodePart}`;

        const newAccount: ChartAccount = {
            ...accountData,
            id: new Date().getTime().toString(),
            code: newCode,
        };
        
        await supabaseService.addAccount(newAccount);
        fetchAccounts(); // refetch all
        setIsModalOpen(false);
    };
    
    const handleUpdateName = async (id: string, newName: string) => {
        await supabaseService.updateAccountName(id, newName);
        fetchAccounts();
    };

    const handleToggleActive = async (id: string) => {
        await supabaseService.toggleAccountActive(id);
        fetchAccounts();
    };
    
    const handleDeleteAccount = async (id: string) => {
       if (window.confirm("Tem certeza que deseja excluir esta conta? Esta ação não pode ser desfeita.")) {
            const success = await supabaseService.deleteAccount(id);
            if (success) {
                fetchAccounts();
            }
       }
    };

    const handleExportClick = () => {
        const dataToExport = {
            type: 'g-finwise-accounts',
            version: '1.0',
            accounts: accounts,
        };
        const dataStr = JSON.stringify(dataToExport, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        const exportFileDefaultName = 'plano-de-contas.json';
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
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
                if (typeof text === 'string') {
                    const importedData = JSON.parse(text);
                    if (importedData?.type !== 'g-finwise-accounts' || !Array.isArray(importedData.accounts)) {
                        throw new Error("Arquivo de plano de contas inválido ou incompatível. Selecione um arquivo de contas exportado do G-FinWise.");
                    }
                    supabaseService.importAccounts(importedData.accounts);
                    fetchAccounts();
                }
            } catch (error) {
                alert(error instanceof Error ? error.message : 'Erro ao ler o arquivo. Certifique-se de que é um JSON válido.');
                console.error("Failed to parse JSON", error);
            }
        };
        reader.readAsText(file);
        event.target.value = ''; // Reset file input
    };


    return (
        <>
            <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
                <div className="flex flex-wrap gap-4 justify-between items-center mb-4 border-b pb-3 border-border">
                    <h1 className="text-2xl font-bold">Plano de Contas</h1>
                    <div className="flex gap-2">
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept=".json"
                            style={{ display: 'none' }}
                        />
                        <Button variant="outline" onClick={handleImportClick}>
                           <Icons.upload className="w-4 h-4 mr-2"/> Importar
                        </Button>
                        <Button variant="secondary" onClick={handleExportClick}>
                           <Icons.download className="w-4 h-4 mr-2"/> Exportar
                        </Button>
                        <Button onClick={() => setIsModalOpen(true)}>
                            + Nova Conta
                        </Button>
                    </div>
                </div>
                
                <div className="text-xs text-muted-foreground uppercase font-bold flex justify-between px-2 py-2 bg-secondary rounded-t-md">
                    <div className="flex items-center flex-grow pl-8">
                        <span className="w-24">Código</span>
                        <span>Nome da Conta</span>
                    </div>
                    <div className="pr-12">Ações</div>
                </div>
                
                <div className="space-y-1 mt-2">
                     {loading ? (
                        <p className="text-center p-8">Carregando plano de contas...</p>
                     ) : accountTree.map(rootAccount => (
                        <AccountRow 
                            key={rootAccount.id} 
                            account={rootAccount} 
                            level={0} 
                            onToggleActive={handleToggleActive}
                            onUpdateName={handleUpdateName}
                            onDeleteAccount={handleDeleteAccount}
                        />
                    ))}
                </div>
            </div>
            {isModalOpen && (
                <AccountModal 
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveAccount}
                    accounts={accounts}
                />
            )}
        </>
    );
};