
import type { FC } from 'react';
import React from 'react';
import type { Transaction, Entry } from '../types';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui';

interface ImportReviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    dataToImport: { transactions: Transaction[], entries: Entry[] } | null;
}

export const ImportReviewModal: FC<ImportReviewModalProps> = ({ isOpen, onClose, onConfirm, dataToImport }) => {
    if (!isOpen) return null;

    const transactionCount = dataToImport?.transactions?.length || 0;
    const entryCount = dataToImport?.entries?.length || 0;

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4">
            <Card className="w-full max-w-md bg-background">
                <CardHeader>
                    <CardTitle>Revisar Importação</CardTitle>
                    <CardDescription>
                        Você está prestes a substituir todos os dados existentes. Por favor, confirme os conteúdos do arquivo.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2 text-sm">
                        <p><strong>Transações encontradas:</strong> {transactionCount}</p>
                        <p><strong>Lançamentos contábeis encontrados:</strong> {entryCount}</p>
                    </div>
                     <div className="mt-4 p-3 bg-destructive/10 border border-destructive/50 rounded-md text-destructive text-sm">
                        <strong>Aviso:</strong> Esta ação é irreversível e substituirá todos os dados atuais.
                    </div>
                    <div className="flex justify-end space-x-2 pt-6">
                        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
                        <Button variant="destructive" onClick={onConfirm} disabled={!dataToImport}>
                            Confirmar e Substituir
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
