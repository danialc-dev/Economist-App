"use client";
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { getLocalToday } from '@/lib/dateUtils';
import { formatCurrency } from '@/lib/formatCurrency';
import { IconSparkle, IconInfo } from '@/lib/icons';

// ─── Types ─────────────────────────────────────────────────
interface ThirdParty { id: string; name: string; }
interface Category { id: string; name: string; is_fixed_cost: boolean; }
type EntryType = 'expense' | 'income';

// ─── Normaliza string: remove acentos + lowercase ──────────
function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// ─── Auto-match: encontra a melhor categoria para a descrição
function findBestCategory(description: string, categories: Category[]): string | null {
  if (!description || categories.length === 0) return null;
  const needle = normalize(description);

  // 1. Match exato
  const exact = categories.find(c => normalize(c.name) === needle);
  if (exact) return exact.id;

  // 2. Match parcial: o nome da categoria está contido na descrição OU vice-versa
  const partial = categories.find(c => {
    const catNorm = normalize(c.name);
    return needle.includes(catNorm) || catNorm.includes(needle);
  });
  if (partial) return partial.id;

  return null;
}

// ─── Componente ─────────────────────────────────────────────
export default function QuickAdd() {
  const [rawInput, setRawInput] = useState('');
  const [parsedData, setParsedData] = useState({ description: '', amount: 0 });
  const [entryType, setEntryType] = useState<EntryType>('expense');

  // Terceiros
  const [isThirdParty, setIsThirdParty] = useState(false);
  const [thirdPartyId, setThirdPartyId] = useState('');
  const [thirdParties, setThirdParties] = useState<ThirdParty[]>([]);

  // Categorias + auto-tag
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [autoTagged, setAutoTagged] = useState(false); // true quando a IA escolheu

  // Parcelamento
  const [isInstallment, setIsInstallment] = useState(false);
  const [installmentCount, setInstallmentCount] = useState(2);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  // ── FASE 1: Carrega terceiros + categorias ao montar ──
  useEffect(() => {
    async function loadData() {
      const [tpRes, catRes] = await Promise.all([
        supabase.from('third_parties').select('id, name').order('name'),
        supabase.from('categories').select('id, name, is_fixed_cost').order('name'),
      ]);
      if (tpRes.data)  setThirdParties(tpRes.data);
      if (catRes.data) setCategories(catRes.data);
    }
    loadData();
  }, []);



  // ── FASE 2: Smart Input + Auto-Tagging ──
  useEffect(() => {
    const match = rawInput.match(/^(.+?)\s+(\d+(?:[.,]\d{1,2})?)$/);
    if (match) {
      const desc = match[1].trim();
      const amount = parseFloat(match[2].replace(',', '.'));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setParsedData({ description: desc, amount });

      // Auto-tag apenas para despesas
      if (entryType === 'expense') {
        const matched = findBestCategory(desc, categories);
        if (matched) {
          setSelectedCategoryId(matched);
          setAutoTagged(true);
        } else {
          // Só reseta o auto-tag; mantém seleção manual caso o usuário já tenha escolhido
          setAutoTagged(false);
          if (!selectedCategoryId) setSelectedCategoryId('');
        }
      }
    } else {
      setParsedData({ description: rawInput, amount: 0 });
      setAutoTagged(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawInput, categories, entryType]);

  // Categoria selecionada (para exibir info)
  const selectedCategory = useMemo(
    () => categories.find(c => c.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId]
  );

  // ── Submit ──
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedData.amount === 0 || isSubmitting) return;

    setIsSubmitting(true);
    const today = getLocalToday();
    const isIncome = entryType === 'income';
    const catId = (!isIncome && selectedCategoryId) ? selectedCategoryId : null;

    try {
      if (!isIncome && isInstallment && installmentCount >= 2) {
        const { error } = await supabase.from('installments').insert([{
          description: parsedData.description,
          total_amount: parsedData.amount,
          installment_count: installmentCount,
          start_date: today,
          third_party_id: isThirdParty && thirdPartyId ? thirdPartyId : null,
          category_id: catId,
        }]);
        if (error) throw error;
      } else {
        const finalAmount = isIncome
          ? Math.abs(parsedData.amount)
          : -Math.abs(parsedData.amount);

        const { error } = await supabase.from('transactions').insert([{
          description: parsedData.description,
          amount: finalAmount,
          transaction_date: today,
          third_party_id: !isIncome && isThirdParty && thirdPartyId ? thirdPartyId : null,
          category_id: catId,
          is_paid: true,
        }]);
        if (error) throw error;
      }

      // Sucesso — reset
      setRawInput('');
      setIsThirdParty(false);
      setThirdPartyId('');
      setIsInstallment(false);
      setInstallmentCount(2);
      setSelectedCategoryId('');
      setAutoTagged(false);
      router.push('/');
    } catch (err: unknown) {
      console.error('Erro completo do Supabase:', JSON.stringify(err, null, 2));
      alert('Falha ao registrar lançamento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isIncome = entryType === 'income';

  function getSubmitLabel() {
    if (isSubmitting) return 'Salvando...';
    if (parsedData.amount === 0) return 'Digite o valor...';
    if (isIncome) return 'Registrar Entrada';
    if (isInstallment) return `Parcelar em ${installmentCount}x`;
    return 'Registrar Saída';
  }

  // ─── Render ─────────────────────────────────────────────
  return (
    <div className="w-full max-w-md mx-auto p-4 text-zinc-100 flex flex-col pt-10">
      <h2 className="text-xl font-semibold mb-6 text-zinc-400">Lançamento Rápido</h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">

        {/* ─── Segmented Control: Saída / Entrada ─── */}
        <div className="flex bg-zinc-900 border border-zinc-800 rounded-2xl p-1 gap-1">
          <button
            type="button"
            onClick={() => setEntryType('expense')}
            className={`flex-1 py-3 rounded-xl text-base font-bold transition-all active:scale-95 ${
              !isIncome
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'text-zinc-500'
            }`}
          >
            ↓ Saída
          </button>
          <button
            type="button"
            onClick={() => {
              setEntryType('income');
              setIsThirdParty(false);
              setThirdPartyId('');
              setIsInstallment(false);
              setSelectedCategoryId('');
              setAutoTagged(false);
            }}
            className={`flex-1 py-3 rounded-xl text-base font-bold transition-all active:scale-95 ${
              isIncome
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-zinc-500'
            }`}
          >
            ↑ Entrada
          </button>
        </div>

        {/* ─── Smart Input ─── */}
        <div className="relative">
          <input
            type="text"
            autoFocus
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={isIncome ? 'Ex: Salário 5000' : 'Ex: Gasolina 100'}
            className={`w-full bg-zinc-900 rounded-2xl text-3xl p-6 outline-none transition-all placeholder:text-zinc-700 border ${
              isIncome
                ? 'focus:ring-2 focus:ring-emerald-500 border-zinc-800'
                : 'focus:ring-2 focus:ring-red-500/50 border-zinc-800'
            }`}
            inputMode="text"
          />
          {parsedData.amount > 0 && (
            <div className={`absolute right-6 top-1/2 -translate-y-1/2 text-2xl font-bold ${
              isIncome ? 'text-emerald-400' : 'text-red-400'
            }`}>
              {isIncome ? '+' : '−'} {formatCurrency(parsedData.amount)}
            </div>
          )}
        </div>

        {/* ─── FASE 3: Dropdown de Categoria (só para Saída) ─── */}
        {!isIncome && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between px-1">
              <label className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                Categoria
              </label>
              {autoTagged && selectedCategory && (
                <span className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1">
                <IconSparkle className="w-3 h-3" />
                  Auto-detectada
                </span>
              )}
            </div>

            <select
              value={selectedCategoryId}
              onChange={(e) => {
                setSelectedCategoryId(e.target.value);
                setAutoTagged(false); // Usuário escolheu manualmente
              }}
              className="w-full p-3.5 bg-zinc-900 border border-zinc-800 rounded-2xl text-sm outline-none transition-all focus:ring-2 focus:ring-zinc-600 text-zinc-200"
            >
              <option value="">Sem categoria (variável)</option>
              {/* Custos Fixos */}
              {categories.filter(c => c.is_fixed_cost).length > 0 && (
                <optgroup label="── Custos Fixos ──">
                  {categories
                    .filter(c => c.is_fixed_cost)
                    .map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </optgroup>
              )}
              {/* Variáveis */}
              {categories.filter(c => !c.is_fixed_cost).length > 0 && (
                <optgroup label="── Variáveis ──">
                  {categories
                    .filter(c => !c.is_fixed_cost)
                    .map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </optgroup>
              )}
            </select>

            {/* Badge de custo fixo detectado */}
            {selectedCategory?.is_fixed_cost && (
              <p className="text-xs text-indigo-400 px-1 flex items-center gap-1.5">
                <IconInfo className="w-3.5 h-3.5 flex-shrink-0" />
                Custo fixo — entrará no progresso mensal
              </p>
            )}
          </div>
        )}

        {/* ─── Opções de Despesa: Terceiros + Parcelamento ─── */}
        {!isIncome && (
          <>
            {/* Switch: Gasto de terceiros */}
            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-medium">Gasto de terceiros?</span>
                <button
                  type="button"
                  onClick={() => { setIsThirdParty(!isThirdParty); setThirdPartyId(''); }}
                  className={`w-14 h-8 rounded-full transition-colors relative flex-shrink-0 ${isThirdParty ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                >
                  <div className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform ${isThirdParty ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>

              {isThirdParty && (
                <select
                  value={thirdPartyId}
                  onChange={(e) => setThirdPartyId(e.target.value)}
                  className="w-full p-3 bg-zinc-800 rounded-xl text-white outline-none border border-zinc-700"
                >
                  <option value="">Selecione quem foi...</option>
                  {thirdParties.map((tp) => (
                    <option key={tp.id} value={tp.id}>{tp.name}</option>
                  ))}
                </select>
              )}
            </div>

            {/* Switch: Parcelamento */}
            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-medium">Parcelar?</span>
                <button
                  type="button"
                  onClick={() => setIsInstallment(!isInstallment)}
                  className={`w-14 h-8 rounded-full transition-colors relative flex-shrink-0 ${isInstallment ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                >
                  <div className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform ${isInstallment ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>

              {isInstallment && (
                <div className="flex items-center gap-4">
                  <span className="text-zinc-400 text-sm flex-1">Número de parcelas:</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setInstallmentCount(Math.max(2, installmentCount - 1))}
                      className="w-9 h-9 bg-zinc-800 rounded-xl text-zinc-200 font-bold text-lg flex items-center justify-center active:scale-95 transition-transform"
                    >
                      −
                    </button>
                    <span className="text-xl font-bold text-emerald-400 w-8 text-center">{installmentCount}x</span>
                    <button
                      type="button"
                      onClick={() => setInstallmentCount(Math.min(36, installmentCount + 1))}
                      className="w-9 h-9 bg-zinc-800 rounded-xl text-zinc-200 font-bold text-lg flex items-center justify-center active:scale-95 transition-transform"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {isInstallment && parsedData.amount > 0 && (
                <div className="text-xs text-zinc-500 text-right">
                  {installmentCount}x de {formatCurrency(parsedData.amount / installmentCount)}
                </div>
              )}
            </div>
          </>
        )}

        {/* ─── Botão de Ação ─── */}
        <button
          type="submit"
          disabled={parsedData.amount === 0 || isSubmitting}
          className={`w-full mt-2 text-white font-bold text-xl py-5 rounded-2xl active:scale-95 transition-all disabled:bg-zinc-800 disabled:text-zinc-600 ${
            isIncome ? 'bg-emerald-600' : 'bg-red-500/80'
          }`}
        >
          {getSubmitLabel()}
        </button>

      </form>
    </div>
  );
}
