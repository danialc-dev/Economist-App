"use client";
import { IconCheck } from '@/lib/icons';

interface IncomeProgressProps {
  realized: number;
  expected: number;
}

export default function IncomeProgress({ realized, expected }: IncomeProgressProps) {
  const pct = expected > 0 ? Math.min((realized / expected) * 100, 100) : 0;
  const isOver = realized >= expected;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-between items-end">
        <div>
          <div className="text-xs text-zinc-400 font-medium uppercase tracking-wider mb-1">Renda Realizada</div>
          <div className={`text-2xl font-bold ${isOver ? 'text-emerald-400' : 'text-zinc-100'}`}>
            R$ {realized.toFixed(2)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-zinc-500">Meta</div>
          <div className="text-sm text-zinc-400">R$ {expected.toFixed(2)}</div>
        </div>
      </div>

      {/* Barra de progresso */}
      <div className="h-3 w-full bg-zinc-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${isOver ? 'bg-emerald-500' : 'bg-emerald-600/70'}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex justify-between text-xs text-zinc-500">
        <span>{pct.toFixed(1)}% da meta atingida</span>
        {!isOver && (
          <span>Faltam R$ {(expected - realized).toFixed(2)}</span>
        )}
        {isOver && (
          <span className="text-emerald-500 flex items-center gap-1">
            <IconCheck className="w-3.5 h-3.5" />
            Meta batida!
          </span>
        )}
      </div>
    </div>
  );
}
