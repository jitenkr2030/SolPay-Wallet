import { faker } from '@faker-js/faker';
import { Keypair } from '@solana/web3.js';

// Generate random user data
export function generateUser() {
  return {
    email: faker.internet.email(),
    password: faker.internet.password({ length: 12 }),
    name: faker.person.fullName(),
  };
}

// Generate random merchant data
export function generateMerchant() {
  return {
    email: faker.internet.email(),
    password: faker.internet.password({ length: 12 }),
    name: faker.company.name(),
    businessName: faker.company.name(),
    website: faker.internet.url(),
  };
}

// Generate random invoice data
export function generateInvoice() {
  return {
    amount: faker.number.float({ min: 0.01, max: 100, multipleOf: 0.01 }),
    memo: faker.commerce.productDescription().substring(0, 100),
    expiresAt: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
  };
}

// Generate random transaction data
export function generateTransaction() {
  const senderKeypair = Keypair.generate();
  const receiverKeypair = Keypair.generate();

  return {
    fromAddress: senderKeypair.publicKey.toBase58(),
    toAddress: receiverKeypair.publicKey.toBase58(),
    amount: faker.number.float({ min: 0.001, max: 10, multipleOf: 0.001 }),
    signature: faker.string.alphanumeric(88),
  };
}

// Generate random API key data
export function generateApiKey() {
  return {
    name: faker.lorem.words(2),
    permissions: ['read:transactions', 'create:invoices'],
  };
}

// Generate random webhook data
export function generateWebhook() {
  return {
    url: faker.internet.url() + '/webhook',
    events: ['invoice.paid', 'transaction.confirmed'],
    secret: faker.string.alphanumeric(32),
  };
}

// Generate Solana keypair
export function generateKeypair() {
  const keypair = Keypair.generate();
  return {
    publicKey: keypair.publicKey.toBase58(),
    secretKey: Buffer.from(keypair.secretKey).toString('base64'),
  };
}

// Wait utility
export async function wait(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Format SOL amount
export function formatSOL(lamports: number): number {
  return lamports / 1_000_000_000;
}

// Parse SOL to lamports
export function toLamports(sol: number): number {
  return Math.round(sol * 1_000_000_000);
}
