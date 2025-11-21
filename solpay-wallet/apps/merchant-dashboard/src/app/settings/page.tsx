'use client';

import React, { useState, useEffect } from 'react';
import { Save, Copy } from 'lucide-react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Utilities';
import { useAuth } from '../../hooks';
import { formatDate, copyToClipboard, formatAddress } from '../../lib/utils';
import toast from 'react-hot-toast';
import { apiClient } from '../../lib/api';

export default function SettingsPage() {
  const { merchant, refetch } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    businessName: '',
    email: '',
  });

  useEffect(() => {
    if (merchant) {
      setFormData({
        businessName: merchant.businessName,
        email: merchant.email,
      });
    }
  }, [merchant]);

  const handleSave = async () => {
    if (!formData.businessName.trim()) {
      toast.error('Business name is required');
      return;
    }

    if (!formData.email.trim()) {
      toast.error('Email is required');
      return;
    }

    setIsSaving(true);
    try {
      await apiClient.updateMerchant(formData);
      await refetch();
      setIsEditing(false);
      toast.success('Settings updated successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (merchant) {
      setFormData({
        businessName: merchant.businessName,
        email: merchant.email,
      });
    }
    setIsEditing(false);
  };

  const handleCopy = async (text: string, label: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      toast.success(`${label} copied to clipboard`);
    }
  };

  if (!merchant) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your account settings and preferences</p>
      </div>

      {/* Business Information */}
      <Card>
        <CardHeader
          title="Business Information"
          action={
            !isEditing && (
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                Edit
              </Button>
            )
          }
        />

        <div className="space-y-4">
          <Input
            label="Business Name"
            value={formData.businessName}
            onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
            disabled={!isEditing}
          />

          <Input
            label="Email Address"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            disabled={!isEditing}
          />

          {isEditing && (
            <div className="flex gap-3 pt-2">
              <Button
                variant="secondary"
                onClick={handleCancel}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleSave}
                loading={isSaving}
                className="flex items-center gap-2"
              >
                <Save size={16} />
                Save Changes
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Account Information */}
      <Card>
        <CardHeader title="Account Information" />

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Merchant ID
            </label>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm bg-gray-100 px-3 py-2 rounded">
                {merchant.id}
              </code>
              <button
                onClick={() => handleCopy(merchant.id, 'Merchant ID')}
                className="text-gray-600 hover:text-gray-800"
              >
                <Copy size={16} />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Wallet Address
            </label>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm bg-gray-100 px-3 py-2 rounded break-all">
                {merchant.walletAddress}
              </code>
              <button
                onClick={() => handleCopy(merchant.walletAddress, 'Wallet Address')}
                className="text-gray-600 hover:text-gray-800"
              >
                <Copy size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Account Status
              </label>
              <Badge variant={merchant.status === 'active' ? 'success' : 'warning'}>
                {merchant.status}
              </Badge>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                KYC Status
              </label>
              <Badge
                variant={
                  merchant.kycStatus === 'verified'
                    ? 'success'
                    : merchant.kycStatus === 'pending'
                    ? 'warning'
                    : 'danger'
                }
              >
                {merchant.kycStatus}
              </Badge>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Member Since
            </label>
            <p className="text-sm text-gray-900">
              {formatDate(merchant.createdAt, 'PPP')}
            </p>
          </div>
        </div>
      </Card>

      {/* API Documentation */}
      <Card>
        <CardHeader title="API Documentation" />
        <div className="space-y-3">
          <p className="text-sm text-gray-700">
            Integrate SolPay into your application using our REST API. Create invoices, check payment status,
            and manage transactions programmatically.
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => window.open('/api/docs', '_blank')}
            >
              View API Docs
            </Button>
            <Button
              variant="outline"
              onClick={() => window.open('/api/docs/postman', '_blank')}
            >
              Download Postman Collection
            </Button>
          </div>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-200">
        <CardHeader title="Danger Zone" />
        <div className="space-y-3">
          <p className="text-sm text-gray-700">
            Once you delete your account, there is no going back. Please be certain.
          </p>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm('Are you absolutely sure? This action cannot be undone.')) {
                toast.error('Account deletion not implemented in demo');
              }
            }}
          >
            Delete Account
          </Button>
        </div>
      </Card>
    </div>
  );
}
