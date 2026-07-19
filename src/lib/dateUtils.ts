/**
 * dateUtils.ts
 * Utilitários de data que garantem o uso do fuso horário LOCAL (Brasil)
 * e evitam que transações noturnas caiam no dia errado por causa do UTC.
 */

/**
 * Retorna a data de hoje no formato YYYY-MM-DD usando o fuso local.
 * Use em todos os INSERTs para não deixar o JavaScript converter para UTC.
 */
export function getLocalToday(): string {
  return new Date().toLocaleDateString('en-CA'); // en-CA = YYYY-MM-DD
}

/**
 * Retorna o primeiro e o último dia de um mês específico no formato YYYY-MM-DD.
 * Útil para filtros de queries mensais (.gte / .lte).
 *
 * @param year  Ano (ex: 2026)
 * @param month Mês 0-indexado (0=Jan, 6=Jul) — igual ao Date.getMonth()
 */
export function getMonthRange(year: number, month: number): { firstDay: string; lastDay: string } {
  const firstDay = new Date(year, month, 1).toLocaleDateString('en-CA');
  const lastDay = new Date(year, month + 1, 0).toLocaleDateString('en-CA');
  return { firstDay, lastDay };
}

/**
 * Retorna o range do mês atual.
 */
export function getCurrentMonthRange(): { firstDay: string; lastDay: string } {
  const now = new Date();
  return getMonthRange(now.getFullYear(), now.getMonth());
}

/**
 * Formata uma data SQL (YYYY-MM-DD) para exibição em português (DD/MM).
 */
export function formatDateBR(sqlDate: string): string {
  const [, month, day] = sqlDate.split('-');
  return `${day}/${month}`;
}

/**
 * Retorna o nome do mês em português para exibição (ex: "Julho 2026").
 */
export function getMonthLabel(year: number, month: number): string {
  const date = new Date(year, month, 1);
  return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

/**
 * Navega para o mês anterior. Retorna { year, month }.
 */
export function getPreviousMonth(year: number, month: number): { year: number; month: number } {
  if (month === 0) return { year: year - 1, month: 11 };
  return { year, month: month - 1 };
}

/**
 * Navega para o próximo mês. Retorna { year, month }.
 */
export function getNextMonth(year: number, month: number): { year: number; month: number } {
  if (month === 11) return { year: year + 1, month: 0 };
  return { year, month: month + 1 };
}
