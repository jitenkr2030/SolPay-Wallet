import { test, expect } from '../fixtures/test-fixtures';

test.describe('Wallet API', () => {
  test('should get wallet balance', async ({ apiContext, authenticatedUser, testWallet }) => {
    const response = await apiContext.get(`/api/wallet/balance/${testWallet.publicKey}`, {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.balance).toBeDefined();
    expect(typeof data.balance).toBe('number');
  });

  test('should get token balances', async ({ apiContext, authenticatedUser, testWallet }) => {
    const response = await apiContext.get(`/api/wallet/tokens/${testWallet.publicKey}`, {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.tokens).toBeDefined();
    expect(Array.isArray(data.tokens)).toBeTruthy();
  });

  test('should validate Solana address', async ({ apiContext }) => {
    // Valid address
    const validResponse = await apiContext.post('/api/wallet/validate', {
      data: {
        address: 'So11111111111111111111111111111111111111112',
      },
    });
    expect(validResponse.ok()).toBeTruthy();
    const validData = await validResponse.json();
    expect(validData.valid).toBe(true);

    // Invalid address
    const invalidResponse = await apiContext.post('/api/wallet/validate', {
      data: {
        address: 'invalid-address',
      },
    });
    expect(invalidResponse.ok()).toBeTruthy();
    const invalidData = await invalidResponse.json();
    expect(invalidData.valid).toBe(false);
  });

  test('should get recent blockhash', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/wallet/blockhash', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.blockhash).toBeDefined();
    expect(data.lastValidBlockHeight).toBeDefined();
  });

  test('should estimate transaction fee', async ({ apiContext, authenticatedUser, testWallet }) => {
    const response = await apiContext.post('/api/wallet/estimate-fee', {
      data: {
        from: testWallet.publicKey,
        to: 'So11111111111111111111111111111111111111112',
        amount: 0.01,
      },
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.estimatedFee).toBeDefined();
    expect(typeof data.estimatedFee).toBe('number');
  });

  test('should get transaction history for wallet', async ({ apiContext, authenticatedUser, testWallet }) => {
    const response = await apiContext.get(`/api/wallet/history/${testWallet.publicKey}`, {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.transactions).toBeDefined();
    expect(Array.isArray(data.transactions)).toBeTruthy();
  });

  test('should resolve Solana domain names', async ({ apiContext, authenticatedUser }) => {
    const response = await apiContext.get('/api/wallet/resolve/solana.sol', {
      headers: {
        Authorization: `Bearer ${authenticatedUser.token}`,
      },
    });

    // May or may not resolve depending on the domain
    expect([200, 404]).toContain(response.status());
  });
});

test.describe('Health & Status API', () => {
  test('should return health status', async ({ apiContext }) => {
    const response = await apiContext.get('/health');

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.status).toBe('ok');
  });

  test('should return API version', async ({ apiContext }) => {
    const response = await apiContext.get('/api/version');

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.version).toBeDefined();
  });

  test('should return Solana cluster status', async ({ apiContext }) => {
    const response = await apiContext.get('/api/status/solana');

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.network).toBeDefined();
    expect(data.blockHeight).toBeDefined();
  });
});
