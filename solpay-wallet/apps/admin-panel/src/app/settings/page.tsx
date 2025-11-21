'use client';

import { useSystemSettings, useUpdateSettings, useToggleMaintenance } from '@/hooks';
import { useState, useEffect } from 'react';
import { AlertTriangle, Save } from 'lucide-react';

export default function SettingsPage() {
  const { data: settings, isLoading } = useSystemSettings();
  const updateSettings = useUpdateSettings();
  const toggleMaintenance = useToggleMaintenance();

  const [formData, setFormData] = useState({
    maxTransactionAmount: 1000,
    minTransactionAmount: 0.001,
    transactionFeePercent: 0.5,
    kycRequired: true,
    webhookRetries: 3,
    sessionTimeout: 30,
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        maxTransactionAmount: settings.maxTransactionAmount,
        minTransactionAmount: settings.minTransactionAmount,
        transactionFeePercent: settings.transactionFeePercent,
        kycRequired: settings.kycRequired,
        webhookRetries: settings.webhookRetries,
        sessionTimeout: settings.sessionTimeout,
      });
    }
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings.mutate(formData);
  };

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
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500">Configure platform settings and limits</p>
      </div>

      {/* Maintenance Mode Banner */}
      {settings?.maintenanceMode && (
        <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-600" />
          <p className="text-sm text-yellow-800">
            Maintenance mode is currently enabled. Users cannot access the platform.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Settings Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Platform Configuration</h3>

            <div className="space-y-6">
              {/* Transaction Limits */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-4">Transaction Limits</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">
                      Max Amount (SOL)
                    </label>
                    <input
                      type="number"
                      value={formData.maxTransactionAmount}
                      onChange={(e) =>
                        setFormData({ ...formData, maxTransactionAmount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">
                      Min Amount (SOL)
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      value={formData.minTransactionAmount}
                      onChange={(e) =>
                        setFormData({ ...formData, minTransactionAmount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
              </div>

              {/* Fees */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Transaction Fee (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.transactionFeePercent}
                  onChange={(e) =>
                    setFormData({ ...formData, transactionFeePercent: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Security Settings */}
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-4">Security</h4>
                <div className="space-y-4">
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={formData.kycRequired}
                      onChange={(e) =>
                        setFormData({ ...formData, kycRequired: e.target.checked })
                      }
                      className="rounded text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-600">Require KYC for all users</span>
                  </label>

                  <div>
                    <label className="block text-sm text-gray-600 mb-1">
                      Session Timeout (minutes)
                    </label>
                    <input
                      type="number"
                      value={formData.sessionTimeout}
                      onChange={(e) =>
                        setFormData({ ...formData, sessionTimeout: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
              </div>

              {/* Webhook Settings */}
              <div>
                <label className="block text-sm text-gray-600 mb-1">
                  Webhook Retry Attempts
                </label>
                <input
                  type="number"
                  value={formData.webhookRetries}
                  onChange={(e) =>
                    setFormData({ ...formData, webhookRetries: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <button
                type="submit"
                disabled={updateSettings.isPending}
                className="flex items-center justify-center gap-2 w-full py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {updateSettings.isPending ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>

        {/* Quick Actions */}
        <div className="space-y-6">
          {/* Maintenance Mode */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Maintenance Mode</h3>
            <p className="text-sm text-gray-500 mb-4">
              Enable maintenance mode to prevent users from accessing the platform during updates.
            </p>
            <button
              onClick={() => toggleMaintenance.mutate(!settings?.maintenanceMode)}
              disabled={toggleMaintenance.isPending}
              className={`w-full py-2.5 rounded-lg transition-colors ${
                settings?.maintenanceMode
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {settings?.maintenanceMode ? 'Disable Maintenance' : 'Enable Maintenance'}
            </button>
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">System Status</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">API Status</span>
                <span className="badge badge-success">Healthy</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Database</span>
                <span className="badge badge-success">Connected</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Redis</span>
                <span className="badge badge-success">Connected</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Solana RPC</span>
                <span className="badge badge-success">Connected</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
