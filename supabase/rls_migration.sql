-- ============================================================
-- MEU CAIXA — Migração de RLS e Autenticação
-- Execute no SQL Editor do Supabase APÓS ter criado as tabelas
-- com o schema.sql anterior.
-- ============================================================

-- ============================================================
-- PARTE 1: Adicionar coluna user_id em todas as tabelas
-- ============================================================
-- ATENÇÃO: Se você tiver dados de teste, a opção 1A trunca tudo
-- e recomeça limpo. Se quiser preservar dados, use a 1B.

-- ── OPÇÃO 1A (Recomendada para dev): Limpa e recria limpo ──
TRUNCATE TABLE transactions, installments, expected_incomes, goals, categories, third_parties CASCADE;

ALTER TABLE third_parties    ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id);
ALTER TABLE categories       ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id);
ALTER TABLE goals             ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id);
ALTER TABLE expected_incomes  ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id);
ALTER TABLE installments      ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id);
ALTER TABLE transactions      ADD COLUMN IF NOT EXISTS user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id);

-- ── OPÇÃO 1B (Se quiser preservar dados): Adiciona nullable, popula, depois torna NOT NULL ──
-- ALTER TABLE third_parties    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
-- ALTER TABLE categories       ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
-- ALTER TABLE goals             ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
-- ALTER TABLE expected_incomes  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
-- ALTER TABLE installments      ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
-- ALTER TABLE transactions      ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
-- -- Rode este UPDATE substituindo pelo seu UUID (pego em Authentication > Users no Supabase):
-- UPDATE third_parties    SET user_id = 'SEU-UUID-AQUI' WHERE user_id IS NULL;
-- UPDATE categories       SET user_id = 'SEU-UUID-AQUI' WHERE user_id IS NULL;
-- UPDATE goals             SET user_id = 'SEU-UUID-AQUI' WHERE user_id IS NULL;
-- UPDATE expected_incomes  SET user_id = 'SEU-UUID-AQUI' WHERE user_id IS NULL;
-- UPDATE installments      SET user_id = 'SEU-UUID-AQUI' WHERE user_id IS NULL;
-- UPDATE transactions      SET user_id = 'SEU-UUID-AQUI' WHERE user_id IS NULL;
-- -- Depois torna NOT NULL:
-- ALTER TABLE third_parties    ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE categories       ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE goals             ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE expected_incomes  ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE installments      ALTER COLUMN user_id SET NOT NULL;
-- ALTER TABLE transactions      ALTER COLUMN user_id SET NOT NULL;

-- ============================================================
-- PARTE 2: Reativar Row-Level Security em todas as tabelas
-- ============================================================

ALTER TABLE third_parties    ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories       ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals             ENABLE ROW LEVEL SECURITY;
ALTER TABLE expected_incomes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE installments      ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions      ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PARTE 3: Criar Políticas (Policies) — 1 usuário = 1 universo
-- ============================================================

-- Limpa políticas antigas se existirem (seguro rodar mais de uma vez)
DROP POLICY IF EXISTS "own_select" ON third_parties;
DROP POLICY IF EXISTS "own_insert" ON third_parties;
DROP POLICY IF EXISTS "own_update" ON third_parties;
DROP POLICY IF EXISTS "own_delete" ON third_parties;

DROP POLICY IF EXISTS "own_select" ON categories;
DROP POLICY IF EXISTS "own_insert" ON categories;
DROP POLICY IF EXISTS "own_update" ON categories;
DROP POLICY IF EXISTS "own_delete" ON categories;

DROP POLICY IF EXISTS "own_select" ON goals;
DROP POLICY IF EXISTS "own_insert" ON goals;
DROP POLICY IF EXISTS "own_update" ON goals;
DROP POLICY IF EXISTS "own_delete" ON goals;

DROP POLICY IF EXISTS "own_select" ON expected_incomes;
DROP POLICY IF EXISTS "own_insert" ON expected_incomes;
DROP POLICY IF EXISTS "own_update" ON expected_incomes;
DROP POLICY IF EXISTS "own_delete" ON expected_incomes;

DROP POLICY IF EXISTS "own_select" ON installments;
DROP POLICY IF EXISTS "own_insert" ON installments;
DROP POLICY IF EXISTS "own_update" ON installments;
DROP POLICY IF EXISTS "own_delete" ON installments;

DROP POLICY IF EXISTS "own_select" ON transactions;
DROP POLICY IF EXISTS "own_insert" ON transactions;
DROP POLICY IF EXISTS "own_update" ON transactions;
DROP POLICY IF EXISTS "own_delete" ON transactions;

-- ── third_parties ──
CREATE POLICY "own_select" ON third_parties FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_insert" ON third_parties FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_update" ON third_parties FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_delete" ON third_parties FOR DELETE USING (auth.uid() = user_id);

-- ── categories ──
CREATE POLICY "own_select" ON categories FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_insert" ON categories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_update" ON categories FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_delete" ON categories FOR DELETE USING (auth.uid() = user_id);

-- ── goals ──
CREATE POLICY "own_select" ON goals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_insert" ON goals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_update" ON goals FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_delete" ON goals FOR DELETE USING (auth.uid() = user_id);

-- ── expected_incomes ──
CREATE POLICY "own_select" ON expected_incomes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_insert" ON expected_incomes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_update" ON expected_incomes FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_delete" ON expected_incomes FOR DELETE USING (auth.uid() = user_id);

-- ── installments ──
CREATE POLICY "own_select" ON installments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_insert" ON installments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_update" ON installments FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_delete" ON installments FOR DELETE USING (auth.uid() = user_id);

-- ── transactions ──
CREATE POLICY "own_select" ON transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_insert" ON transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_update" ON transactions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_delete" ON transactions FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- PARTE 4: Corrigir o Trigger de Parcelamento para herdar user_id
-- O trigger fn_generate_installment_transactions precisa propagar
-- o user_id da installment para as transactions geradas.
-- ============================================================

CREATE OR REPLACE FUNCTION fn_generate_installment_transactions()
RETURNS TRIGGER AS $$
DECLARE
  base_amount       NUMERIC(10,2);
  first_amount      NUMERIC(10,2);
  total_cents       BIGINT;
  base_cents        BIGINT;
  remainder_cents   BIGINT;
  i                 INTEGER;
  target_date       DATE;
BEGIN
  total_cents     := ROUND(NEW.total_amount * 100)::BIGINT;
  base_cents      := total_cents / NEW.installment_count;
  remainder_cents := total_cents - (base_cents * NEW.installment_count);

  base_amount  := base_cents / 100.0;
  first_amount := (base_cents + remainder_cents) / 100.0;

  FOR i IN 1..NEW.installment_count LOOP
    target_date := (NEW.start_date + ((i - 1) || ' months')::INTERVAL)::DATE;

    INSERT INTO transactions (
      description,
      amount,
      transaction_date,
      is_paid,
      category_id,
      third_party_id,
      installment_id,
      user_id        -- ← herdado da installment
    ) VALUES (
      NEW.description || ' (' || i || '/' || NEW.installment_count || ')',
      -(CASE WHEN i = 1 THEN first_amount ELSE base_amount END),
      target_date,
      CASE WHEN target_date <= CURRENT_DATE THEN TRUE ELSE FALSE END,
      NEW.category_id,
      NEW.third_party_id,
      NEW.id,
      NEW.user_id    -- ← propaga o dono
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
