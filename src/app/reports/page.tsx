"use client";
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  getMonthRange,
  getMonthLabel,
  getPreviousMonth,
  getNextMonth,
} from '@/lib/dateUtils';
import DonutChart from '@/components/reports/DonutChart';
import IncomeProgress from '@/components/reports/IncomeProgress';

export const dynamic = 'force-dynamic';

interface MonthlySummary {
  total_income: number;
  fixed_costs: number;
  variable_costs: number;
  installments: number;
  third_party_costs: number;
  goals_retention: number;
}

interface ExpectedIncome {
  expected_amount: number;
}

const CHART_COLORS = {
  fixed: '#6366f1',       // Índigo — Custos Fixos
  variable: '#f59e0b',    // Âmbar — Variáveis
  installments: '#8b5cf6', // Violeta — Parcelas
  thirdParty: '#64748b',  // Slate — Terceiros
  goals: '#10b981',       // Esmeralda — Metas
};

export default function ReportsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [expectedTotal, setExpectedTotal] = useState(0);
  const [goalsRetained, setGoalsRetained] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      const { firstDay, lastDay } = getMonthRange(year, month);

      // ── Busca o resumo da view mensal
      const { data: summaryData } = await supabase
        .from('vw_monthly_summary')
        .select('*')
        .gte('month', firstDay)
        .lte('month', lastDay)
        .maybeSingle();

      // ── Busca rendas esperadas (soma total)
      const { data: expectedData } = await supabase
        .from('expected_incomes')
        .select('expected_amount')
        .eq('is_active', true);

      // ── Busca metas ativas para calcular retenção dinâmica
      const { data: goalsData } = await supabase
        .from('goals')
        .select('target_value, allocation_type')
        .eq('is_active', true);

      const totalExpected = (expectedData as ExpectedIncome[] | null)?.reduce(
        (sum, e) => sum + Number(e.expected_amount), 0
      ) ?? 0;

      const realizedIncome = summaryData?.total_income ?? 0;

      const totalGoals = (goalsData ?? []).reduce((sum: number, g: { target_value: number; allocation_type: string }) => {
        if (g.allocation_type === 'fixed') return sum + Number(g.target_value);
        if (g.allocation_type === 'percentage') return sum + (realizedIncome * Number(g.target_value) / 100);
        return sum;
      }, 0);

      setSummary(summaryData ?? {
        total_income: 0,
        fixed_costs: 0,
        variable_costs: 0,
        installments: 0,
        third_party_costs: 0,
        goals_retention: 0,
      });
      setExpectedTotal(totalExpected);
      setGoalsRetained(totalGoals);
      setIsLoading(false);
    }

    fetchData();
  }, [year, month]);

  function goToPrev() {
    const prev = getPreviousMonth(year, month);
    setYear(prev.year);
    setMonth(prev.month);
  }

  function goToNext() {
    if (isCurrentMonth) return;
    const next = getNextMonth(year, month);
    setYear(next.year);
    setMonth(next.month);
  }

  const s = summary ?? {
    total_income: 0,
    fixed_costs: 0,
    variable_costs: 0,
    installments: 0,
    third_party_costs: 0,
    goals_retention: 0,
  };

  const totalSpent = s.fixed_costs + s.variable_costs + s.installments;
  const donutData = [
    { name: 'Custos Fixos', value: s.fixed_costs, color: CHART_COLORS.fixed },
    { name: 'Variáveis', value: s.variable_costs, color: CHART_COLORS.variable },
    { name: 'Parcelas', value: s.installments, color: CHART_COLORS.installments },
    { name: 'Terceiros', value: s.third_party_costs, color: CHART_COLORS.thirdParty },
    { name: 'Metas', value: goalsRetained, color: CHART_COLORS.goals },
  ];

  return (
    <div className="w-full max-w-md mx-auto p-4 pt-8 text-zinc-100">

      {/* ── Cabeçalho com Navegação de Mês ── */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-zinc-100">Relatórios</h1>
        <div className="flex items-center gap-3">
          <button onClick={goToPrev}
            className="w-9 h-9 flex items-center justify-center bg-zinc-800 rounded-xl text-zinc-300 active:scale-90 transition-transform">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" className="w-5 h-5" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span className="text-sm font-semibold text-zinc-300 min-w-[90px] text-center capitalize">
            {getMonthLabel(year, month)}
          </span>
          <button onClick={goToNext} disabled={isCurrentMonth}
            className="w-9 h-9 flex items-center justify-center bg-zinc-800 rounded-xl text-zinc-300 active:scale-90 transition-transform disabled:opacity-30">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" className="w-5 h-5" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4">
          <div className="h-56 bg-zinc-900 animate-pulse rounded-3xl" />
          <div className="h-32 bg-zinc-900 animate-pulse rounded-3xl" />
          <div className="h-24 bg-zinc-900 animate-pulse rounded-3xl" />
        </div>
      ) : (
        <div className="flex flex-col gap-5">

          {/* ── Card: Donut Chart ── */}
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl">
            <h2 className="text-base font-semibold text-zinc-300 mb-4">Divisão do Mês</h2>
            <DonutChart data={donutData} total={totalSpent + goalsRetained + s.third_party_costs} />
          </div>

          {/* ── Card: Renda Meta ── */}
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl">
            <h2 className="text-base font-semibold text-zinc-300 mb-4">Meta de Renda</h2>
            <IncomeProgress realized={s.total_income} expected={expectedTotal} />
          </div>

          {/* ── Card: Resumo em Números ── */}
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-3xl">
            <h2 className="text-base font-semibold text-zinc-300 mb-4">Resumo Financeiro</h2>
            <div className="flex flex-col gap-3">
              {[
                { label: 'Receitas', value: s.total_income, color: 'text-emerald-400' },
                { label: 'Custos Fixos', value: s.fixed_costs, color: 'text-indigo-400' },
                { label: 'Gastos Variáveis', value: s.variable_costs, color: 'text-amber-400' },
                { label: 'Parcelas', value: s.installments, color: 'text-violet-400' },
                { label: 'Gastos de Terceiros', value: s.third_party_costs, color: 'text-zinc-400' },
                { label: 'Metas Retidas', value: goalsRetained, color: 'text-emerald-400' },
              ].map(row => (
                <div key={row.label} className="flex justify-between items-center py-1 border-b border-zinc-800/50 last:border-0">
                  <span className="text-sm text-zinc-400">{row.label}</span>
                  <span className={`text-sm font-semibold ${row.color}`}>
                    R$ {Number(row.value).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Resultado líquido */}
            <div className="mt-4 pt-4 border-t border-zinc-700 flex justify-between items-center">
              <span className="font-bold text-zinc-200">Resultado Líquido</span>
              <span className={`text-lg font-bold ${
                s.total_income - totalSpent - goalsRetained >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}>
                R$ {(s.total_income - totalSpent - goalsRetained).toFixed(2)}
              </span>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
