'use client';

import { Plus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { StatsOverview, RevenueChart, InvoicesList, CreateInvoiceModal } from '../components/features';
import { useModalStore } from '../lib/store';

export default function DashboardPage() {
  const { setCreateInvoiceOpen } = useModalStore();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome back! Here's your business overview.</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setCreateInvoiceOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus size={20} />
          Create Invoice
        </Button>
      </div>

      {/* Stats Overview */}
      <StatsOverview />

      {/* Revenue Chart */}
      <RevenueChart />

      {/* Recent Invoices */}
      <InvoicesList />

      {/* Modals */}
      <CreateInvoiceModal />
    </div>
  );
}
