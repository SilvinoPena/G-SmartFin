
import type { FC, FormEvent } from 'react';
import React, { useState } from 'react';
import type { User } from '../types';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from '../components/ui';
import { Icons } from '../components/Icons';

interface AuthProps {
  onLogin: (user: User) => void;
}

export const Auth: FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    // In a real app, you would call Supabase Auth here.
    // For this MVP, we'll simulate a successful login.
    onLogin({
      id: 'usr_123',
      fullName: 'Usuário Teste',
      email: 'teste@gfinwise.com',
    });
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary/50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Icons.sparkles className="h-12 w-12 text-primary" />
          </div>
          <CardTitle>{isLogin ? 'Bem-vindo de volta!' : 'Crie sua conta'}</CardTitle>
          <CardDescription>
            {isLogin ? 'Acesse sua conta para gerenciar suas finanças.' : 'Comece a organizar suas finanças hoje.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Nome Completo</Label>
                <Input id="fullName" type="text" placeholder="Seu Nome Completo" required />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" placeholder="email@exemplo.com" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input id="password" type="password" placeholder="********" required />
            </div>
            {!isLogin && (
               <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Senha</Label>
                <Input id="confirmPassword" type="password" placeholder="********" required />
              </div>
            )}
            <Button type="submit" className="w-full">
              {isLogin ? 'Entrar' : 'Cadastrar'}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            {isLogin ? 'Não tem uma conta? ' : 'Já tem uma conta? '}
            <button onClick={() => setIsLogin(!isLogin)} className="underline text-primary">
              {isLogin ? 'Cadastre-se' : 'Faça login'}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
