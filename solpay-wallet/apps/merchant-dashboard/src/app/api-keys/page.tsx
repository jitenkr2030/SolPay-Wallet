'use client';

import React, { useState } from 'react';
import { Plus, Copy, Trash2, Key } from 'lucide-react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Badge, Spinner, EmptyState } from '../../components/ui/Utilities';
import { useApiKeys, useCreateApiKey, useRevokeApiKey } from '../../hooks';
import { formatDate, copyToClipboard } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function ApiKeysPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [newApiKey, setNewApiKey] = useState<string | null>(null);

  const { data: apiKeys, isLoading } = useApiKeys();
  const { mutate: createApiKey, isLoading: isCreating } = useCreateApiKey();
  const { mutate: revokeApiKey, isLoading: isRevoking } = useRevokeApiKey();

  const handleCreate = () => {
    if (!keyName.trim()) {
      toast.error('Please enter a key name');
      return;
    }

    createApiKey(
      {
        name: keyName,
        permissions: ['read', 'write'], // Default permissions
      },
      {
        onSuccess: (data) => {
          setNewApiKey(data.key);
          setKeyName('');
        },
      }
    );
  };

  const handleRevoke = (id: string, name: string) => {
    if (confirm(`Are you sure you want to revoke the API key "${name}"? This action cannot be undone.`)) {
      revokeApiKey(id);
    }
  };

  const handleCopy = async (text: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      toast.success('API key copied to clipboard');
    }
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setNewApiKey(null);
    setKeyName('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">API Keys</h1>
          <p className="text-gray-500 mt-1">Manage API keys for programmatic access</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus size={20} />
          Create API Key
        </Button>
      </div>

      {/* API Keys List */}
      {isLoading ? (
        <Card>
          <div className="flex items-center justify-center h-64">
            <Spinner size="lg" />
          </div>
        </Card>
      ) : !apiKeys || apiKeys.length === 0 ? (
        <Card>
          <EmptyState
            title="No API keys yet"
            description="Create an API key to integrate SolPay with your application"
            icon={<Key size={48} />}
            action={
              <Button variant="primary" onClick={() => setIsCreateModalOpen(true)}>
                Create API Key
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {apiKeys.map((apiKey) => (
            <Card key={apiKey.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{apiKey.name}</h3>
                    <Badge variant={apiKey.isActive ? 'success' : 'default'}>
                      {apiKey.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <code className="text-sm bg-gray-100 px-3 py-1 rounded font-mono flex-1">
                        {apiKey.key.slice(0, 20)}...{apiKey.key.slice(-10)}
                      </code>
                      <button
                        onClick={() => handleCopy(apiKey.key)}
                        className="text-gray-600 hover:text-gray-800"
                      >
                        <Copy size={16} />
                      </button>
                    </div>
                    
                    <div className="flex gap-4 text-sm text-gray-500">
                      <span>Created: {formatDate(apiKey.createdAt, 'PP')}</span>
                      {apiKey.lastUsedAt && (
                        <span>Last used: {formatDate(apiKey.lastUsedAt, 'PP')}</span>
                      )}
                    </div>
                    
                    <div className="flex gap-2">
                      {apiKey.permissions.map((permission) => (
                        <Badge key={permission} variant="info" size="sm">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleRevoke(apiKey.id, apiKey.name)}
                  disabled={isRevoking}
                  className="ml-4"
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create API Key Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={closeCreateModal}
        title={newApiKey ? 'API Key Created' : 'Create API Key'}
        size="md"
      >
        {newApiKey ? (
          <div className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800 font-medium mb-2">
                ⚠️ Important: Save this key now
              </p>
              <p className="text-sm text-yellow-700">
                You won't be able to see this key again. Make sure to copy and store it securely.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your API Key
              </label>
              <div className="flex items-center gap-2">
                <code className="text-sm bg-gray-100 px-3 py-2 rounded font-mono flex-1 break-all">
                  {newApiKey}
                </code>
                <button
                  onClick={() => handleCopy(newApiKey)}
                  className="text-purple-600 hover:text-purple-700 p-2"
                >
                  <Copy size={20} />
                </button>
              </div>
            </div>

            <Button
              variant="primary"
              onClick={closeCreateModal}
              className="w-full"
            >
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Input
              label="Key Name"
              placeholder="e.g., Production API Key"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              helperText="Choose a descriptive name to identify this key"
            />

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800 font-medium mb-1">
                Default Permissions
              </p>
              <p className="text-sm text-blue-700">
                This key will have read and write permissions to create invoices and view transactions.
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
                Create Key
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
