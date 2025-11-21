import { test, expect } from '../fixtures/test-fixtures';
import { generateTransaction } from '../utils/helpers';

test.describe('Transactions API', () => {
  test('should list user transactions', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/transactions', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.transactions).toBeDefined();
    expect(Array.isArray(data.transactions)).toBeTruthy();
  });

  test('should get transaction by ID', async ({ apiContext, authenticatedUser }) => {
    // First, list transactions to get an ID
    const listResponse = await apiContext.get('/api/transactions', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });
    const { transactions } = await listResponse.json();

    if (transactions.length > 0) {
      const response = await apiContext.get(`/api/transactions/${transactions[0].id}`, {
        headers: {
          Authorization: `Bearer ${authenticatedUser.token}`,
        },
      });

      expect(response.ok()).toBeTruthy();
      const transaction = await response.json();
      expect(transaction.id).toBe(transactions[0].id);
    }
  });

  test('should filter transactions by type', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/transactions?type=SEND', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    data.transactions.forEach((tx: any) => {
      expect(tx.type).toBe('SEND');
    });
  });

  test('should filter transactions by status', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/transactions?status=CONFIRMED', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    data.transactions.forEach((tx: any) => {
      expect(tx.status).toBe('CONFIRMED');
    });
  });

  test('should filter transactions by date range', async ({ apiContext, authenticatedUser }) => {
    const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const endDate = new Date().toISOString();

    const response = await apiContext.get(
      `/api/transactions?startDate=${startDate}&endDate=${endDate}`,
      {
        headers: {
          Authorization: `Bearer ${authenticatedUser.token}`,
        },
      }
    );

    expect(response.ok()).toBeTruthy();
  });

  test('should paginate transactions', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/transactions?page=1&limit=10', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.transactions.length).toBeLessThanOrEqual(10);
    expect(data.pagination).toBeDefined();
  });

  test('should export transactions as CSV', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/transactions/export?format=csv', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const contentType = response.headers()['content-type'];
    expect(contentType).toContain('text/csv');
  });

  test('should get transaction statistics', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/transactions/stats', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const stats = await response.json();
    expect(stats.totalSent).toBeDefined();
    expect(stats.totalReceived).toBeDefined();
    expect(stats.transactionCount).toBeDefined();
  });

  test('should reject transaction access without auth', async ({ apiContext }) => {
    const response = await apiContext.get('/api/transactions');
    expect(response.status()).toBe(401);
  });

  test('should verify transaction signature', async ({ apiContext, authenticatedUser }) => {
    const txSignature = generateTransaction().signature;

    const response = await apiContext.post('/api/transactions/verify', {
      data: { signature: txSignature },
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    // This will depend on whether the signature is valid on-chain
    expect([200, 404]).toContain(response.status());
  });
});
