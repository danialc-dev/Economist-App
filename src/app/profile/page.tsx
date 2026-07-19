"use client";
import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

// ─── Tipos ────────────────────────────────────────────────
interface Toast {
  message: string;
  type: 'success' | 'error';
}

// ─── Sub-componente: Toast inline ─────────────────────────
function InlineToast({ toast }: { toast: Toast | null }) {
  if (!toast) return null;
  const isSuccess = toast.type === 'success';
  return (
    <div className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${
      isSuccess
        ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
        : 'bg-red-500/10 border border-red-500/20 text-red-400'
    }`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
        strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5">
        {isSuccess
          ? <polyline points="20 6 9 17 4 12" />
          : <><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></>
        }
      </svg>
      <span>{toast.message}</span>
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────
export default function ProfilePage() {
  const supabase = createClient();
  const router = useRouter();

  // Dados pessoais
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileToast, setProfileToast] = useState<Toast | null>(null);

  // Segurança
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordToast, setPasswordToast] = useState<Toast | null>(null);

  // ── Carrega dados do usuário ao montar ──
  const loadUser = useCallback(async () => {
    setLoadingProfile(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }
    setEmail(user.email ?? '');
    setDisplayName(user.user_metadata?.display_name ?? '');
    setLoadingProfile(false);
  }, [supabase, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUser();
  }, [loadUser]);

  // ── Auto-dismiss do toast após 4s ──
  useEffect(() => {
    if (!profileToast) return;
    const t = setTimeout(() => setProfileToast(null), 4000);
    return () => clearTimeout(t);
  }, [profileToast]);

  useEffect(() => {
    if (!passwordToast) return;
    const t = setTimeout(() => setPasswordToast(null), 4000);
    return () => clearTimeout(t);
  }, [passwordToast]);

  // ── Salva dados pessoais ──
  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileToast(null);

    const { error } = await supabase.auth.updateUser({
      email: email,
      data: { display_name: displayName },
    });

    if (error) {
      setProfileToast({ type: 'error', message: traduzeErro(error.message) });
    } else {
      setProfileToast({ type: 'success', message: 'Perfil atualizado com sucesso!' });
    }
    setSavingProfile(false);
  }

  // ── Troca de senha ──
  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordToast(null);

    if (newPassword !== confirmPassword) {
      setPasswordToast({ type: 'error', message: 'As senhas não coincidem.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordToast({ type: 'error', message: 'A senha precisa ter pelo menos 6 caracteres.' });
      return;
    }

    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      setPasswordToast({ type: 'error', message: traduzeErro(error.message) });
    } else {
      setPasswordToast({ type: 'success', message: 'Senha alterada com sucesso!' });
      setNewPassword('');
      setConfirmPassword('');
    }
    setSavingPassword(false);
  }

  // ─── Render ──────────────────────────────────────────────
  return (
    <div className="w-full max-w-md mx-auto px-4 pt-10 pb-28 text-zinc-100 flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-zinc-300">Meu Perfil</h1>

      {/* ── Skeleton de carregamento ── */}
      {loadingProfile ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-zinc-800/60 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* ══ Card: Dados Pessoais ══ */}
          <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-3 mb-1">
              {/* Avatar inicial */}
              <div className="w-12 h-12 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-xl select-none flex-shrink-0">
                {(displayName || email).charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-200">{displayName || 'Sem nome'}</p>
                <p className="text-xs text-zinc-500">{email}</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col gap-3">
              {/* Nome */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider px-1">
                  Nome de exibição
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Como você quer ser chamado?"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-zinc-100 text-sm outline-none focus:ring-2 focus:ring-emerald-500/60 transition-all placeholder:text-zinc-700"
                />
              </div>

              {/* E-mail */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider px-1">
                  E-mail
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-zinc-100 text-sm outline-none focus:ring-2 focus:ring-emerald-500/60 transition-all"
                />
                <p className="text-xs text-zinc-600 px-1">
                  Ao alterar o e-mail, um link de confirmação será enviado ao novo endereço.
                </p>
              </div>

              <InlineToast toast={profileToast} />

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full bg-emerald-600 disabled:bg-zinc-800 disabled:text-zinc-600 text-white font-bold py-3.5 rounded-2xl active:scale-95 transition-all text-sm"
              >
                {savingProfile ? 'Atualizando...' : 'Salvar dados'}
              </button>
            </form>
          </section>

          {/* ══ Card: Segurança ══ */}
          <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 flex flex-col gap-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-200">Segurança</h2>
              <p className="text-xs text-zinc-500 mt-0.5">Altere sua senha de acesso</p>
            </div>

            <form onSubmit={handleSavePassword} className="flex flex-col gap-3">
              {/* Nova senha */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider px-1">
                  Nova senha
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mín. 6 caracteres"
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-4 py-3 text-zinc-100 text-sm outline-none focus:ring-2 focus:ring-emerald-500/60 transition-all placeholder:text-zinc-700"
                />
              </div>

              {/* Confirmar senha */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider px-1">
                  Confirmar nova senha
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  minLength={6}
                  autoComplete="new-password"
                  className={`w-full bg-zinc-950 border rounded-2xl px-4 py-3 text-zinc-100 text-sm outline-none focus:ring-2 transition-all placeholder:text-zinc-700 ${
                    confirmPassword && confirmPassword !== newPassword
                      ? 'border-red-500/50 focus:ring-red-500/30'
                      : 'border-zinc-800 focus:ring-emerald-500/60'
                  }`}
                />
                {confirmPassword && confirmPassword !== newPassword && (
                  <p className="text-xs text-red-400 px-1">As senhas não coincidem.</p>
                )}
              </div>

              <InlineToast toast={passwordToast} />

              <button
                type="submit"
                disabled={savingPassword || !newPassword}
                className="w-full bg-zinc-800 hover:bg-zinc-700 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-200 font-bold py-3.5 rounded-2xl active:scale-95 transition-all text-sm"
              >
                {savingPassword ? 'Atualizando...' : 'Alterar senha'}
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}

// ─── Tradução de erros Supabase Auth ──────────────────────
function traduzeErro(msg: string): string {
  if (msg.includes('Email rate limit')) return 'Muitas tentativas. Aguarde alguns minutos.';
  if (msg.includes('Invalid login')) return 'Credenciais inválidas.';
  if (msg.includes('Password should be')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (msg.includes('User already registered')) return 'Este e-mail já está em uso.';
  if (msg.includes('New password should be different')) return 'A nova senha deve ser diferente da atual.';
  if (msg.includes('Email not confirmed')) return 'Confirme seu e-mail antes de continuar.';
  return msg;
}
