"""
AI Service for natural language processing
"""
import sys
import os
from typing import Optional
import structlog

# Add solana-ai-agent to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../../solana-ai-agent/src'))

from solana_agentkit.agent import SolanaAgentKit
from solders.keypair import Keypair

logger = structlog.get_logger()


class AIService:
    """AI service for natural language interaction"""
    
    def __init__(
        self,
        rpc_url: str,
        private_key: str,
        openai_api_key: Optional[str] = None
    ):
        """
        Initialize AI service
        
        Args:
            rpc_url: Solana RPC endpoint
            private_key: Base58 encoded private key
            openai_api_key: OpenAI API key
        """
        self.rpc_url = rpc_url
        self.openai_api_key = openai_api_key
        self._agent: Optional[SolanaAgentKit] = None
        
        try:
            self.keypair = Keypair.from_base58_string(private_key)
            logger.info("ai_service_initialized", pubkey=str(self.keypair.pubkey()))
        except Exception as e:
            logger.error("ai_init_failed", error=str(e))
            raise ValueError(f"Invalid private key: {e}")
    
    async def initialize(self):
        """Initialize AI agent"""
        try:
            self._agent = SolanaAgentKit(
                rpc_url=self.rpc_url,
                keypair=self.keypair,
                openai_api_key=self.openai_api_key
            )
            logger.info("ai_agent_initialized")
        except Exception as e:
            logger.error("ai_initialization_failed", error=str(e))
            raise
    
    @property
    def agent(self) -> SolanaAgentKit:
        """Get agent instance"""
        if not self._agent:
            raise RuntimeError("AI agent not initialized")
        return self._agent
    
    async def process_message(self, message: str) -> str:
        """
        Process natural language message
        
        Args:
            message: User message
            
        Returns:
            AI response
        """
        try:
            if not self.openai_api_key:
                # Simple command parser without AI
                return await self._parse_command(message)
            
            # Use AI to process message
            response = await self.agent.chat(message)
            return response
        except Exception as e:
            logger.error("process_message_failed", error=str(e))
            return f"Error: {str(e)}"
    
    async def _parse_command(self, message: str) -> str:
        """
        Simple command parser (fallback when no OpenAI key)
        
        Args:
            message: User message
            
        Returns:
            Parsed response
        """
        message_lower = message.lower()
        
        if "balance" in message_lower or "how much" in message_lower:
            return "To check your balance, use the Balance tab or API endpoint."
        
        elif "send" in message_lower or "transfer" in message_lower:
            return "To send tokens, use the Transfer tab or provide recipient address and amount."
        
        elif "trade" in message_lower or "swap" in message_lower or "buy" in message_lower:
            return "To trade tokens, use the Trade tab or specify the tokens you want to swap."
        
        elif "nft" in message_lower or "mint" in message_lower:
            return "To mint an NFT, use the NFT tab or provide name, URI, and symbol."
        
        elif "stake" in message_lower:
            return "To stake SOL, use the Stake tab or specify the amount."
        
        elif "lend" in message_lower:
            return "To lend assets, use the Lend tab or specify the amount."
        
        elif "help" in message_lower:
            return """Available commands:
- Check balance: "What's my balance?"
- Transfer: "Send 10 SOL to [address]"
- Trade: "Buy 100 USDC"
- Mint NFT: "Mint an NFT called 'My Art'"
- Stake: "Stake 50 SOL"
- Lend: "Lend 100 USDC"

Note: OpenAI API key required for full natural language processing."""
        
        else:
            return "I'm not sure what you mean. Type 'help' for available commands."
