import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

// Tailwind class merge utility
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format SOL amount
export function formatSol(lamports: number | string, decimals: number = 4): string {
  const sol = typeof lamports === 'string' 
    ? parseFloat(lamports) / 1e9 
    : lamports / 1e9;
  return sol.toFixed(decimals);
}

// Format token amount
export function formatTokenAmount(
  amount: number | string,
  decimals: number,
  displayDecimals: number = 4
): string {
  const value = typeof amount === 'string' ? parseFloat(amount) : amount;
  const adjusted = value / Math.pow(10, decimals);
  return adjusted.toFixed(displayDecimals);
}

// Format USD value
export function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

// Shorten public key
export function shortenAddress(address: string, chars: number = 4): string {
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

// Format date
export function formatDate(date: string | Date): string {
  return format(new Date(date), 'MMM d, yyyy');
}

// Format datetime
export function formatDateTime(date: string | Date): string {
  return format(new Date(date), 'MMM d, yyyy h:mm a');
}

// Format relative time
export function formatRelativeTime(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

// Format transaction status
export function getTransactionStatusColor(status: string): string {
  switch (status) {
    case 'confirmed':
      return 'text-green-600 bg-green-100';
    case 'pending':
      return 'text-yellow-600 bg-yellow-100';
    case 'failed':
      return 'text-red-600 bg-red-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
}

// Format transaction type
export function getTransactionTypeIcon(type: string): string {
  switch (type) {
    case 'send':
      return '↑';
    case 'receive':
      return '↓';
    case 'swap':
      return '⇄';
    case 'invoice':
      return '📄';
    default:
      return '•';
  }
}

// Copy to clipboard
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Validate Solana address
export function isValidSolanaAddress(address: string): boolean {
  try {
    // Basic validation - check length and base58 characters
    if (address.length < 32 || address.length > 44) return false;
    const base58Chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    return address.split('').every((char) => base58Chars.includes(char));
  } catch {
    return false;
  }
}

// Parse lamports to SOL
export function lamportsToSol(lamports: number): number {
  return lamports / 1e9;
}

// Parse SOL to lamports
export function solToLamports(sol: number): number {
  return Math.floor(sol * 1e9);
}

// Calculate price impact severity
export function getPriceImpactSeverity(priceImpact: number): 'low' | 'medium' | 'high' {
  if (priceImpact < 1) return 'low';
  if (priceImpact < 5) return 'medium';
  return 'high';
}

// Get explorer URL
export function getExplorerUrl(
  signature: string,
  type: 'tx' | 'address' = 'tx',
  cluster: 'mainnet-beta' | 'devnet' = 'devnet'
): string {
  const base = 'https://explorer.solana.com';
  return `${base}/${type}/${signature}?cluster=${cluster}`;
}

// Debounce function
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// Sleep utility
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
