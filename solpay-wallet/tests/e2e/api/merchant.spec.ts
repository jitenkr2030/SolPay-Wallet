import { test, expect } from '../fixtures/test-fixtures';
import { generateApiKey, generateWebhook } from '../utils/helpers';

test.describe('API Keys Management', () => {
  test('should create an API key', async ({ apiContext, testMerchant }) => {
    const apiKeyData = generateApiKey();

    const response = await apiContext.post('/api/api-keys', {
      data: apiKeyData,
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.id).toBeDefined();
    expect(data.key).toBeDefined();
    expect(data.name).toBe(apiKeyData.name);
    // Key should only be shown once on creation
    expect(data.key.length).toBeGreaterThan(20);
  });

  test('should list API keys', async ({ apiContext, testMerchant }) => {
    const response = await apiContext.get('/api/api-keys', {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data)).toBeTruthy();
  });

  test('should revoke an API key', async ({ apiContext, testMerchant }) => {
    // Create an API key
    const createResponse = await apiContext.post('/api/api-keys', {
      data: generateApiKey(),
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { id } = await createResponse.json();

    // Revoke the key
    const response = await apiContext.delete(`/api/api-keys/${id}`, {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
  });

  test('should authenticate with API key', async ({ apiContext, testMerchant }) => {
    // Create an API key
    const createResponse = await apiContext.post('/api/api-keys', {
      data: {
        name: 'Test Key',
        permissions: ['read:transactions', 'create:invoices'],
      },
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { key } = await createResponse.json();

    // Use API key for authentication
    const response = await apiContext.get('/api/invoices', {
      headers: {
        'X-API-Key': key,
      },
    });

    expect(response.ok()).toBeTruthy();
  });

  test('should enforce API key permissions', async ({ apiContext, testMerchant }) => {
    // Create an API key with limited permissions
    const createResponse = await apiContext.post('/api/api-keys', {
      data: {
        name: 'Read Only Key',
        permissions: ['read:transactions'],
      },
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { key } = await createResponse.json();

    // Try to create invoice (should fail)
    const response = await apiContext.post('/api/invoices', {
      data: {
        amount: 10,
        memo: 'Test',
      },
      headers: {
        'X-API-Key': key,
      },
    });

    expect(response.status()).toBe(403);
  });
});

test.describe('Webhooks Management', () => {
  test('should create a webhook', async ({ apiContext, testMerchant }) => {
    const webhookData = generateWebhook();

    const response = await apiContext.post('/api/webhooks', {
      data: webhookData,
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.id).toBeDefined();
    expect(data.url).toBe(webhookData.url);
    expect(data.events).toEqual(webhookData.events);
  });

  test('should list webhooks', async ({ apiContext, testMerchant }) => {
    const response = await apiContext.get('/api/webhooks', {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data)).toBeTruthy();
  });

  test('should update a webhook', async ({ apiContext, testMerchant }) => {
    // Create a webhook
    const createResponse = await apiContext.post('/api/webhooks', {
      data: generateWebhook(),
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { id } = await createResponse.json();

    // Update the webhook
    const response = await apiContext.patch(`/api/webhooks/${id}`, {
      data: {
        events: ['invoice.paid', 'invoice.expired'],
      },
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const webhook = await response.json();
    expect(webhook.events).toContain('invoice.expired');
  });

  test('should delete a webhook', async ({ apiContext, testMerchant }) => {
    // Create a webhook
    const createResponse = await apiContext.post('/api/webhooks', {
      data: generateWebhook(),
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { id } = await createResponse.json();

    // Delete the webhook
    const response = await apiContext.delete(`/api/webhooks/${id}`, {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
  });

  test('should test webhook delivery', async ({ apiContext, testMerchant }) => {
    // Create a webhook
    const createResponse = await apiContext.post('/api/webhooks', {
      data: generateWebhook(),
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });
    const { id } = await createResponse.json();

    // Test webhook
    const response = await apiContext.post(`/api/webhooks/${id}/test`, {
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    // Response depends on whether the webhook URL is reachable
    expect([200, 502]).toContain(response.status());
  });

  test('should validate webhook URL', async ({ apiContext, testMerchant }) => {
    const response = await apiContext.post('/api/webhooks', {
      data: {
        url: 'invalid-url',
        events: ['invoice.paid'],
      },
      headers: {
        Authorization: `Bearer ${testMerchant.token}`,
      },
    });

    expect(response.status()).toBe(400);
  });
});
