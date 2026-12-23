import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle } from '../../../components/ui';
import type { TransactionWithRelations } from '../../../types';
import { TransactionList } from '../../transactions/TransactionList';

export interface RecentTransactionsWidgetProps {
  transactions: TransactionWithRelations[];
}

export function RecentTransactionsWidget({
  transactions,
}: RecentTransactionsWidgetProps) {
  const recentFive = transactions.slice(0, 5);

  return (
    <Card variant="default" className="space-y-3">
      <CardHeader className="mb-0">
        <CardTitle>Transaksi Terbaru</CardTitle>
        <Link
          to="/transactions"
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0"
        >
          <span>Lihat Semua</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>

      <TransactionList
        transactions={recentFive}
        groupByDate={false}
        compact
        emptyTitle="Belum ada transaksi"
        emptyDescription="Catat transaksi pertamamu lewat tombol + untuk melihat riwayat terbaru di sini."
      />
    </Card>
  );
}
