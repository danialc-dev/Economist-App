"use client";
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

// ─── Helpers de ícone ──────────────────────────────────────
type IconFn = (active: boolean) => React.ReactNode;

function navIcon(active: boolean): string {
  return `w-6 h-6 transition-colors ${active ? 'text-emerald-500' : 'text-zinc-500'}`;
}

function labelClass(active: boolean): string {
  return `text-[10px] font-medium transition-colors ${active ? 'text-emerald-500' : 'text-zinc-500'}`;
}

// ─── Definição dos itens ──────────────────────────────────
const leftItems: { href: string; label: string; icon: IconFn }[] = [
  {
    href: '/',
    label: 'Início',
    icon: (active) => (
      <svg className={navIcon(active)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    href: '/history',
    label: 'Histórico',
    icon: (active) => (
      <svg className={navIcon(active)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      </svg>
    ),
  },
  {
    href: '/reports',
    label: 'Relatórios',
    icon: (active) => (
      <svg className={navIcon(active)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

const rightItems: { href: string; label: string; icon: IconFn }[] = [
  {
    href: '/settings',
    label: 'Config',
    icon: (active) => (
      <svg className={navIcon(active)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    href: '/profile',
    label: 'Perfil',
    icon: (active) => (
      <svg className={navIcon(active)} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
        <circle cx="12" cy="7" r="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

// ─── Componente ───────────────────────────────────────────
export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  if (pathname === '/login') return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-zinc-950/80 backdrop-blur-md border-t border-zinc-800/70 pb-8 pt-2 px-2">
      <div className="max-w-md mx-auto relative flex items-center w-full">

        {/* ── Grupo Esquerdo (3 itens) ── */}
        <div className="flex flex-1">
          {leftItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex-1 flex flex-col items-center justify-center gap-1 p-1 active:scale-95 transition-transform"
              >
                {item.icon(active)}
                <span className={labelClass(active)}>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* ── Espaçador para o FAB ── */}
        <div className="w-[72px] shrink-0"></div>

        {/* ── FAB Central (absoluto) ── */}
        <Link
          href="/add"
          className="absolute left-1/2 -translate-x-1/2 -top-6 flex flex-col items-center"
        >
          <div className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-emerald-900/50 border-4 border-zinc-950 transition-all active:scale-95 ${
            pathname === '/add' ? 'bg-emerald-500' : 'bg-emerald-600'
          }`}>
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </div>
        </Link>

        {/* ── Grupo Direito (Config + Perfil + Sair) ── */}
        <div className="flex flex-1">
          {rightItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex-1 flex flex-col items-center justify-center gap-1 p-1 active:scale-95 transition-transform"
              >
                {item.icon(active)}
                <span className={labelClass(active)}>{item.label}</span>
              </Link>
            );
          })}

          {/* Botão Sair — inline no grupo direito */}
          <button
            onClick={handleSignOut}
            className="flex-1 flex flex-col items-center justify-center gap-1 p-1 active:scale-95 transition-transform"
            aria-label="Sair da conta"
          >
            <svg className="w-6 h-6 text-zinc-500 transition-colors hover:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="text-[10px] font-medium text-zinc-500">Sair</span>
          </button>
        </div>

      </div>
    </nav>
  );
}
