'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Power, Webhook as WebhookIcon } from 'lucide-react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Badge, Spinner, EmptyState } from '../../components/ui/Utilities';
import {
  useWebhooks,
  useCreateWebhook,
  useDeleteWebhook,
  useToggleWebhook,
} from '../../hooks';
import { formatDate, isValidUrl } from '../../lib/utils';
import toast from 'react-hot-toast';

const AVAILABLE_EVENTS = [
  { value: 'invoice.created', label: 'Invoice Created' },
  { value: 'invoice.paid', label: 'Invoice Paid' },
  { value: 'invoice.expired', label: 'Invoice Expired' },
  { value: 'invoice.cancelled', label: 'Invoice Cancelled' },
  { value: 'transaction.confirmed', label: 'Transaction Confirmed' },
  { value: 'transaction.failed', label: 'Transaction Failed' },
];

export default function WebhooksPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    url: '',
    events: [] as string[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: webhooks, isLoading } = useWebhooks();
  const { mutate: createWebhook, isLoading: isCreating } = useCreateWebhook();
  const { mutate: deleteWebhook, isLoading: isDeleting } = useDeleteWebhook();
  const { mutate: toggleWebhook } = useToggleWebhook();

  const handleEventToggle = (event: string) => {
    setFormData((prev) => ({
      ...prev,
      events: prev.events.includes(event)
        ? prev.events.filter((e) => e !== event)
        : [...prev.events, event],
    }));
    if (errors.events) {
      setErrors((prev) => ({ ...prev, events: '' }));
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.url.trim()) {
      newErrors.url = 'Webhook URL is required';
    } else if (!isValidUrl(formData.url)) {
      newErrors.url = 'Please enter a valid URL';
    }

    if (formData.events.length === 0) {
      newErrors.events = 'Please select at least one event';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreate = () => {
    if (!validate()) return;

    createWebhook(formData, {
      onSuccess: () => {
        setFormData({ url: '', events: [] });
        setIsCreateModalOpen(false);
      },
    });
  };

  const handleDelete = (id: string, url: string) => {
    if (confirm(`Are you sure you want to delete the webhook for ${url}?`)) {
      deleteWebhook(id);
    }
  };

  const handleToggle = (id: string) => {
    toggleWebhook(id);
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setFormData({ url: '', events: [] });
    setErrors({});
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Webhooks</h1>
          <p className="text-gray-500 mt-1">Configure webhook endpoints for event notifications</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus size={20} />
          Create Webhook
        </Button>
      </div>

      {/* Info Card */}
      <Card className="bg-blue-50 border border-blue-200">
        <div className="flex gap-3">
          <WebhookIcon size={24} className="text-blue-600 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-semibold text-blue-900 mb-1">
              About Webhooks
            </h3>
            <p className="text-sm text-blue-800">
              Webhooks allow you to receive real-time notifications about events in your SolPay account.
              When an event occurs, we'll send an HTTP POST request to your configured endpoint.
            </p>
          </div>
        </div>
      </Card>

      {/* Webhooks List */}
      {isLoading ? (
        <Card>
          <div className="flex items-center justify-center h-64">
            <Spinner size="lg" />
          </div>
        </Card>
      ) : !webhooks || webhooks.length === 0 ? (
        <Card>
          <EmptyState
            title="No webhooks configured"
            description="Create a webhook to receive real-time notifications about events"
            icon={<WebhookIcon size={48} />}
            action={
              <Button variant="primary" onClick={() => setIsCreateModalOpen(true)}>
                Create Webhook
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {webhooks.map((webhook) => (
            <Card key={webhook.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <h3 className="text-lg font-medium text-gray-900">{webhook.url}</h3>
                    <Badge variant={webhook.isActive ? 'success' : 'default'}>
                      {webhook.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    {webhook.failureCount > 0 && (
                      <Badge variant="warning">
                        {webhook.failureCount} failures
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div>
                      <span className="text-sm font-medium text-gray-700">Events:</span>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {webhook.events.map((event) => (
                          <Badge key={event} variant="info" size="sm">
                            {event}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-4 text-sm text-gray-500">
                      <span>Created: {formatDate(webhook.createdAt, 'PP')}</span>
                      {webhook.lastTriggeredAt && (
                        <span>Last triggered: {formatDate(webhook.lastTriggeredAt, 'PP')}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 ml-4">
                  <Button
                    variant={webhook.isActive ? 'secondary' : 'primary'}
                    size="sm"
                    onClick={() => handleToggle(webhook.id)}
                  >
                    <Power size={16} />
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleDelete(webhook.id, webhook.url)}
                    disabled={isDeleting}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Webhook Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={closeCreateModal}
        title="Create Webhook"
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="Webhook URL"
            placeholder="https://your-domain.com/webhook"
            value={formData.url}
            onChange={(e) => {
              setFormData((prev) => ({ ...prev, url: e.target.value }));
              if (errors.url) setErrors((prev) => ({ ...prev, url: '' }));
            }}
            error={errors.url}
            helperText="The endpoint where webhook events will be sent"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Events to Subscribe
            </label>
            <div className="space-y-2">
              {AVAILABLE_EVENTS.map((event) => (
                <label
                  key={event.value}
                  className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={formData.events.includes(event.value)}
                    onChange={() => handleEventToggle(event.value)}
                    className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-900">{event.label}</span>
                </label>
              ))}
            </div>
            {errors.events && <p className="mt-1 text-sm text-red-600">{errors.events}</p>}
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-800">
              <strong>Security:</strong> A secret will be automatically generated for signature verification.
              You'll receive it in the webhook headers for request validation.
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={closeCreateModal}
              disabled={isCreating}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleCreate}
              loading={isCreating}
              className="flex-1"
            >
              Create Webhook
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
