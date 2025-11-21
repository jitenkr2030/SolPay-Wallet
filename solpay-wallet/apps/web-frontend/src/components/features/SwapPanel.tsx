'use client';

import { useState, useEffect } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { ArrowDownUp, Settings, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Badge, Spinner } from '@/components/ui/Utilities';
import { formatTokenAmount, getPriceImpactSeverity, debounce } from '@/lib/utils';
import toast from 'react-hot-toast';

// Popular tokens on Solana
const POPULAR_TOKENS = [
  { symbol: 'SOL', name: 'Solana', mint: 'So11111111111111111111111111111111111111112', decimals: 9, logo: '◎' },
  { symbol: 'USDC', name: 'USD Coin', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6, logo: '$' },
  { symbol: 'USDT', name: 'Tether', mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6, logo: '₮' },
  { symbol: 'RAY', name: 'Raydium', mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', decimals: 6, logo: '☢' },
  { symbol: 'BONK', name: 'Bonk', mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', decimals: 5, logo: '🐕' },
];

interface SwapPanelProps {
  onSwapComplete?: () => void;
}

export function SwapPanel({ onSwapComplete }: SwapPanelProps) {
  const { publicKey, signTransaction } = useWallet();
  const { connection } = useConnection();
  
  const [inputToken, setInputToken] = useState(POPULAR_TOKENS[0]);
  const [outputToken, setOutputToken] = useState(POPULAR_TOKENS[1]);
  const [inputAmount, setInputAmount] = useState('');
  const [outputAmount, setOutputAmount] = useState('');
  const [slippage, setSlippage] = useState(0.5);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [quote, setQuote] = useState<any>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Fetch quote from Jupiter API
  const fetchQuote = async (amount: string) => {
    if (!amount || parseFloat(amount) <= 0) {
      setOutputAmount('');
      setQuote(null);
      return;
    }

    setIsFetchingQuote(true);
    try {
      const inputAmountLamports = Math.floor(
        parseFloat(amount) * Math.pow(10, inputToken.decimals)
      );

      const response = await fetch(
        `https://quote-api.jup.ag/v6/quote?inputMint=${inputToken.mint}&outputMint=${outputToken.mint}&amount=${inputAmountLamports}&slippageBps=${slippage * 100}`
      );

      if (!response.ok) throw new Error('Failed to fetch quote');

      const data = await response.json();
      setQuote(data);

      const outAmount = parseInt(data.outAmount) / Math.pow(10, outputToken.decimals);
      setOutputAmount(outAmount.toFixed(outputToken.decimals));
    } catch (error) {
      console.error('Quote error:', error);
      toast.error('Failed to fetch swap quote');
    } finally {
      setIsFetchingQuote(false);
    }
  };

  // Debounced quote fetching
  useEffect(() => {
    const debouncedFetch = debounce(fetchQuote, 500);
    debouncedFetch(inputAmount);
  }, [inputAmount, inputToken, outputToken, slippage]);

  // Swap tokens
  const handleSwapTokens = () => {
    const temp = inputToken;
    setInputToken(outputToken);
    setOutputToken(temp);
    setInputAmount(outputAmount);
    setOutputAmount(inputAmount);
  };

  // Execute swap
  const handleSwap = async () => {
    if (!publicKey || !signTransaction || !quote) {
      toast.error('Please connect wallet and get a quote first');
      return;
    }

    setIsLoading(true);
    try {
      // Get swap transaction from Jupiter
      const swapResponse = await fetch('https://quote-api.jup.ag/v6/swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteResponse: quote,
          userPublicKey: publicKey.toBase58(),
          wrapAndUnwrapSol: true,
        }),
      });

      if (!swapResponse.ok) throw new Error('Failed to get swap transaction');

      const { swapTransaction } = await swapResponse.json();

      // Deserialize transaction
      const swapTransactionBuf = Buffer.from(swapTransaction, 'base64');
      const transaction = await import('@solana/web3.js').then(({ VersionedTransaction }) =>
        VersionedTransaction.deserialize(swapTransactionBuf)
      );

      // Sign and send transaction
      const signedTransaction = await signTransaction(transaction);
      const rawTransaction = signedTransaction.serialize();
      const txid = await connection.sendRawTransaction(rawTransaction, {
        skipPreflight: true,
        maxRetries: 2,
      });

      // Confirm transaction
      await connection.confirmTransaction(txid, 'confirmed');

      toast.success(
        <div>
          <p>Swap successful!</p>
          <a
            href={`https://explorer.solana.com/tx/${txid}?cluster=devnet`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-solana-purple underline text-sm"
          >
            View on Explorer
          </a>
        </div>,
        { duration: 5000 }
      );

      // Reset form
      setInputAmount('');
      setOutputAmount('');
      setQuote(null);
      onSwapComplete?.();
    } catch (error: any) {
      console.error('Swap error:', error);
      toast.error(error.message || 'Swap failed');
    } finally {
      setIsLoading(false);
    }
  };

  const priceImpact = quote?.priceImpactPct ? parseFloat(quote.priceImpactPct) : 0;
  const priceImpactSeverity = getPriceImpactSeverity(priceImpact);

  return (
    <Card className="max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Swap</h3>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Settings */}
      {showSettings && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Slippage Tolerance
          </label>
          <div className="flex gap-2">
            {[0.1, 0.5, 1.0].map((value) => (
              <button
                key={value}
                onClick={() => setSlippage(value)}
                className={`px-3 py-1 rounded-md text-sm ${
                  slippage === value
                    ? 'bg-solana-purple text-white'
                    : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {value}%
              </button>
            ))}
            <input
              type="number"
              value={slippage}
              onChange={(e) => setSlippage(parseFloat(e.target.value) || 0.5)}
              className="w-16 px-2 py-1 border border-gray-300 rounded-md text-sm"
              step="0.1"
              min="0.1"
              max="50"
            />
          </div>
        </div>
      )}

      {/* Input Token */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">You Pay</label>
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <select
              value={inputToken.mint}
              onChange={(e) => {
                const token = POPULAR_TOKENS.find((t) => t.mint === e.target.value);
                if (token) setInputToken(token);
              }}
              className="bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm font-medium"
            >
              {POPULAR_TOKENS.map((token) => (
                <option key={token.mint} value={token.mint}>
                  {token.logo} {token.symbol}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={inputAmount}
              onChange={(e) => setInputAmount(e.target.value)}
              placeholder="0.00"
              className="flex-1 bg-transparent text-right text-2xl font-semibold outline-none"
            />
          </div>
        </div>
      </div>

      {/* Swap Button */}
      <div className="flex justify-center -my-2 relative z-10">
        <button
          onClick={handleSwapTokens}
          className="p-2 bg-white border border-gray-200 rounded-full shadow-md hover:bg-gray-50 transition-colors"
        >
          <ArrowDownUp className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* Output Token */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">You Receive</label>
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <select
              value={outputToken.mint}
              onChange={(e) => {
                const token = POPULAR_TOKENS.find((t) => t.mint === e.target.value);
                if (token) setOutputToken(token);
              }}
              className="bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm font-medium"
            >
              {POPULAR_TOKENS.map((token) => (
                <option key={token.mint} value={token.mint}>
                  {token.logo} {token.symbol}
                </option>
              ))}
            </select>
            <div className="flex-1 text-right">
              {isFetchingQuote ? (
                <Spinner size="sm" className="ml-auto" />
              ) : (
                <span className="text-2xl font-semibold">
                  {outputAmount || '0.00'}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quote Details */}
      {quote && (
        <div className="mt-4 p-3 bg-gray-50 rounded-lg space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Rate</span>
            <span className="font-medium">
              1 {inputToken.symbol} = {(parseFloat(outputAmount) / parseFloat(inputAmount)).toFixed(6)} {outputToken.symbol}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Price Impact</span>
            <span className={`font-medium ${
              priceImpactSeverity === 'high' ? 'text-red-600' :
              priceImpactSeverity === 'medium' ? 'text-yellow-600' :
              'text-green-600'
            }`}>
              {priceImpact.toFixed(2)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Minimum Received</span>
            <span className="font-medium">
              {formatTokenAmount(quote.otherAmountThreshold, outputToken.decimals, 6)} {outputToken.symbol}
            </span>
          </div>
        </div>
      )}

      {/* Warning for high price impact */}
      {priceImpactSeverity === 'high' && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">
            High price impact! You may receive significantly less than expected.
          </p>
        </div>
      )}

      {/* Swap Button */}
      <Button
        className="w-full mt-4"
        size="lg"
        onClick={handleSwap}
        isLoading={isLoading}
        disabled={!quote || !publicKey || isLoading}
      >
        {!publicKey
          ? 'Connect Wallet'
          : !inputAmount
          ? 'Enter Amount'
          : !quote
          ? 'Fetching Quote...'
          : `Swap ${inputToken.symbol} for ${outputToken.symbol}`}
      </Button>
    </Card>
  );
}
