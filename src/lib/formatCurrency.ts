/**
 * formatCurrency.ts
 * Formatação universal de moeda em Real Brasileiro (R$ 1.500,00)
 */
export function formatCurrency(value: number | null | undefined): string {
  const num = Number(value ?? 0);
  if (isNaN(num)) return 'R$ 0,00';
  return num.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
