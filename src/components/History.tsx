"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { getCurrentMonthRange, formatDateBR } from '@/lib/dateUtils';
import { formatCurrency } from '@/lib/formatCurrency';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  transaction_date: string;
  categories: { name: string }[] | null;
  third_parties: { name: string }[] | null;
}

export default function History() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHistory = async () => {
    setIsLoading(true);
    
    const { firstDay, lastDay } = getCurrentMonthRange();

    const { data, error } = await supabase
      .from('transactions')
      .select(`
        id, 
        description, 
        amount, 
        transaction_date,
        categories ( name ),
        third_parties ( name )
      `)
      .gte('transaction_date', firstDay)
      .lte('transaction_date', lastDay)
      .order('transaction_date', { ascending: false }) // Mais recentes primeiro
      .order('created_at', { ascending: false }); 

    if (!error && data) {
      setTransactions(data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchHistory();
  }, []);

  // Ação de Deleção Otimista (UX sem atrito)
  const handleDelete = async (id: string) => {
    // 1. Remove da tela imediatamente antes de esperar o banco (Optimistic UI)
    const previousState = [...transactions];
    setTransactions(current => current.filter(t => t.id !== id));

    // 2. Manda o comando pro Supabase
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error("Erro ao deletar:", error);
      alert("Falha ao deletar. Restaurando histórico.");
      // 3. Se falhar no banco, restaura o estado na tela
      setTransactions(previousState);
    }
  };

  if (isLoading) {
    return <div className="p-4 text-zinc-500 text-center">Buscando auditoria do mês...</div>;
  }

  return (
    <div className="w-full max-w-md mx-auto mb-20 bg-zinc-950">
      <h2 className="text-xl font-semibold mb-4 text-zinc-300 px-2">Histórico do Mês</h2>
      
      <div className="flex flex-col gap-3 overflow-y-auto scrollbar-hide">
        {transactions.map((tx) => {
          // Identifica se é receita (positivo) ou despesa (negativo)
          const isIncome = tx.amount > 0;
          const isThirdParty = tx.third_parties !== null;

          return (
            <div 
              key={tx.id} 
              className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 flex items-center justify-between group"
            >
              <div className="flex flex-col">
                <span className="text-zinc-100 font-medium">{tx.description}</span>
                <span className="text-xs text-zinc-500 mt-1 flex items-center gap-2">
                  {formatDateBR(tx.transaction_date)}
                  
                  {/* Badge de Terceiros */}
                  {isThirdParty && tx.third_parties && tx.third_parties.length > 0 && (
                    <span className="bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wider">
                      {tx.third_parties[0].name}
                    </span>
                  )}
                  
                  {/* Badge de Categoria */}
                  {!isThirdParty && tx.categories && tx.categories.length > 0 && (
                    <span className="text-zinc-400">
                      • {tx.categories[0].name}
                    </span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className={`font-bold ${isIncome ? 'text-emerald-400' : 'text-zinc-100'}`}>
                  {isIncome ? '+' : '-'} {formatCurrency(Math.abs(tx.amount))}
                </span>
                
                {/* Botão de deletar escondido, aparece no hover (no mobile, sempre visível ou via swipe) */}
                <button
                  onClick={() => handleDelete(tx.id)}
                  className="w-8 h-8 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 active:bg-red-500/20 transition-colors"
                  aria-label="Deletar transação"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                  </svg>
                </button>
              </div>
            </div>
          );
        })}
        
        {transactions.length === 0 && (
          <div className="text-center text-zinc-500 p-6">
            Nenhum lançamento encontrado neste mês.
          </div>
        )}
      </div>
    </div>
  );
}
