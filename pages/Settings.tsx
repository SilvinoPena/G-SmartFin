
import type { FC } from 'react';
import React from 'react';
import type { Theme, User } from '../types';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from '../components/ui';

interface SettingsProps {
  user: User;
  theme: Theme;
  toggleTheme: () => void;
}

export const Settings: FC<SettingsProps> = ({ user, theme, toggleTheme }) => {
  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold">Configurações</h1>

      <Card>
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
          <CardDescription>Gerencie as informações da sua conta.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Nome Completo</Label>
            <Input id="fullName" defaultValue={user.fullName} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" defaultValue={user.email} disabled />
          </div>
          <Button>Salvar Alterações</Button>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Aparência</CardTitle>
          <CardDescription>Personalize a aparência do aplicativo.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <Label>Tema</Label>
            <div className="flex items-center space-x-2">
                <span>{theme === 'light' ? 'Claro' : 'Escuro'}</span>
                <Button variant="outline" size="sm" onClick={toggleTheme}>
                   Mudar para {theme === 'light' ? 'Escuro' : 'Claro'}
                </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dados</CardTitle>
          <CardDescription>Gerencie os dados da sua aplicação.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <p className="font-medium">Exportar Backup</p>
                    <p className="text-sm text-muted-foreground">Exporte todas as suas transações e contas em formato JSON.</p>
                </div>
                <Button variant="secondary">Exportar JSON</Button>
            </div>
            <div className="flex items-center justify-between p-4 border border-destructive/50 bg-destructive/10 rounded-md">
                <div>
                    <p className="font-medium text-destructive">Restaurar Dados</p>
                    <p className="text-sm text-destructive/80">Esta ação é irreversível e apagará todos os seus dados.</p>
                </div>
                <Button variant="destructive">Resetar Banco</Button>
            </div>
        </CardContent>
      </Card>
    </div>
  );
};
