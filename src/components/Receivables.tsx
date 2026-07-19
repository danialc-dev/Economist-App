"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { formatCurrency } from '@/lib/formatCurrency';
import { getLocalToday } from '@/lib/dateUtils';
import { IconCelebrate } from '@/lib/icons';

interface Debtor {
  id: string;
  name: string;
  current_balance: number; // Será um valor negativo, ex: -150.00
}

export default function Receivables() {
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Função para buscar quem está te devendo
  const fetchDebtors = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('vw_third_party_balances')
      .select('*')
      .order('current_balance', { ascending: true }); // Quem deve mais (mais negativo) aparece primeiro

    if (!error && data) {
      setDebtors(data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDebtors();
  }, []);

  // A Mágica do Pagamento (Atrito Zero)
  const handleSettleDebt = async (debtor: Debtor) => {
    // 1. Inverte o sinal. Se devia -150, vamos inserir +150
    const paymentAmount = Math.abs(debtor.current_balance);
    const today = getLocalToday();

    // 2. Insere a transação de "entrada"
    const { error } = await supabase
      .from('transactions')
      .insert([
        {
          description: `Acerto/Pagamento de ${debtor.name}`,
          amount: paymentAmount, // Valor positivo
          transaction_date: today,
          third_party_id: debtor.id,
          is_paid: true
        }
      ]);

    if (!error) {
      // 3. Atualiza a lista removendo a pessoa, já que a dívida zerou
      setDebtors(current => current.filter(d => d.id !== debtor.id));
    } else {
      alert('Erro ao registrar o pagamento.');
    }
  };

  if (isLoading) {
    return <div className="p-4 text-zinc-500 text-center">Carregando acertos...</div>;
  }

  if (debtors.length === 0) {
    return (
      <div className="w-full max-w-md mx-auto mb-6 bg-zinc-900/50 p-6 rounded-3xl border border-zinc-800/50 text-center">
        <div className="flex items-center justify-center gap-2 text-zinc-400">
          <IconCelebrate className="w-5 h-5 text-emerald-500" />
          <p>Ninguém está te devendo no momento.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto mb-8">
      <h2 className="text-xl font-semibold mb-4 text-zinc-300 px-1">Contas a Receber</h2>
      
      <div className="flex flex-col gap-3">
        {debtors.map((debtor) => (
          <div 
            key={debtor.id} 
            className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 flex items-center justify-between"
          >
            <div>
              <div className="text-zinc-200 font-medium">{debtor.name}</div>
              <div className="text-sm text-zinc-500 mt-1">
                Lançamentos na sua fatura
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              {/* Mostra o valor em módulo (sem o sinal de menos) */}
              <div className="text-xl font-bold text-red-400">
                {formatCurrency(Math.abs(debtor.current_balance))}
              </div>
              
              <button
                onClick={() => handleSettleDebt(debtor)}
                className="bg-zinc-800 hover:bg-emerald-600 text-zinc-300 hover:text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors active:scale-95"
              >
                Dar Baixa
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
