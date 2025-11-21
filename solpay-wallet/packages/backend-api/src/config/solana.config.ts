import { registerAs } from '@nestjs/config';

export default registerAs('solana', () => ({
  network: process.env.SOLANA_NETWORK || 'devnet',
  rpcUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
  wsUrl: process.env.SOLANA_WS_URL || 'wss://api.devnet.solana.com',
  commitment: 'confirmed',
}));
