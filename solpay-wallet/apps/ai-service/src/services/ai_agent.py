"""
AI Agent Service - Wrapper for Solana AI Agent
"""
import sys
import os
from typing import Optional, Dict, Any, List
from decimal import Decimal
import asyncio
import structlog

# Add solana-ai-agent to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../../../solana-ai-agent/src'))

from solana_agentkit.agent import SolanaAgentKit
from solana.rpc.async_api import AsyncClient
from solders.keypair import Keypair
from solders.pubkey import Pubkey

logger = structlog.get_logger()


class AIAgentService:
    """Service for interacting with Solana AI Agent"""
    
    def __init__(
        self,
        rpc_url: str,
        private_key: str,
        openai_api_key: Optional[str] = None
    ):
        """
        Initialize AI Agent Service
        
        Args:
            rpc_url: Solana RPC endpoint
            private_key: Base58 encoded private key
            openai_api_key: OpenAI API key for AI features
        """
        self.rpc_url = rpc_url
        self.openai_api_key = openai_api_key
        self._agent: Optional[SolanaAgentKit] = None
        self._client: Optional[AsyncClient] = None
        
        try:
            # Initialize keypair from private key
            self.keypair = Keypair.from_base58_string(private_key)
            logger.info("ai_agent_initialized", pubkey=str(self.keypair.pubkey()))
        except Exception as e:
            logger.error("failed_to_initialize_keypair", error=str(e))
            raise ValueError(f"Invalid private key: {e}")
    
    async def initialize(self):
        """Initialize the AI agent"""
        try:
            self._client = AsyncClient(self.rpc_url)
            
            # Initialize Solana Agent Kit
            self._agent = SolanaAgentKit(
                rpc_url=self.rpc_url,
                keypair=self.keypair,
                openai_api_key=self.openai_api_key
            )
            
            logger.info("ai_agent_service_initialized")
        except Exception as e:
            logger.error("ai_agent_initialization_failed", error=str(e))
            raise
    
    async def close(self):
        """Close connections"""
        if self._client:
            await self._client.close()
    
    @property
    def agent(self) -> SolanaAgentKit:
        """Get the AI agent instance"""
        if not self._agent:
            raise RuntimeError("Agent not initialized. Call initialize() first.")
        return self._agent
    
    async def process_natural_language(self, query: str) -> Dict[str, Any]:
        """
        Process natural language query using AI
        
        Args:
            query: Natural language query
            
        Returns:
            Response with action and parameters
        """
        try:
            # Use the AI agent to process the query
            response = await self.agent.chat(query)
            
            return {
                "success": True,
                "response": response,
                "query": query
            }
        except Exception as e:
            logger.error("nl_processing_failed", error=str(e), query=query)
            return {
                "success": False,
                "error": str(e),
                "query": query
            }
    
    async def get_balance(self, token_address: Optional[str] = None) -> Dict[str, Any]:
        """
        Get wallet balance
        
        Args:
            token_address: Optional SPL token address
            
        Returns:
            Balance information
        """
        try:
            if token_address:
                # Get SPL token balance
                balance = await self.agent.get_balance(Pubkey.from_string(token_address))
            else:
                # Get SOL balance
                balance = await self.agent.get_balance()
            
            return {
                "success": True,
                "balance": str(balance),
                "token": token_address or "SOL"
            }
        except Exception as e:
            logger.error("get_balance_failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def transfer_tokens(
        self,
        to_address: str,
        amount: float,
        token_address: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Transfer tokens
        
        Args:
            to_address: Recipient address
            amount: Amount to transfer
            token_address: Optional SPL token address
            
        Returns:
            Transaction result
        """
        try:
            recipient = Pubkey.from_string(to_address)
            
            if token_address:
                # Transfer SPL token
                tx_hash = await self.agent.transfer_tokens(
                    to=recipient,
                    amount=int(amount * 10**9),  # Convert to lamports
                    mint=Pubkey.from_string(token_address)
                )
            else:
                # Transfer SOL
                tx_hash = await self.agent.transfer(
                    to=recipient,
                    amount=int(amount * 10**9)  # Convert to lamports
                )
            
            return {
                "success": True,
                "transaction_hash": str(tx_hash),
                "to": to_address,
                "amount": amount,
                "token": token_address or "SOL"
            }
        except Exception as e:
            logger.error("transfer_failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def trade_tokens(
        self,
        output_mint: str,
        input_amount: float,
        input_mint: Optional[str] = None,
        slippage_bps: int = 100
    ) -> Dict[str, Any]:
        """
        Trade tokens using Jupiter DEX
        
        Args:
            output_mint: Token to receive
            input_amount: Amount to trade
            input_mint: Token to trade (default: SOL)
            slippage_bps: Slippage tolerance in basis points
            
        Returns:
            Trade result
        """
        try:
            result = await self.agent.trade(
                output_mint=Pubkey.from_string(output_mint),
                input_amount=int(input_amount * 10**9),
                input_mint=Pubkey.from_string(input_mint) if input_mint else None,
                slippage_bps=slippage_bps
            )
            
            return {
                "success": True,
                "transaction_hash": str(result),
                "input_amount": input_amount,
                "output_mint": output_mint
            }
        except Exception as e:
            logger.error("trade_failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def mint_nft(
        self,
        name: str,
        uri: str,
        symbol: str = "NFT"
    ) -> Dict[str, Any]:
        """
        Mint an NFT
        
        Args:
            name: NFT name
            uri: Metadata URI
            symbol: NFT symbol
            
        Returns:
            Mint result
        """
        try:
            result = await self.agent.mint_nft(
                name=name,
                uri=uri,
                symbol=symbol
            )
            
            return {
                "success": True,
                "mint_address": str(result),
                "name": name,
                "symbol": symbol
            }
        except Exception as e:
            logger.error("mint_nft_failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def deploy_token(
        self,
        name: str,
        symbol: str,
        decimals: int = 9,
        initial_supply: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Deploy a new SPL token
        
        Args:
            name: Token name
            symbol: Token symbol
            decimals: Token decimals
            initial_supply: Initial supply
            
        Returns:
            Deployment result
        """
        try:
            mint_address = await self.agent.deploy_token(
                decimals=decimals
            )
            
            return {
                "success": True,
                "mint_address": str(mint_address),
                "name": name,
                "symbol": symbol,
                "decimals": decimals
            }
        except Exception as e:
            logger.error("deploy_token_failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def lend_asset(
        self,
        amount: float,
        asset_mint: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Lend asset on Solend
        
        Args:
            amount: Amount to lend
            asset_mint: Asset to lend (default: SOL)
            
        Returns:
            Lending result
        """
        try:
            result = await self.agent.lend_asset(
                amount=int(amount * 10**9),
                asset_mint=Pubkey.from_string(asset_mint) if asset_mint else None
            )
            
            return {
                "success": True,
                "transaction_hash": str(result),
                "amount": amount,
                "asset": asset_mint or "SOL"
            }
        except Exception as e:
            logger.error("lend_asset_failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def stake_tokens(
        self,
        amount: float
    ) -> Dict[str, Any]:
        """
        Stake SOL
        
        Args:
            amount: Amount to stake
            
        Returns:
            Staking result
        """
        try:
            result = await self.agent.stake(
                amount=int(amount * 10**9)
            )
            
            return {
                "success": True,
                "transaction_hash": str(result),
                "amount": amount
            }
        except Exception as e:
            logger.error("stake_failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def get_wallet_address(self) -> str:
        """Get wallet public address"""
        return str(self.keypair.pubkey())
