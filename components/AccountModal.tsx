
import type { FC } from 'react';
import React, { useState, useMemo, useEffect } from 'react';
import type { ChartAccount, AccountNature } from '../types';
import { Button } from './ui';


interface AccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (account: Omit<ChartAccount, 'id' | 'code' | 'children'>) => void;
    accounts: ChartAccount[];
}

const initialFormData = {
    name: '',
    parentId: '',
    type: 'ATIVO' as ChartAccount['type'],
    isAnalytic: true,
    isReducer: false,
};

export const AccountModal: FC<AccountModalProps> = ({ isOpen, onClose, onSave, accounts }) => {
    const [formData, setFormData] = useState(initialFormData);

    useEffect(() => {
        if(isOpen) {
            setFormData(initialFormData);
        }
    }, [isOpen]);

    const parentAccounts = useMemo(() => {
        return accounts.filter(acc => !acc.isAnalytic).sort((a,b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    }, [accounts]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        
        if (name === 'parentId') {
            const parent = accounts.find(a => a.id === value);
            if(parent) {
                setFormData(prev => ({ ...prev, parentId: value, type: parent.type }));
            }
        } else if (name === 'isAnalytic') {
             setFormData(prev => ({ ...prev, isAnalytic: value === 'true', isReducer: value === 'false' ? false : prev.isReducer })); // Can't be reducer if not analytic
        } else if (type === 'checkbox') {
            setFormData(prev => ({ ...prev, [name]: checked }));
        }
        else {
             setFormData(prev => ({ ...prev, [name]: value as any }));
        }
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!formData.name || !formData.parentId) {
            alert("Por favor, preencha todos os campos.");
            return;
        }

        const newAccountData = {
            name: formData.name,
            parentId: formData.parentId,
            type: formData.type,
            isAnalytic: formData.isAnalytic,
            isActive: true,
            isReducer: formData.isReducer,
        };
        
        onSave(newAccountData);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-card text-card-foreground rounded-xl shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b border-border">
                    <h2 className="text-xl font-bold">Adicionar Nova Conta</h2>
                </div>
                
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                     <div>
                        <label htmlFor="parentId" className="label-style">Conta Pai (Grupo)</label>
                        <select name="parentId" value={formData.parentId} onChange={handleChange} className="input-field" required>
                            <option value="" disabled>Selecione um grupo</option>
                            {parentAccounts.map(acc => <option key={acc.id} value={acc.id}>{acc.code} - {acc.name}</option>)}
                        </select>
                         <p className="text-xs text-muted-foreground mt-1">A nova conta será criada dentro deste grupo.</p>
                    </div>

                    <div>
                        <label htmlFor="name" className="label-style">Nome da Conta</label>
                        <input type="text" name="name" value={formData.name} onChange={handleChange} className="input-field" required autoFocus/>
                    </div>
                    
                    <div>
                        <span className="label-style">Tipo de Conta</span>
                        <div className="flex gap-4 mt-2">
                             <label className="flex items-center">
                                <input type="radio" name="isAnalytic" value="true" checked={formData.isAnalytic} onChange={handleChange} className="form-radio text-primary" />
                                <span className="ml-2 text-sm">Analítica (recebe lançamentos)</span>
                            </label>
                             <label className="flex items-center">
                                <input type="radio" name="isAnalytic" value="false" checked={!formData.isAnalytic} onChange={handleChange} className="form-radio text-primary" />
                                <span className="ml-2 text-sm">Sintética (agrupadora)</span>
                            </label>
                        </div>
                    </div>
                    
                    {formData.isAnalytic && (
                        <div className="pt-2">
                             <label className="flex items-center">
                                <input type="checkbox" name="isReducer" checked={formData.isReducer} onChange={handleChange} className="form-checkbox h-4 w-4 rounded text-primary focus:ring-primary" />
                                <span className="ml-2 text-sm">É uma conta redutora?</span>
                            </label>
                            <p className="text-xs text-muted-foreground mt-1 ml-6">Ex: Depreciação Acumulada. Contas redutoras de Ativo/Despesa têm natureza credora.</p>
                        </div>
                    )}
                    
                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="ghost" onClick={onClose}>
                            Cancelar
                        </Button>
                        <Button type="submit">
                            Criar Conta
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};