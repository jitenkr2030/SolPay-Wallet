'use client';

import React from 'react';
import { DollarSign, Activity, FileText, TrendingUp } from 'lucide-react';
import { StatsCard, Skeleton } from '../ui/Utilities';
import { useDashboardStats } from '../../hooks';
import { formatCurrency } from '../../lib/utils';

export const StatsOverview: React.FC = () => {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatsCard
        title="Total Revenue"
        value={formatCurrency(stats.totalRevenue)}
        icon={<DollarSign size={32} />}
      />
      
      <StatsCard
        title="Total Transactions"
        value={stats.totalTransactions}
        icon={<Activity size={32} />}
      />
      
      <StatsCard
        title="Pending Invoices"
        value={stats.pendingInvoices}
        icon={<FileText size={32} />}
      />
      
      <StatsCard
        title="Today's Revenue"
        value={formatCurrency(stats.todayRevenue)}
        icon={<TrendingUp size={32} />}
      />
    </div>
  );
};
