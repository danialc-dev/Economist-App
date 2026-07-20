import Dashboard from '@/components/Dashboard';
import FixedCostsProgress from '@/components/FixedCostsProgress';

export const dynamic = 'force-dynamic';

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 pt-8">
      {/* O app sempre abre mostrando a realidade atual antes de você gastar */}
      <Dashboard />
      
      {/* Progresso visual dos custos fixos */}
      <FixedCostsProgress />
    </div>
  );
}
