"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';

type AuthMode = 'signin' | 'signup';

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setIsLoading(true);

    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setInfo('Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        // Força refresh do router para o middleware atualizar a sessão
        router.refresh();
        router.push('/');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      // Traduz as mensagens mais comuns do Supabase Auth
      if (msg.includes('Invalid login credentials')) {
        setError('E-mail ou senha incorretos.');
      } else if (msg.includes('Email not confirmed')) {
        setError('Confirme seu e-mail antes de entrar.');
      } else if (msg.includes('User already registered')) {
        setError('Este e-mail já possui uma conta. Faça login.');
      } else if (msg.includes('Password should be at least')) {
        setError('A senha precisa ter pelo menos 6 caracteres.');
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-6">
      {/* Marca */}
      <div className="text-center mb-10">
        <Image 
          src="/icon-192.png" 
          alt="Economist App Logo"
          width={80} 
          height={80} 
          className="rounded-2xl mx-auto mb-6 shadow-lg shadow-emerald-900/40"
        />
        <h1 className="text-3xl font-bold text-zinc-100 tracking-tight">Economist App</h1>
        <p className="text-zinc-500 text-sm mt-1">Controle financeiro de atrito zero</p>
      </div>

      {/* Card de formulário */}
      <div className="w-full max-w-sm bg-zinc-900 rounded-3xl border border-zinc-800 p-7 shadow-2xl">

        {/* Toggle de modo */}
        <div className="flex bg-zinc-950 border border-zinc-800 rounded-2xl p-1 gap-1 mb-6">
          <button
            type="button"
            onClick={() => { setMode('signin'); setError(''); setInfo(''); }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
              mode === 'signin'
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-500'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(''); setInfo(''); }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
              mode === 'signup'
                ? 'bg-zinc-800 text-zinc-100'
                : 'text-zinc-500'
            }`}
          >
            Criar conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* E-mail */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider px-1">
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              required
              autoComplete="email"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3.5 text-zinc-100 text-base outline-none focus:ring-2 focus:ring-emerald-500/60 transition-all placeholder:text-zinc-700"
            />
          </div>

          {/* Senha */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider px-1">
              Senha
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'Mín. 6 caracteres' : '••••••••'}
              required
              minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3.5 text-zinc-100 text-base outline-none focus:ring-2 focus:ring-emerald-500/60 transition-all placeholder:text-zinc-700"
            />
          </div>

          {/* Mensagem de erro */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 flex items-start gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                className="text-red-400 flex-shrink-0 mt-0.5">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p className="text-red-400 text-sm leading-snug">{error}</p>
            </div>
          )}

          {/* Mensagem de info (pós-cadastro) */}
          {info && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 flex items-start gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                className="text-emerald-400 flex-shrink-0 mt-0.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <p className="text-emerald-400 text-sm leading-snug">{info}</p>
            </div>
          )}

          {/* Botão de ação principal */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-1 bg-emerald-600 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-bold text-lg py-4 rounded-2xl active:scale-95 transition-all"
          >
            {isLoading
              ? 'Aguarde...'
              : mode === 'signin'
                ? 'Entrar'
                : 'Criar minha conta'}
          </button>
        </form>
      </div>

      <p className="text-zinc-700 text-xs mt-6 text-center max-w-xs">
        Seus dados são privados e protegidos por criptografia de ponta a ponta.
      </p>
    </div>
  );
}
