"""
Wallet Service for AI Wallet
"""
import sys
import os
from typing import Optional
import structlog

# Add solana-ai-agent to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../../solana-ai-agent/src'))

from solana_agentkit.agent import SolanaAgentKit
from solana.rpc.async_api import AsyncClient
from solders.keypair import Keypair
from solders.pubkey import Pubkey

logger = structlog.get_logger()


class WalletService:
    """Wallet service for blockchain operations"""
    
    def __init__(self, rpc_url: str, private_key: str):
        """
        Initialize wallet service
        
        Args:
            rpc_url: Solana RPC endpoint
            private_key: Base58 encoded private key
        """
        self.rpc_url = rpc_url
        self._agent: Optional[SolanaAgentKit] = None
        self._client: Optional[AsyncClient] = None
        
        try:
            self.keypair = Keypair.from_base58_string(private_key)
            logger.info("wallet_initialized", pubkey=str(self.keypair.pubkey()))
        except Exception as e:
            logger.error("wallet_init_failed", error=str(e))
            raise ValueError(f"Invalid private key: {e}")
    
    async def initialize(self):
        """Initialize connections"""
        try:
            self._client = AsyncClient(self.rpc_url)
            self._agent = SolanaAgentKit(
                rpc_url=self.rpc_url,
                keypair=self.keypair
            )
            logger.info("wallet_service_initialized")
        except Exception as e:
            logger.error("initialization_failed", error=str(e))
            raise
    
    async def close(self):
        """Close connections"""
        if self._client:
            await self._client.close()
    
    @property
    def agent(self) -> SolanaAgentKit:
        """Get agent instance"""
        if not self._agent:
            raise RuntimeError("Agent not initialized")
        return self._agent
    
    async def get_address(self) -> str:
        """Get wallet address"""
        return str(self.keypair.pubkey())
    
    async def get_balance(self, token_address: Optional[str] = None) -> str:
        """Get balance"""
        try:
            if token_address:
                balance = await self.agent.get_balance(Pubkey.from_string(token_address))
            else:
                balance = await self.agent.get_balance()
            return str(balance)
        except Exception as e:
            logger.error("get_balance_failed", error=str(e))
            raise
    
    async def transfer(
        self,
        to_address: str,
        amount: float,
        token_address: Optional[str] = None
    ) -> str:
        """Transfer tokens"""
        try:
            recipient = Pubkey.from_string(to_address)
            
            if token_address:
                tx_hash = await self.agent.transfer_tokens(
                    to=recipient,
                    amount=int(amount * 10**9),
                    mint=Pubkey.from_string(token_address)
                )
            else:
                tx_hash = await self.agent.transfer(
                    to=recipient,
                    amount=int(amount * 10**9)
                )
            
            return str(tx_hash)
        except Exception as e:
            logger.error("transfer_failed", error=str(e))
            raise
    
    async def trade(
        self,
        output_mint: str,
        input_amount: float,
        input_mint: Optional[str] = None,
        slippage_bps: int = 100
    ) -> str:
        """Trade tokens"""
        try:
            result = await self.agent.trade(
                output_mint=Pubkey.from_string(output_mint),
                input_amount=int(input_amount * 10**9),
                input_mint=Pubkey.from_string(input_mint) if input_mint else None,
                slippage_bps=slippage_bps
            )
            return str(result)
        except Exception as e:
            logger.error("trade_failed", error=str(e))
            raise
    
    async def mint_nft(self, name: str, uri: str, symbol: str = "NFT") -> str:
        """Mint NFT"""
        try:
            result = await self.agent.mint_nft(
                name=name,
                uri=uri,
                symbol=symbol
            )
            return str(result)
        except Exception as e:
            logger.error("mint_nft_failed", error=str(e))
            raise
    
    async def deploy_token(
        self,
        name: str,
        symbol: str,
        decimals: int = 9
    ) -> str:
        """Deploy token"""
        try:
            mint_address = await self.agent.deploy_token(decimals=decimals)
            return str(mint_address)
        except Exception as e:
            logger.error("deploy_token_failed", error=str(e))
            raise
    
    async def stake(self, amount: float) -> str:
        """Stake SOL"""
        try:
            result = await self.agent.stake(amount=int(amount * 10**9))
            return str(result)
        except Exception as e:
            logger.error("stake_failed", error=str(e))
            raise
    
    async def lend(self, amount: float, asset_mint: Optional[str] = None) -> str:
        """Lend asset"""
        try:
            result = await self.agent.lend_asset(
                amount=int(amount * 10**9),
                asset_mint=Pubkey.from_string(asset_mint) if asset_mint else None
            )
            return str(result)
        except Exception as e:
            logger.error("lend_failed", error=str(e))
            raise
