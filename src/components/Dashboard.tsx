"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatCurrency } from '@/lib/formatCurrency';
import { IconWarning } from '@/lib/icons';
import Link from 'next/link';

interface BudgetInsights {
  total_income: number;
  total_spent: number;
  fixed_costs: number;
  installments: number;
  variable_spent: number;
  total_goals: number;
  remaining_balance: number;
  days_remaining: number;
  daily_budget: number;
}

export default function Dashboard() {
  const [insights, setInsights] = useState<BudgetInsights | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchInsights() {
      const { data, error } = await supabase
        .from('vw_budget_insights')
        .select('*')
        .single();

      if (error) {
        if (error.code !== 'PGRST116') {
          console.error('Erro ao buscar insights:', error);
        }
        setInsights(null);
      } else {
        setInsights(data);
      }
      setIsLoading(false);
    }
    fetchInsights();
  }, []);

  if (isLoading) {
    return (
      <div className="w-full max-w-md mx-auto mb-8 space-y-4">
        <div className="h-44 animate-pulse bg-zinc-900 rounded-3xl" />
        <div className="grid grid-cols-2 gap-4">
          <div className="h-24 animate-pulse bg-zinc-900 rounded-2xl" />
          <div className="h-24 animate-pulse bg-zinc-900 rounded-2xl" />
        </div>
      </div>
    );
  }

  const safeInsights = insights ?? {
    total_income: 0,
    total_spent: 0,
    fixed_costs: 0,
    installments: 0,
    variable_spent: 0,
    daily_budget: 0,
    remaining_balance: 0,
    days_remaining: 30,
    total_goals: 0,
  };

  const hasIncome = safeInsights.total_income > 0;
  const isBudgetTight = hasIncome && safeInsights.daily_budget < 15;

  return (
    <div className="w-full max-w-md mx-auto mb-8 space-y-4">

      {/* ── Card Principal: Orçamento Diário ── */}
      <div className="bg-zinc-900 p-6 rounded-3xl border border-zinc-800 flex flex-col items-center justify-center text-center">
        <h2 className="text-zinc-400 font-medium mb-1">Para gastar hoje</h2>
        <div className={`text-6xl font-bold tracking-tight ${
          !hasIncome ? 'text-zinc-600' : isBudgetTight ? 'text-red-400' : 'text-emerald-400'
        }`}>
          <span className="text-3xl opacity-50 mr-1">R$</span>
          {safeInsights.daily_budget.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
        </div>
        <div className="text-zinc-500 text-sm mt-3">
          {safeInsights.days_remaining} dias restantes no mês
        </div>
      </div>

      {/* ── Alerta: Sem renda registrada ── */}
      {!hasIncome && (
        <Link href="/add" className="block">
          <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-2xl flex items-start gap-3 active:scale-95 transition-all">
            <IconWarning className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-amber-400 font-semibold text-sm">Nenhuma entrada registrada</p>
              <p className="text-amber-300/70 text-xs mt-0.5">
                Seu saldo e orçamento diário ficam zerados sem uma Receita. Toque aqui para lançar sua Renda do mês.
              </p>
            </div>
          </div>
        </Link>
      )}

      {/* ── Cards Secundários ── */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
          <h3 className="text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-1">
            Saldo Livre
          </h3>
          <div className={`text-2xl font-bold ${
            !hasIncome ? 'text-zinc-600' : safeInsights.remaining_balance < 0 ? 'text-red-400' : 'text-zinc-100'
          }`}>
            {formatCurrency(safeInsights.remaining_balance)}
          </div>
        </div>

        <div className="bg-emerald-950/30 p-4 rounded-2xl border border-emerald-900/50">
          <h3 className="text-emerald-500 text-xs font-semibold uppercase tracking-wider mb-1">
            Meta Protegida
          </h3>
          <div className={`text-2xl font-bold ${
            !hasIncome ? 'text-zinc-600' : 'text-emerald-100'
          }`}>
            {formatCurrency(safeInsights.total_goals)}
          </div>
        </div>
      </div>

    </div>
  );
}
