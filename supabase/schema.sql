-- ============================================================
-- MEU CAIXA — Schema Completo do Banco de Dados
-- Execute este script no SQL Editor do Supabase
-- ============================================================

-- Habilita a extensão UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABELAS BASE
-- ============================================================

-- Terceiros: pessoas cujos gastos passam no seu cartão
CREATE TABLE IF NOT EXISTS third_parties (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Categorias: tanto custos fixos quanto categorias variáveis
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  is_fixed_cost BOOLEAN DEFAULT FALSE,       -- TRUE = custo fixo com orçamento definido
  expected_amount NUMERIC(10, 2) DEFAULT 0,  -- Limite mensal esperado (para custos fixos)
  color VARCHAR(7) DEFAULT '#10b981',        -- Cor hex para gráficos
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Metas financeiras (ex: Carro Novo, Viagem)
CREATE TABLE IF NOT EXISTS goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  target_value NUMERIC(10, 2) NOT NULL,      -- Valor a reter por mês
  allocation_type VARCHAR(20) DEFAULT 'fixed' CHECK (allocation_type IN ('fixed', 'percentage')),
  -- 'fixed'      → retém R$ target_value fixo por mês
  -- 'percentage' → retém target_value% da renda realizada do mês
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rendas esperadas (estimativas mensais de entrada)
CREATE TABLE IF NOT EXISTS expected_incomes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,               -- Ex: "Salário CLT", "Freelance"
  expected_amount NUMERIC(10, 2) NOT NULL,
  type VARCHAR(20) DEFAULT 'fixed' CHECK (type IN ('fixed', 'variable')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Parcelamentos: registra compras parceladas
CREATE TABLE IF NOT EXISTS installments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  description VARCHAR(255) NOT NULL,
  total_amount NUMERIC(10, 2) NOT NULL,       -- Valor total da compra
  installment_count INTEGER NOT NULL,         -- Número de parcelas
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  third_party_id UUID REFERENCES third_parties(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transações: Single Source of Truth
-- Positivo = entrada (receita), Negativo = saída (despesa)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  description VARCHAR(255) NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,           -- Positivo=receita, Negativo=despesa
  transaction_date DATE NOT NULL,
  is_paid BOOLEAN DEFAULT TRUE,             -- FALSE = parcela futura ainda não debitada
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  third_party_id UUID REFERENCES third_parties(id) ON DELETE SET NULL,
  installment_id UUID REFERENCES installments(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance nas queries mensais
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_transactions_third_party ON transactions(third_party_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);

-- ============================================================
-- TRIGGER DE PARCELAMENTO
-- Ao inserir em installments, gera N linhas em transactions
-- projetando os meses para frente e alocando centavos
-- na primeira parcela.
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
  -- Calcula o valor base de cada parcela (divisão inteira em centavos)
  total_cents     := ROUND(NEW.total_amount * 100)::BIGINT;
  base_cents      := total_cents / NEW.installment_count;
  remainder_cents := total_cents - (base_cents * NEW.installment_count);

  base_amount  := base_cents / 100.0;
  -- Os centavos restantes vão para a primeira parcela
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
      installment_id
    ) VALUES (
      NEW.description || ' (' || i || '/' || NEW.installment_count || ')',
      -(CASE WHEN i = 1 THEN first_amount ELSE base_amount END),  -- sempre negativo
      target_date,
      CASE WHEN target_date <= CURRENT_DATE THEN TRUE ELSE FALSE END,
      NEW.category_id,
      NEW.third_party_id,
      NEW.id
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_generate_installments
  AFTER INSERT ON installments
  FOR EACH ROW
  EXECUTE FUNCTION fn_generate_installment_transactions();

-- ============================================================
-- VIEW 1: vw_budget_insights
-- Calcula o Orçamento Diário Livre para o mês corrente.
-- Fórmula: (Receitas - Despesas Pessoais - Retenção de Metas) / Dias Restantes no Mês
-- Gastos de terceiros são IGNORADOS (não saem do seu bolso)
-- ============================================================

CREATE OR REPLACE VIEW vw_budget_insights AS
WITH
  -- Renda realizada no mês (transações positivas pessoais)
  income AS (
    SELECT COALESCE(SUM(amount), 0) AS total_income
    FROM transactions
    WHERE amount > 0
      AND transaction_date >= DATE_TRUNC('month', CURRENT_DATE)
      AND transaction_date <= (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE
      AND third_party_id IS NULL
  ),
  -- Despesas pessoais do mês (sem contar gastos de terceiros)
  personal_expenses AS (
    SELECT COALESCE(SUM(ABS(amount)), 0) AS total_spent
    FROM transactions
    WHERE amount < 0
      AND transaction_date >= DATE_TRUNC('month', CURRENT_DATE)
      AND transaction_date <= (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE
      AND third_party_id IS NULL
      AND goal_id IS NULL
  ),
  -- Custos fixos do mês
  fixed AS (
    SELECT COALESCE(SUM(ABS(t.amount)), 0) AS fixed_costs
    FROM transactions t
    JOIN categories c ON t.category_id = c.id
    WHERE c.is_fixed_cost = TRUE
      AND t.amount < 0
      AND t.third_party_id IS NULL
      AND t.transaction_date >= DATE_TRUNC('month', CURRENT_DATE)
      AND t.transaction_date <= (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE
  ),
  -- Parcelas do mês
  inst AS (
    SELECT COALESCE(SUM(ABS(amount)), 0) AS installments
    FROM transactions
    WHERE installment_id IS NOT NULL
      AND amount < 0
      AND third_party_id IS NULL
      AND transaction_date >= DATE_TRUNC('month', CURRENT_DATE)
      AND transaction_date <= (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE
  ),
  -- Retenção de metas (calculada dinamicamente)
  goals_allocation AS (
    SELECT COALESCE(SUM(
      CASE
        WHEN g.allocation_type = 'fixed' THEN g.target_value
        WHEN g.allocation_type = 'percentage' THEN
          (SELECT total_income FROM income) * (g.target_value / 100.0)
        ELSE 0
      END
    ), 0) AS total_goals
    FROM goals g
    WHERE g.is_active = TRUE
  ),
  -- Gastos de terceiros no mês
  third_party AS (
    SELECT COALESCE(SUM(ABS(amount)), 0) AS third_party_spent
    FROM transactions
    WHERE amount < 0
      AND third_party_id IS NOT NULL
      AND transaction_date >= DATE_TRUNC('month', CURRENT_DATE)
      AND transaction_date <= (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE
  ),
  -- Variáveis de tempo
  time_vars AS (
    SELECT
      EXTRACT(DAY FROM (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE) AS days_in_month,
      EXTRACT(DAY FROM CURRENT_DATE) AS current_day
  )
SELECT
  i.total_income,
  pe.total_spent,
  f.fixed_costs,
  inst.installments,
  (pe.total_spent - f.fixed_costs - inst.installments) AS variable_spent,
  ga.total_goals,
  tp.third_party_spent,
  -- Saldo Livre: Receita - Gastos Pessoais - Metas
  GREATEST(i.total_income - pe.total_spent - ga.total_goals, 0) AS remaining_balance,
  -- Dias restantes (inclusive o dia de hoje)
  GREATEST((tv.days_in_month - tv.current_day + 1)::INTEGER, 1) AS days_remaining,
  -- Orçamento Diário Livre (o número que importa!)
  CASE
    WHEN GREATEST((tv.days_in_month - tv.current_day + 1)::INTEGER, 1) = 0 THEN 0
    ELSE GREATEST(i.total_income - pe.total_spent - ga.total_goals, 0)
         / GREATEST((tv.days_in_month - tv.current_day + 1)::INTEGER, 1)
  END AS daily_budget
FROM income i, personal_expenses pe, fixed f, inst, goals_allocation ga, third_party tp, time_vars tv;

-- ============================================================
-- VIEW 2: vw_third_party_balances
-- Agrupa o saldo devedor de cada terceiro.
-- Um saldo NEGATIVO significa que a pessoa ainda te deve.
-- ============================================================

CREATE OR REPLACE VIEW vw_third_party_balances AS
SELECT
  tp.id,
  tp.name,
  COALESCE(SUM(t.amount), 0) AS current_balance
FROM third_parties tp
LEFT JOIN transactions t ON t.third_party_id = tp.id
GROUP BY tp.id, tp.name
HAVING COALESCE(SUM(t.amount), 0) < 0  -- Só mostra quem ainda deve
ORDER BY current_balance ASC;

-- ============================================================
-- VIEW 3: vw_fixed_costs_progress
-- Calcula o percentual de consumo de cada categoria de custo fixo
-- no mês atual.
-- ============================================================

CREATE OR REPLACE VIEW vw_fixed_costs_progress AS
SELECT
  c.id,
  c.name,
  c.expected_amount,
  c.color,
  COALESCE(ABS(SUM(t.amount)), 0) AS current_spent,
  CASE
    WHEN c.expected_amount = 0 THEN 0
    ELSE LEAST(
      ROUND((COALESCE(ABS(SUM(t.amount)), 0) / c.expected_amount) * 100, 1),
      999  -- Cap para evitar barras enormes
    )
  END AS progress_percentage,
  CASE
    WHEN c.expected_amount = 0 THEN FALSE
    ELSE COALESCE(ABS(SUM(t.amount)), 0) > c.expected_amount
  END AS is_overbudget
FROM categories c
LEFT JOIN transactions t ON t.category_id = c.id
  AND t.amount < 0
  AND t.transaction_date >= DATE_TRUNC('month', CURRENT_DATE)
  AND t.transaction_date <= (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE
WHERE c.is_fixed_cost = TRUE
GROUP BY c.id, c.name, c.expected_amount, c.color
ORDER BY progress_percentage DESC;

-- ============================================================
-- VIEW 4: vw_monthly_summary (para Relatórios/Recharts)
-- Breakdown macro do mês para o Donut Chart.
-- Aceita parâmetro de mês via filtro externo (WHERE transaction_date).
-- ============================================================

CREATE OR REPLACE VIEW vw_monthly_summary AS
SELECT
  DATE_TRUNC('month', t.transaction_date) AS month,
  COALESCE(SUM(CASE WHEN t.amount > 0 AND t.third_party_id IS NULL THEN t.amount ELSE 0 END), 0) AS total_income,
  COALESCE(SUM(CASE WHEN t.amount < 0 AND t.third_party_id IS NULL AND c.is_fixed_cost = TRUE THEN ABS(t.amount) ELSE 0 END), 0) AS fixed_costs,
  COALESCE(SUM(CASE WHEN t.amount < 0 AND t.third_party_id IS NULL AND (c.is_fixed_cost IS NULL OR c.is_fixed_cost = FALSE) AND t.installment_id IS NULL AND t.goal_id IS NULL THEN ABS(t.amount) ELSE 0 END), 0) AS variable_costs,
  COALESCE(SUM(CASE WHEN t.amount < 0 AND t.installment_id IS NOT NULL AND t.third_party_id IS NULL THEN ABS(t.amount) ELSE 0 END), 0) AS installments,
  COALESCE(SUM(CASE WHEN t.amount < 0 AND t.third_party_id IS NOT NULL THEN ABS(t.amount) ELSE 0 END), 0) AS third_party_costs,
  COALESCE(SUM(CASE WHEN t.amount < 0 AND t.goal_id IS NOT NULL THEN ABS(t.amount) ELSE 0 END), 0) AS goals_retention
FROM transactions t
LEFT JOIN categories c ON t.category_id = c.id
GROUP BY DATE_TRUNC('month', t.transaction_date)
ORDER BY month DESC;

-- ============================================================
-- DADOS INICIAIS DE EXEMPLO (remova ou adapte)
-- ============================================================

-- Categorias base
INSERT INTO categories (name, is_fixed_cost, expected_amount, color) VALUES
  ('Faculdade', TRUE, 800.00, '#6366f1'),
  ('Gasolina', TRUE, 400.00, '#f59e0b'),
  ('Alimentação', FALSE, 0, '#10b981'),
  ('Lazer', FALSE, 0, '#8b5cf6'),
  ('Saúde', FALSE, 0, '#ef4444')
ON CONFLICT DO NOTHING;

-- Terceiros
INSERT INTO third_parties (name) VALUES
  ('Namorada'),
  ('Richard')
ON CONFLICT DO NOTHING;
