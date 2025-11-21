import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wallet, WalletStatus, Network } from './wallet.entity';
import { CreateWalletDto, UpdateWalletDto, SyncWalletDto, TransferDto } from './dto/wallet.dto';
import {
  NotFoundException,
  ConflictException,
  InsufficientBalanceException,
  SolanaRPCException,
} from '../../common/exceptions';
import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction, SystemProgram, sendAndConfirmTransaction, Keypair } from '@solana/web3.js';
import { getAssociatedTokenAddress, createAssociatedTokenAccountInstruction, createTransferInstruction, getAccount, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WalletsService {
  private readonly logger = new Logger(WalletsService.name);
  private connection: Connection;

  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,
    private readonly configService: ConfigService,
  ) {
    const rpcUrl = this.configService.get<string>('SOLANA_RPC_URL') || 'https://api.mainnet-beta.solana.com';
    this.connection = new Connection(rpcUrl, 'confirmed');
  }

  async create(userId: string, dto: CreateWalletDto): Promise<Wallet> {
    this.logger.log(`Creating wallet for user: ${userId}`);

    // Check if wallet address already exists
    const existing = await this.walletRepository.findOne({
      where: { address: dto.address, userId },
    });

    if (existing) {
      throw new ConflictException('Wallet address already exists for this user');
    }

    // If isPrimary is true, unset other primary wallets
    if (dto.isPrimary) {
      await this.walletRepository.update(
        { userId, isPrimary: true },
        { isPrimary: false },
      );
    }

    const wallet = this.walletRepository.create({
      ...dto,
      userId,
      network: dto.network || Network.MAINNET,
      status: WalletStatus.ACTIVE,
    });

    const savedWallet = await this.walletRepository.save(wallet);
    this.logger.log(`Wallet created: ${savedWallet.id}`);

    // Sync balances immediately
    await this.syncBalances(savedWallet.id, { syncTokens: true, syncNFTs: false });

    return savedWallet;
  }

  async findById(id: string): Promise<Wallet> {
    const wallet = await this.walletRepository.findOne({
      where: { id },
      relations: ['user', 'transactions'],
    });

    if (!wallet) {
      throw new NotFoundException(`Wallet with ID ${id} not found`);
    }

    return wallet;
  }

  async findByAddress(address: string): Promise<Wallet | null> {
    return this.walletRepository.findOne({
      where: { address },
      relations: ['user'],
    });
  }

  async findByUserId(userId: string): Promise<Wallet[]> {
    return this.walletRepository.find({
      where: { userId },
      order: { isPrimary: 'DESC', createdAt: 'DESC' },
    });
  }

  async findPrimaryWallet(userId: string): Promise<Wallet | null> {
    return this.walletRepository.findOne({
      where: { userId, isPrimary: true },
    });
  }

  async update(id: string, dto: UpdateWalletDto): Promise<Wallet> {
    this.logger.log(`Updating wallet: ${id}`);

    const wallet = await this.findById(id);

    // If setting as primary, unset other primary wallets
    if (dto.isPrimary) {
      await this.walletRepository.update(
        { userId: wallet.userId, isPrimary: true },
        { isPrimary: false },
      );
    }

    Object.assign(wallet, dto);
    return this.walletRepository.save(wallet);
  }

  async syncBalances(id: string, dto: SyncWalletDto): Promise<Wallet> {
    this.logger.log(`Syncing balances for wallet: ${id}`);

    const wallet = await this.findById(id);

    try {
      const pubkey = new PublicKey(wallet.address);

      // Get SOL balance
      const solBalance = await this.connection.getBalance(pubkey);
      
      wallet.balances = [
        {
          mint: 'So11111111111111111111111111111111111111112',
          amount: solBalance.toString(),
          decimals: 9,
          uiAmount: solBalance / LAMPORTS_PER_SOL,
          symbol: 'SOL',
          lastUpdated: new Date(),
        },
      ];

      // Get SPL token balances
      if (dto.syncTokens) {
        const tokenAccounts = await this.connection.getParsedTokenAccountsByOwner(
          pubkey,
          { programId: TOKEN_PROGRAM_ID },
        );

        wallet.tokens = tokenAccounts.value.map((account) => {
          const data = account.account.data.parsed.info;
          return {
            mint: data.mint,
            tokenAccount: account.pubkey.toString(),
            amount: data.tokenAmount.amount,
            decimals: data.tokenAmount.decimals,
            uiAmount: data.tokenAmount.uiAmount,
            symbol: data.tokenAmount.symbol || 'UNKNOWN',
            name: data.tokenAmount.name || 'Unknown Token',
            logoUri: null,
          };
        }).filter(token => token.uiAmount > 0);

        // Add token balances to main balances array
        wallet.tokens.forEach(token => {
          wallet.balances.push({
            mint: token.mint,
            amount: token.amount,
            decimals: token.decimals,
            uiAmount: token.uiAmount,
            symbol: token.symbol,
            lastUpdated: new Date(),
          });
        });
      }

      // Get NFTs (simplified - would need metadata parsing in production)
      if (dto.syncNFTs) {
        const nftAccounts = await this.connection.getParsedTokenAccountsByOwner(
          pubkey,
          { programId: TOKEN_PROGRAM_ID },
        );

        wallet.nfts = nftAccounts.value
          .filter(account => {
            const data = account.account.data.parsed.info;
            return data.tokenAmount.amount === '1' && data.tokenAmount.decimals === 0;
          })
          .map(account => {
            const data = account.account.data.parsed.info;
            return {
              mint: data.mint,
              name: 'NFT',
              symbol: 'NFT',
              uri: '',
              image: null,
              collection: null,
            };
          });
      }

      wallet.lastSyncedAt = new Date();
      const updatedWallet = await this.walletRepository.save(wallet);

      this.logger.log(`Wallet synced successfully: ${id}`);
      return updatedWallet;

    } catch (error) {
      this.logger.error(`Failed to sync wallet ${id}: ${error.message}`);
      throw new SolanaRPCException('Failed to sync wallet balances');
    }
  }

  async getBalance(id: string, mint: string = 'So11111111111111111111111111111111111111112'): Promise<{
    mint: string;
    amount: string;
    uiAmount: number;
    symbol: string;
  }> {
    const wallet = await this.findById(id);

    // Sync first to get latest balance
    await this.syncBalances(id, { syncTokens: true, syncNFTs: false });

    const balance = wallet.balances?.find(b => b.mint === mint);
    
    if (!balance) {
      return {
        mint,
        amount: '0',
        uiAmount: 0,
        symbol: mint === 'So11111111111111111111111111111111111111112' ? 'SOL' : 'UNKNOWN',
      };
    }

    return {
      mint: balance.mint,
      amount: balance.amount,
      uiAmount: balance.uiAmount,
      symbol: balance.symbol || 'UNKNOWN',
    };
  }

  async transfer(walletId: string, dto: TransferDto, signerKeypair?: Keypair): Promise<string> {
    this.logger.log(`Transferring from wallet: ${walletId}`);

    const wallet = await this.findById(walletId);

    if (wallet.status !== WalletStatus.ACTIVE) {
      throw new ConflictException('Wallet is not active');
    }

    try {
      const fromPubkey = new PublicKey(wallet.address);
      const toPubkey = new PublicKey(dto.toAddress);
      const amount = parseFloat(dto.amount);

      // Check if this is SOL or SPL token transfer
      const isSOL = dto.mint === 'So11111111111111111111111111111111111111112';

      if (isSOL) {
        // SOL transfer
        const balance = await this.getBalance(walletId);
        if (parseFloat(balance.amount) / LAMPORTS_PER_SOL < amount) {
          throw new InsufficientBalanceException('Insufficient SOL balance');
        }

        const transaction = new Transaction().add(
          SystemProgram.transfer({
            fromPubkey,
            toPubkey,
            lamports: amount * LAMPORTS_PER_SOL,
          }),
        );

        if (!signerKeypair) {
          throw new Error('Signer keypair required for custodial wallets');
        }

        const signature = await sendAndConfirmTransaction(
          this.connection,
          transaction,
          [signerKeypair],
        );

        this.logger.log(`Transfer successful: ${signature}`);
        return signature;

      } else {
        // SPL token transfer
        const mintPubkey = new PublicKey(dto.mint);
        
        const fromTokenAccount = await getAssociatedTokenAddress(
          mintPubkey,
          fromPubkey,
        );

        const toTokenAccount = await getAssociatedTokenAddress(
          mintPubkey,
          toPubkey,
        );

        const transaction = new Transaction();

        // Check if recipient token account exists
        try {
          await getAccount(this.connection, toTokenAccount);
        } catch (error) {
          // Create associated token account if it doesn't exist
          transaction.add(
            createAssociatedTokenAccountInstruction(
              fromPubkey,
              toTokenAccount,
              toPubkey,
              mintPubkey,
            ),
          );
        }

        // Get token info for decimals
        const tokenBalance = wallet.tokens?.find(t => t.mint === dto.mint);
        const decimals = tokenBalance?.decimals || 9;

        // Add transfer instruction
        transaction.add(
          createTransferInstruction(
            fromTokenAccount,
            toTokenAccount,
            fromPubkey,
            amount * Math.pow(10, decimals),
          ),
        );

        if (!signerKeypair) {
          throw new Error('Signer keypair required for custodial wallets');
        }

        const signature = await sendAndConfirmTransaction(
          this.connection,
          transaction,
          [signerKeypair],
        );

        this.logger.log(`Token transfer successful: ${signature}`);
        return signature;
      }

    } catch (error) {
      this.logger.error(`Transfer failed: ${error.message}`);
      throw new SolanaRPCException(`Transfer failed: ${error.message}`);
    }
  }

  async getTransactionHistory(address: string, limit: number = 20) {
    try {
      const publicKey = new PublicKey(address);
      
      const signatures = await this.connection.getSignaturesForAddress(
        publicKey,
        { limit }
      );

      return signatures.map((sig) => ({
        signature: sig.signature,
        slot: sig.slot,
        blockTime: sig.blockTime,
        err: sig.err,
        memo: sig.memo,
      }));
    } catch (error) {
      this.logger.error(`Failed to get transaction history: ${error.message}`);
      throw new SolanaRPCException('Failed to fetch transaction history');
    }
  }

  async getTransaction(signature: string) {
    try {
      const tx = await this.connection.getParsedTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });
      return tx;
    } catch (error) {
      this.logger.error(`Failed to get transaction: ${error.message}`);
      throw new SolanaRPCException('Failed to fetch transaction');
    }
  }

  async freeze(id: string): Promise<Wallet> {
    this.logger.log(`Freezing wallet: ${id}`);

    const wallet = await this.findById(id);
    wallet.status = WalletStatus.FROZEN;

    return this.walletRepository.save(wallet);
  }

  async unfreeze(id: string): Promise<Wallet> {
    this.logger.log(`Unfreezing wallet: ${id}`);

    const wallet = await this.findById(id);
    wallet.status = WalletStatus.ACTIVE;

    return this.walletRepository.save(wallet);
  }

  async close(id: string): Promise<Wallet> {
    this.logger.log(`Closing wallet: ${id}`);

    const wallet = await this.findById(id);
    wallet.status = WalletStatus.CLOSED;

    return this.walletRepository.save(wallet);
  }

  async delete(id: string): Promise<void> {
    this.logger.log(`Deleting wallet: ${id}`);

    const wallet = await this.findById(id);
    await this.walletRepository.remove(wallet);

    this.logger.log(`Wallet deleted: ${id}`);
  }
}
