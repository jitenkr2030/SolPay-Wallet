import { format, formatDistanceToNow, isAfter, isBefore } from 'date-fns';
import { InvoiceStatus, TransactionStatus } from './types';

// Format Solana address
export function formatAddress(address: string, length: number = 4): string {
  if (!address) return '';
  if (address.length <= length * 2) return address;
  return `${address.slice(0, length)}...${address.slice(-length)}`;
}

// Format SOL amount
export function formatSOL(amount: number, decimals: number = 4): string {
  return amount.toFixed(decimals);
}

// Format currency
export function formatCurrency(amount: number, currency: string = 'SOL'): string {
  if (currency === 'SOL') {
    return `${formatSOL(amount)} SOL`;
  }
  return `${amount.toFixed(2)} ${currency}`;
}

// Format date
export function formatDate(date: string | Date, formatStr: string = 'PPp'): string {
  try {
    return format(new Date(date), formatStr);
  } catch (error) {
    return 'Invalid date';
  }
}

// Format relative time
export function formatRelativeTime(date: string | Date): string {
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch (error) {
    return 'Unknown';
  }
}

// Check if invoice is expired
export function isInvoiceExpired(expiresAt: string): boolean {
  return isBefore(new Date(expiresAt), new Date());
}

// Check if invoice is expiring soon (within 5 minutes)
export function isInvoiceExpiringSoon(expiresAt: string): boolean {
  const now = new Date();
  const expiry = new Date(expiresAt);
  const fiveMinutes = 5 * 60 * 1000;
  return isAfter(expiry, now) && (expiry.getTime() - now.getTime()) < fiveMinutes;
}

// Get status color for invoices
export function getInvoiceStatusColor(status: InvoiceStatus): string {
  const colors: Record<InvoiceStatus, string> = {
    pending: 'yellow',
    paid: 'green',
    expired: 'gray',
    cancelled: 'red',
  };
  return colors[status] || 'gray';
}

// Get status color for transactions
export function getTransactionStatusColor(status: TransactionStatus): string {
  const colors: Record<TransactionStatus, string> = {
    pending: 'yellow',
    confirmed: 'green',
    failed: 'red',
  };
  return colors[status] || 'gray';
}

// Generate Solana Pay URL
export function generateSolanaPayUrl(
  recipient: string,
  amount?: number,
  label?: string,
  message?: string,
  memo?: string
): string {
  const url = new URL(`solana:${recipient}`);

  if (amount !== undefined) {
    url.searchParams.append('amount', amount.toString());
  }
  if (label) {
    url.searchParams.append('label', label);
  }
  if (message) {
    url.searchParams.append('message', message);
  }
  if (memo) {
    url.searchParams.append('memo', memo);
  }

  return url.toString();
}

// Validate Solana address
export function isValidSolanaAddress(address: string): boolean {
  try {
    // Basic validation: check length and characters
    const addressRegex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
    return addressRegex.test(address);
  } catch (error) {
    return false;
  }
}

// Validate email
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate URL
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return url.startsWith('http://') || url.startsWith('https://');
  } catch (error) {
    return false;
  }
}

// Copy to clipboard
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

// Download text as file
export function downloadTextFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Calculate percentage change
export function calculatePercentageChange(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
}

// Format percentage
export function formatPercentage(value: number, decimals: number = 1): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

// Truncate text
export function truncateText(text: string, maxLength: number = 50): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
}

// Get explorer URL
export function getExplorerUrl(
  signature: string,
  cluster: 'mainnet-beta' | 'devnet' | 'testnet' = 'mainnet-beta'
): string {
  const clusterParam = cluster === 'mainnet-beta' ? '' : `?cluster=${cluster}`;
  return `https://explorer.solana.com/tx/${signature}${clusterParam}`;
}

// Debounce function
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

// Sleep utility
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Class names utility
export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}
