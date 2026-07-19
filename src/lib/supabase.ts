/**
 * lib/supabase.ts — mantido para compatibilidade retroativa.
 * Redireciona para o novo cliente SSR-aware.
 * Todos os Client Components continuam importando daqui.
 */
import { createClient } from '@/lib/supabase/client';

// Exporta a instância única (padrão de uso atual nos componentes)
export const supabase = createClient();
