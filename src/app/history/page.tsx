import Receivables from '@/components/Receivables';
import History from '@/components/History';

export const dynamic = 'force-dynamic';

export default function HistoryPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 pt-8">
      <Receivables />
      <History />
    </div>
  );
}
