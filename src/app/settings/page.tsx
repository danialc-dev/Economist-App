"use client";
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { IconWallet, IconTag, IconTarget, IconPeople } from '@/lib/icons';

export const dynamic = 'force-dynamic';

// ─── Types ───────────────────────────────────────────────
interface ExpectedIncome {
  id: string;
  name: string;
  expected_amount: number;
  type: 'fixed' | 'variable';
  is_active: boolean;
}

interface Category {
  id: string;
  name: string;
  expected_amount: number;
  is_fixed_cost: boolean;
  color: string;
}

interface Goal {
  id: string;
  name: string;
  target_value: number;
  allocation_type: 'fixed' | 'percentage';
  is_active: boolean;
}

interface ThirdParty {
  id: string;
  name: string;
}

type TabId = 'incomes' | 'costs' | 'goals' | 'people';

const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'incomes', label: 'Rendas',   icon: <IconWallet className="w-4 h-4" /> },
  { id: 'costs',   label: 'Custos',   icon: <IconTag className="w-4 h-4" /> },
  { id: 'goals',   label: 'Metas',    icon: <IconTarget className="w-4 h-4" /> },
  { id: 'people',  label: 'Pessoas',  icon: <IconPeople className="w-4 h-4" /> },
];

// ─── Helper: Input field ───────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-zinc-400 font-medium uppercase tracking-wider">{label}</label>
      {children}
    </div>
  );
}

const inputClass = "w-full p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-zinc-100 outline-none focus:ring-2 focus:ring-emerald-500 transition-all";

