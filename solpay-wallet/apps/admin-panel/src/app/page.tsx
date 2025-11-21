'use client';

import { usePlatformStats, useRevenueAnalytics } from '@/hooks';
import {
  Users,
  Store,
  ArrowLeftRight,
  DollarSign,
  UserPlus,
  Clock,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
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
  Title,
  Tooltip,
  Legend,
  Filler
);

function StatCard({
  title,
  value,
  icon: Icon,
  change,
  changeType = 'neutral',
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
}) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {change && (
            <p
              className={`text-xs mt-2 ${
                changeType === 'positive'
                  ? 'text-green-600'
                  : changeType === 'negative'
                  ? 'text-red-600'
                  : 'text-gray-500'
              }`}
            >
              {change}
            </p>
          )}
        </div>
        <div className="p-3 bg-primary-50 rounded-lg">
          <Icon className="h-6 w-6 text-primary-600" />
        </div>
      </div>
    </div>
  );
}

function RevenueChart() {
  const { data: analytics } = useRevenueAnalytics('daily');

  const chartData = {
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

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.05)',
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Overview</h3>
      <div className="h-64">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}

function PendingActions() {
  const { data: stats } = usePlatformStats();

  const actions = [
    {
      title: 'Pending KYC Verifications',
      count: stats?.pendingKyc || 0,
      href: '/users?status=pending_kyc',
      icon: Clock,
    },
    {
      title: 'Pending Merchant Approvals',
      count: stats?.pendingMerchants || 0,
      href: '/merchants?status=pending',
      icon: Store,
    },
  ];

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Pending Actions</h3>
      <div className="space-y-3">
        {actions.map((action) => (
          <a
            key={action.title}
            href={action.href}
            className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <action.icon className="h-5 w-5 text-gray-400" />
              <span className="text-sm text-gray-600">{action.title}</span>
            </div>
            <span className="bg-primary-100 text-primary-700 text-sm font-medium px-2.5 py-0.5 rounded-full">
              {action.count}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

function RecentActivity() {
  // Mock data - would come from API
  const activities = [
    { id: 1, action: 'New user registered', time: '5 minutes ago', type: 'user' },
    { id: 2, action: 'Merchant approved', time: '12 minutes ago', type: 'merchant' },
    { id: 3, action: 'Large transaction flagged', time: '1 hour ago', type: 'alert' },
    { id: 4, action: 'KYC verified', time: '2 hours ago', type: 'kyc' },
    { id: 5, action: 'Settings updated', time: '3 hours ago', type: 'settings' },
  ];

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
      <div className="space-y-4">
        {activities.map((activity) => (
          <div key={activity.id} className="flex items-start gap-3">
            <div
              className={`w-2 h-2 mt-2 rounded-full ${
                activity.type === 'alert' ? 'bg-red-500' : 'bg-primary-500'
              }`}
            />
            <div>
              <p className="text-sm text-gray-900">{activity.action}</p>
              <p className="text-xs text-gray-500">{activity.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: stats, isLoading } = usePlatformStats();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500">Platform overview and key metrics</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Users"
          value={stats?.totalUsers?.toLocaleString() || '0'}
          icon={Users}
          change="+12% from last month"
          changeType="positive"
        />
        <StatCard
          title="Total Merchants"
          value={stats?.totalMerchants?.toLocaleString() || '0'}
          icon={Store}
          change="+8% from last month"
          changeType="positive"
        />
        <StatCard
          title="Total Transactions"
          value={stats?.totalTransactions?.toLocaleString() || '0'}
          icon={ArrowLeftRight}
          change="+23% from last month"
          changeType="positive"
        />
        <StatCard
          title="Total Volume"
          value={`${stats?.totalVolume?.toLocaleString() || '0'} SOL`}
          icon={DollarSign}
          change="+18% from last month"
          changeType="positive"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard
          title="Active Users (24h)"
          value={stats?.activeUsers24h?.toLocaleString() || '0'}
          icon={TrendingUp}
        />
        <StatCard
          title="New Users Today"
          value={stats?.newUsersToday?.toLocaleString() || '0'}
          icon={UserPlus}
        />
        <StatCard
          title="Pending Reviews"
          value={((stats?.pendingKyc || 0) + (stats?.pendingMerchants || 0)).toString()}
          icon={AlertTriangle}
        />
      </div>

      {/* Charts and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <RevenueChart />
        </div>
        <div className="space-y-6">
          <PendingActions />
          <RecentActivity />
        </div>
      </div>
    </div>
  );
}
