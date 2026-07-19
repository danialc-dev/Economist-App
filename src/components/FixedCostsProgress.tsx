"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatCurrency } from '@/lib/formatCurrency';

interface FixedCost {
  id: string;
  name: string;
  expected_amount: number;
  current_spent: number;
  progress_percentage: number;
  is_overbudget: boolean;
}

export default function FixedCostsProgress() {
  const [costs, setCosts] = useState<FixedCost[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchProgress() {
      const { data, error } = await supabase
        .from('vw_fixed_costs_progress')
        .select('*')
        .order('progress_percentage', { ascending: false });

      if (!error && data) {
        setCosts(data);
      }
      setIsLoading(false);
    }
    fetchProgress();
  }, []);

  if (isLoading) {
    return <div className="w-full max-w-md mx-auto h-32 animate-pulse bg-zinc-900 rounded-3xl mb-6" />;
  }

  if (costs.length === 0) return null;

  return (
    <div className="w-full max-w-md mx-auto mb-8 bg-zinc-900 p-6 rounded-3xl border border-zinc-800">
      <h2 className="text-base font-semibold mb-5 text-zinc-300 uppercase tracking-wider text-xs">
        Custos Fixos
      </h2>

      <div className="flex flex-col gap-5">
        {costs.map((cost) => {
          const isEmpty = cost.current_spent === 0;
          return (
            <div key={cost.id} className="flex flex-col gap-2">
              {/* Header da barra */}
              <div className="flex justify-between items-end">
                <span className="text-sm font-medium text-zinc-200">{cost.name}</span>
                <div className="text-right">
                  <span className={`text-sm font-bold ${
                    cost.is_overbudget ? 'text-red-400' : isEmpty ? 'text-zinc-600' : 'text-zinc-100'
                  }`}>
                    {formatCurrency(cost.current_spent)}
                  </span>
                  <span className="text-xs text-zinc-600 ml-1">
                    / {formatCurrency(cost.expected_amount)}
                  </span>
                </div>
              </div>

              {/* Barra de progresso */}
              <div className={`h-2 w-full rounded-full overflow-hidden ${
                isEmpty ? 'border border-dashed border-zinc-700 bg-transparent' : 'bg-zinc-800'
              }`}>
                {!isEmpty && (
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      cost.is_overbudget
                        ? 'bg-red-500'
                        : cost.progress_percentage >= 90
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(cost.progress_percentage, 100)}%` }}
                  />
                )}
              </div>

              {/* Percentual */}
              {!isEmpty && (
                <div className={`text-xs text-right ${
                  cost.is_overbudget ? 'text-red-400' : 'text-zinc-500'
                }`}>
                  {cost.progress_percentage.toFixed(0)}%
                  {cost.is_overbudget && ' — acima do limite!'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
