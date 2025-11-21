'use client';

import { useState } from 'react';
import { useRevenueAnalytics, usePlatformStats } from '@/hooks';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const { data: analytics } = useRevenueAnalytics(period);
  const { data: stats } = usePlatformStats();

  const revenueData = {
    labels: analytics?.daily.map((d) => d.date) || [],
    datasets: [
      {
        label: 'Revenue (SOL)',
        data: analytics?.daily.map((d) => d.amount) || [],
        borderColor: '#ec4899',
        backgroundColor: 'rgba(236, 72, 153, 0.1)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const transactionCountData = {
    labels: analytics?.daily.map((d) => d.date) || [],
    datasets: [
      {
        label: 'Transactions',
        data: analytics?.daily.map((d) => d.count) || [],
        backgroundColor: '#8b5cf6',
      },
    ],
  };

  const userDistributionData = {
    labels: ['Users', 'Merchants', 'Admins'],
    datasets: [
      {
        data: [stats?.totalUsers || 0, stats?.totalMerchants || 0, 5],
        backgroundColor: ['#3b82f6', '#10b981', '#f59e0b'],
      },
    ],
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-500">Platform performance and insights</p>
        </div>

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as any)}
          className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Revenue Chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend</h3>
          <div className="h-64">
            <Line
              data={revenueData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
              }}
            />
          </div>
        </div>

        {/* Transaction Count Chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Transaction Volume</h3>
          <div className="h-64">
            <Bar
              data={transactionCountData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
              }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Distribution */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">User Distribution</h3>
          <div className="h-64 flex items-center justify-center">
            <Doughnut
              data={userDistributionData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
              }}
            />
          </div>
        </div>

        {/* Key Metrics */}
        <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Metrics</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Avg Transaction Size</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.totalVolume && stats?.totalTransactions
                  ? (stats.totalVolume / stats.totalTransactions).toFixed(2)
                  : '0.00'}{' '}
                SOL
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">User Conversion Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.totalUsers && stats?.totalMerchants
                  ? ((stats.totalMerchants / stats.totalUsers) * 100).toFixed(1)
                  : '0'}
                %
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Active Users Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.activeUsers24h && stats?.totalUsers
                  ? ((stats.activeUsers24h / stats.totalUsers) * 100).toFixed(1)
                  : '0'}
                %
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">Growth Rate</p>
              <p className="text-2xl font-bold text-green-600">+23%</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
