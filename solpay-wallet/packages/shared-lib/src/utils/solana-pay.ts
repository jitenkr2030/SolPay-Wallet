import { PublicKey, Keypair } from '@solana/web3.js';
import { SolanaPayRequest } from '../types';
import { SOLANA_PAY } from '../constants';

/**
 * Create a Solana Pay URL for payment requests
 */
export function createSolanaPayUrl(request: SolanaPayRequest): string {
  const { recipient, amount, splToken, reference, label, message, memo } = request;

  // Validate recipient
  try {
    new PublicKey(recipient);
  } catch {
    throw new Error('Invalid recipient public key');
  }

  // Build URL
  let url = `${SOLANA_PAY.PROTOCOL}${recipient}`;
  const params: string[] = [];

  if (amount) {
    params.push(`amount=${amount}`);
  }

  if (splToken) {
    params.push(`spl-token=${splToken}`);
  }

  if (reference && reference.length > 0) {
    reference.forEach(ref => {
      params.push(`reference=${ref}`);
    });
  }

  if (label) {
    params.push(`label=${encodeURIComponent(label)}`);
  }

  if (message) {
    params.push(`message=${encodeURIComponent(message)}`);
  }

  if (memo) {
    params.push(`memo=${encodeURIComponent(memo)}`);
  }

  if (params.length > 0) {
    url += `?${params.join('&')}`;
  }

  return url;
}

/**
 * Parse a Solana Pay URL
 */
export function parseSolanaPayUrl(url: string): SolanaPayRequest {
  if (!url.startsWith(SOLANA_PAY.PROTOCOL)) {
    throw new Error('Invalid Solana Pay URL');
  }

  const withoutProtocol = url.slice(SOLANA_PAY.PROTOCOL.length);
  const [recipientPart, queryPart] = withoutProtocol.split('?');

  // Validate recipient
  try {
    new PublicKey(recipientPart);
  } catch {
    throw new Error('Invalid recipient in Solana Pay URL');
  }

  const result: SolanaPayRequest = {
    recipient: recipientPart,
  };

  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    
    const amount = params.get('amount');
    if (amount) result.amount = amount;

    const splToken = params.get('spl-token');
    if (splToken) result.splToken = splToken;

    const references = params.getAll('reference');
    if (references.length > 0) result.reference = references;

    const label = params.get('label');
    if (label) result.label = decodeURIComponent(label);

    const message = params.get('message');
    if (message) result.message = decodeURIComponent(message);

    const memo = params.get('memo');
    if (memo) result.memo = decodeURIComponent(memo);
  }

  return result;
}

/**
 * Generate a unique reference keypair for invoice tracking
 */
export function generateReference(): { publicKey: string; secretKey: Uint8Array } {
  const keypair = Keypair.generate();
  return {
    publicKey: keypair.publicKey.toBase58(),
    secretKey: keypair.secretKey,
  };
}

/**
 * Create invoice data with reference
 */
export function createInvoicePayload(
  merchantPubkey: string,
  amount: string,
  options?: {
    splToken?: string;
    label?: string;
    message?: string;
    memo?: string;
  }
): { url: string; reference: string } {
  const reference = generateReference();
  
  const url = createSolanaPayUrl({
    recipient: merchantPubkey,
    amount,
    splToken: options?.splToken,
    reference: [reference.publicKey],
    label: options?.label,
    message: options?.message,
    memo: options?.memo,
  });

  return {
    url,
    reference: reference.publicKey,
  };
}

/**
 * Validate Solana Pay URL structure
 */
export function isValidSolanaPayUrl(url: string): boolean {
  try {
    parseSolanaPayUrl(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Extract reference from transaction instructions
 * Used for matching payments to invoices
 */
export function extractReferencesFromInstructions(
  instructions: Array<{ keys: Array<{ pubkey: PublicKey }> }>
): string[] {
  const references: Set<string> = new Set();
  
  for (const instruction of instructions) {
    for (const key of instruction.keys) {
      // Reference keys are typically non-signer, non-writable accounts
      references.add(key.pubkey.toBase58());
    }
  }
  
  return Array.from(references);
}
