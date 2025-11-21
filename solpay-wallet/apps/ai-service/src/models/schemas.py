"""
Pydantic models for AI Service API
"""
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime


class ChatRequest(BaseModel):
    """Natural language chat request"""
    message: str = Field(..., description="Natural language message")
    user_id: Optional[str] = Field(None, description="User ID")
    session_id: Optional[str] = Field(None, description="Session ID")


class ChatResponse(BaseModel):
    """Chat response"""
    success: bool
    response: str
    query: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    session_id: Optional[str] = None


class BalanceRequest(BaseModel):
    """Balance check request"""
    token_address: Optional[str] = Field(None, description="SPL token address (None for SOL)")


class BalanceResponse(BaseModel):
    """Balance response"""
    success: bool
    balance: str
    token: str
    wallet_address: str


class TransferRequest(BaseModel):
    """Token transfer request"""
    to_address: str = Field(..., description="Recipient address")
    amount: float = Field(..., gt=0, description="Amount to transfer")
    token_address: Optional[str] = Field(None, description="SPL token address (None for SOL)")


class TransferResponse(BaseModel):
    """Transfer response"""
    success: bool
    transaction_hash: Optional[str] = None
    to: str
    amount: float
    token: str
    error: Optional[str] = None


class TradeRequest(BaseModel):
    """Token trade request"""
    output_mint: str = Field(..., description="Token to receive")
    input_amount: float = Field(..., gt=0, description="Amount to trade")
    input_mint: Optional[str] = Field(None, description="Token to trade (None for SOL)")
    slippage_bps: int = Field(100, description="Slippage tolerance in basis points")


class TradeResponse(BaseModel):
    """Trade response"""
    success: bool
    transaction_hash: Optional[str] = None
    input_amount: float
    output_mint: str
    error: Optional[str] = None


class MintNFTRequest(BaseModel):
    """NFT minting request"""
    name: str = Field(..., description="NFT name")
    uri: str = Field(..., description="Metadata URI")
    symbol: str = Field("NFT", description="NFT symbol")


class MintNFTResponse(BaseModel):
    """NFT minting response"""
    success: bool
    mint_address: Optional[str] = None
    name: str
    symbol: str
    error: Optional[str] = None


class DeployTokenRequest(BaseModel):
    """Token deployment request"""
    name: str = Field(..., description="Token name")
    symbol: str = Field(..., description="Token symbol")
    decimals: int = Field(9, ge=0, le=18, description="Token decimals")
    initial_supply: Optional[float] = Field(None, description="Initial supply")


class DeployTokenResponse(BaseModel):
    """Token deployment response"""
    success: bool
    mint_address: Optional[str] = None
    name: str
    symbol: str
    decimals: int
    error: Optional[str] = None


class LendRequest(BaseModel):
    """Lending request"""
    amount: float = Field(..., gt=0, description="Amount to lend")
    asset_mint: Optional[str] = Field(None, description="Asset to lend (None for SOL)")


class LendResponse(BaseModel):
    """Lending response"""
    success: bool
    transaction_hash: Optional[str] = None
    amount: float
    asset: str
    error: Optional[str] = None


class StakeRequest(BaseModel):
    """Staking request"""
    amount: float = Field(..., gt=0, description="Amount to stake")


class StakeResponse(BaseModel):
    """Staking response"""
    success: bool
    transaction_hash: Optional[str] = None
    amount: float
    error: Optional[str] = None


class WalletInfoResponse(BaseModel):
    """Wallet information response"""
    address: str
    network: str


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    version: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    services: Dict[str, str]


class ErrorResponse(BaseModel):
    """Error response"""
    error: str
    detail: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class WebSocketMessage(BaseModel):
    """WebSocket message format"""
    type: str = Field(..., description="Message type")
    data: Dict[str, Any] = Field(..., description="Message data")
    timestamp: datetime = Field(default_factory=datetime.utcnow)