// ─── SettingsPage ─────────────────────────────────────
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('incomes');

  // ── Incomes State ──
  const [incomes, setIncomes] = useState<ExpectedIncome[]>([]);
  const [newIncomeName, setNewIncomeName] = useState('');
  const [newIncomeAmount, setNewIncomeAmount] = useState('');
  const [newIncomeType, setNewIncomeType] = useState<'fixed' | 'variable'>('fixed');

  // ── Costs State ──
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCostName, setNewCostName] = useState('');
  const [newCostAmount, setNewCostAmount] = useState('');

  // ── Goals State ──
  const [goals, setGoals] = useState<Goal[]>([]);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalValue, setNewGoalValue] = useState('');
  const [newGoalType, setNewGoalType] = useState<'fixed' | 'percentage'>('fixed');

  // ── People State ──
  const [people, setPeople] = useState<ThirdParty[]>([]);
  const [newPersonName, setNewPersonName] = useState('');

  const [isSaving, setIsSaving] = useState(false);

  async function fetchAll() {
    const [incomeRes, catRes, goalRes, peopleRes] = await Promise.all([
      supabase.from('expected_incomes').select('*').order('name'),
      supabase.from('categories').select('*').eq('is_fixed_cost', true).order('name'),
      supabase.from('goals').select('*').order('name'),
      supabase.from('third_parties').select('*').order('name'),
    ]);
    if (incomeRes.data) setIncomes(incomeRes.data);
    if (catRes.data) setCategories(catRes.data);
    if (goalRes.data) setGoals(goalRes.data);
    if (peopleRes.data) setPeople(peopleRes.data);
  }

  // ── Fetch all data on mount ──
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAll();
  }, []);

  // ── INCOMES CRUD ──
  async function addIncome() {
    if (!newIncomeName || !newIncomeAmount) return;
    setIsSaving(true);
    const { data } = await supabase.from('expected_incomes').insert([{
      name: newIncomeName,
      expected_amount: parseFloat(newIncomeAmount.replace(',', '.')),
      type: newIncomeType,
    }]).select().single();
    if (data) setIncomes(prev => [...prev, data]);
    setNewIncomeName(''); setNewIncomeAmount('');
    setIsSaving(false);
  }

  async function deleteIncome(id: string) {
    setIncomes(prev => prev.filter(i => i.id !== id));
    await supabase.from('expected_incomes').delete().eq('id', id);
  }

  // ── COSTS CRUD ──
  async function addCost() {
    if (!newCostName || !newCostAmount) return;
    setIsSaving(true);
    const { data } = await supabase.from('categories').insert([{
      name: newCostName,
      is_fixed_cost: true,
      expected_amount: parseFloat(newCostAmount.replace(',', '.')),
    }]).select().single();
    if (data) setCategories(prev => [...prev, data]);
    setNewCostName(''); setNewCostAmount('');
    setIsSaving(false);
  }

  async function deleteCost(id: string) {
    setCategories(prev => prev.filter(c => c.id !== id));
    await supabase.from('categories').delete().eq('id', id);
  }

  // ── GOALS CRUD ──
  async function addGoal() {
    if (!newGoalName || !newGoalValue) return;
    setIsSaving(true);
    const { data } = await supabase.from('goals').insert([{
      name: newGoalName,
      target_value: parseFloat(newGoalValue.replace(',', '.')),
      allocation_type: newGoalType,
    }]).select().single();
    if (data) setGoals(prev => [...prev, data]);
    setNewGoalName(''); setNewGoalValue('');
    setIsSaving(false);
  }

  async function deleteGoal(id: string) {
    setGoals(prev => prev.filter(g => g.id !== id));
    await supabase.from('goals').delete().eq('id', id);
  }

  // ── PEOPLE CRUD ──
  async function addPerson() {
    if (!newPersonName) return;
    setIsSaving(true);
    const { data } = await supabase.from('third_parties').insert([{ name: newPersonName }]).select().single();
    if (data) setPeople(prev => [...prev, data]);
    setNewPersonName('');
    setIsSaving(false);
  }

  async function deletePerson(id: string) {
    setPeople(prev => prev.filter(p => p.id !== id));
    await supabase.from('third_parties').delete().eq('id', id);
  }

  // ─── Render ───────────────────────────────────────────
  return (
    <div className="w-full max-w-md mx-auto p-4 pt-8 text-zinc-100">
      <h1 className="text-2xl font-bold mb-6 text-zinc-100">Configurações</h1>

      {/* Tab Bar */}
      <div className="flex gap-1 bg-zinc-900 p-1 rounded-2xl mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 px-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center justify-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-emerald-600 text-white shadow'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Rendas ── */}
      {activeTab === 'incomes' && (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-zinc-500">Cadastre sua renda esperada para o mês. O app usa esse valor para calcular metas percentuais.</p>

          {incomes.map((income) => (
            <div key={income.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <div className="font-medium text-zinc-100">{income.name}</div>
                <div className="text-sm text-zinc-400 mt-0.5">
                  R$ {income.expected_amount.toFixed(2)}
                  <span className="ml-2 text-[10px] uppercase tracking-wider bg-zinc-800 px-1.5 py-0.5 rounded">
                    {income.type === 'fixed' ? 'fixo' : 'variável'}
                  </span>
                </div>
              </div>
              <button onClick={() => deleteIncome(income.id)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 active:scale-90 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          ))}

          <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col gap-3">
            <p className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Nova Renda</p>
            <Field label="Nome"><input value={newIncomeName} onChange={e => setNewIncomeName(e.target.value)} placeholder="Ex: Salário CLT" className={inputClass} /></Field>
            <Field label="Valor Mensal (R$)"><input value={newIncomeAmount} onChange={e => setNewIncomeAmount(e.target.value)} placeholder="4500,00" inputMode="decimal" className={inputClass} /></Field>
            <Field label="Tipo">
              <select value={newIncomeType} onChange={e => setNewIncomeType(e.target.value as 'fixed' | 'variable')} className={inputClass}>
                <option value="fixed">Fixo (garante esse valor)</option>
                <option value="variable">Variável (estimativa)</option>
              </select>
            </Field>
            <button onClick={addIncome} disabled={isSaving} className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl active:scale-95 transition-all disabled:opacity-50">
              + Adicionar Renda
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Custos Fixos ── */}
      {activeTab === 'costs' && (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-zinc-500">Defina o orçamento mensal de cada custo fixo. As barras de progresso mostrarão quanto já foi consumido.</p>

          {categories.map((cat) => (
            <div key={cat.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <div className="font-medium text-zinc-100">{cat.name}</div>
                <div className="text-sm text-zinc-400 mt-0.5">Limite: R$ {cat.expected_amount.toFixed(2)}</div>
              </div>
              <button onClick={() => deleteCost(cat.id)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 active:scale-90 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          ))}

          <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col gap-3">
            <p className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Novo Custo Fixo</p>
            <Field label="Nome"><input value={newCostName} onChange={e => setNewCostName(e.target.value)} placeholder="Ex: Faculdade" className={inputClass} /></Field>
            <Field label="Orçamento Mensal (R$)"><input value={newCostAmount} onChange={e => setNewCostAmount(e.target.value)} placeholder="800,00" inputMode="decimal" className={inputClass} /></Field>
            <button onClick={addCost} disabled={isSaving} className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl active:scale-95 transition-all disabled:opacity-50">
              + Adicionar Custo Fixo
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Metas ── */}
      {activeTab === 'goals' && (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-zinc-500">Metas são valores &quot;blindados&quot; — retirados da sua renda antes de calcular o que sobra para o mês.</p>

          {goals.map((goal) => (
            <div key={goal.id} className="bg-emerald-950/30 border border-emerald-900/50 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <div className="font-medium text-emerald-100">{goal.name}</div>
                <div className="text-sm text-emerald-400/80 mt-0.5">
                  {goal.allocation_type === 'fixed'
                    ? `R$ ${goal.target_value.toFixed(2)}/mês`
                    : `${goal.target_value}% da renda`}
                </div>
              </div>
              <button onClick={() => deleteGoal(goal.id)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 active:scale-90 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          ))}

          <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col gap-3">
            <p className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Nova Meta</p>
            <Field label="Nome da Meta"><input value={newGoalName} onChange={e => setNewGoalName(e.target.value)} placeholder="Ex: Carro Novo" className={inputClass} /></Field>
            <Field label="Tipo de Retenção">
              <select value={newGoalType} onChange={e => setNewGoalType(e.target.value as 'fixed' | 'percentage')} className={inputClass}>
                <option value="fixed">Valor Fixo (R$)</option>
                <option value="percentage">Porcentagem da Renda (%)</option>
              </select>
            </Field>
            <Field label={newGoalType === 'fixed' ? 'Valor por mês (R$)' : 'Porcentagem (%)'}>
              <input value={newGoalValue} onChange={e => setNewGoalValue(e.target.value)}
                placeholder={newGoalType === 'fixed' ? '800,00' : '10'} inputMode="decimal" className={inputClass} />
            </Field>
            <button onClick={addGoal} disabled={isSaving} className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl active:scale-95 transition-all disabled:opacity-50">
              + Criar Meta
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Pessoas ── */}
      {activeTab === 'people' && (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-zinc-500">Pessoas cujos gastos passam no seu cartão. Esses valores não contam no seu orçamento pessoal.</p>

          {people.map((person) => (
            <div key={person.id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex items-center justify-between">
              <div className="font-medium text-zinc-100">{person.name}</div>
              <button onClick={() => deletePerson(person.id)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 active:scale-90 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          ))}

          <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col gap-3">
            <p className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Nova Pessoa</p>
            <Field label="Nome">
              <input value={newPersonName} onChange={e => setNewPersonName(e.target.value)} placeholder="Ex: Namorada" className={inputClass} />
            </Field>
            <button onClick={addPerson} disabled={isSaving} className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl active:scale-95 transition-all disabled:opacity-50">
              + Adicionar Pessoa
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
