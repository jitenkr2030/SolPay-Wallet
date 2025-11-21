"""
API Routes for AI Service
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any
import structlog

from ..models.schemas import (
    ChatRequest, ChatResponse,
    BalanceRequest, BalanceResponse,
    TransferRequest, TransferResponse,
    TradeRequest, TradeResponse,
    MintNFTRequest, MintNFTResponse,
    DeployTokenRequest, DeployTokenResponse,
    LendRequest, LendResponse,
    StakeRequest, StakeResponse,
    WalletInfoResponse,
    ErrorResponse
)
from ..services.ai_agent import AIAgentService

logger = structlog.get_logger()

router = APIRouter(prefix="/api/v1", tags=["AI Agent"])


# Dependency to get AI agent service
async def get_ai_service() -> AIAgentService:
    """Get AI agent service instance"""
    from ...main import ai_service
    return ai_service


@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    ai_service: AIAgentService = Depends(get_ai_service)
) -> ChatResponse:
    """
    Process natural language chat message
    
    Example:
        - "Send 10 SOL to 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
        - "What's my balance?"
        - "Buy 100 USDC"
    """
    try:
        result = await ai_service.process_natural_language(request.message)
        
        return ChatResponse(
            success=result["success"],
            response=result.get("response", result.get("error", "")),
            query=request.message,
            session_id=request.session_id
        )
    except Exception as e:
        logger.error("chat_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/balance", response_model=BalanceResponse)
async def get_balance(
    request: BalanceRequest,
    ai_service: AIAgentService = Depends(get_ai_service)
) -> BalanceResponse:
    """
    Get wallet balance for SOL or SPL token
    """
    try:
        result = await ai_service.get_balance(request.token_address)
        wallet_address = await ai_service.get_wallet_address()
        
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result.get("error"))
        
        return BalanceResponse(
            success=True,
            balance=result["balance"],
            token=result["token"],
            wallet_address=wallet_address
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error("get_balance_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/transfer", response_model=TransferResponse)
async def transfer_tokens(
    request: TransferRequest,
    ai_service: AIAgentService = Depends(get_ai_service)
) -> TransferResponse:
    """
    Transfer SOL or SPL tokens
    """
    try:
        result = await ai_service.transfer_tokens(
            to_address=request.to_address,
            amount=request.amount,
            token_address=request.token_address
        )
        
        return TransferResponse(
            success=result["success"],
            transaction_hash=result.get("transaction_hash"),
            to=request.to_address,
            amount=request.amount,
            token=request.token_address or "SOL",
            error=result.get("error")
        )
    except Exception as e:
        logger.error("transfer_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/trade", response_model=TradeResponse)
async def trade_tokens(
    request: TradeRequest,
    ai_service: AIAgentService = Depends(get_ai_service)
) -> TradeResponse:
    """
    Trade tokens using Jupiter DEX
    """
    try:
        result = await ai_service.trade_tokens(
            output_mint=request.output_mint,
            input_amount=request.input_amount,
            input_mint=request.input_mint,
            slippage_bps=request.slippage_bps
        )
        
        return TradeResponse(
            success=result["success"],
            transaction_hash=result.get("transaction_hash"),
            input_amount=request.input_amount,
            output_mint=request.output_mint,
            error=result.get("error")
        )
    except Exception as e:
        logger.error("trade_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/nft/mint", response_model=MintNFTResponse)
async def mint_nft(
    request: MintNFTRequest,
    ai_service: AIAgentService = Depends(get_ai_service)
) -> MintNFTResponse:
    """
    Mint an NFT
    """
    try:
        result = await ai_service.mint_nft(
            name=request.name,
            uri=request.uri,
            symbol=request.symbol
        )
        
        return MintNFTResponse(
            success=result["success"],
            mint_address=result.get("mint_address"),
            name=request.name,
            symbol=request.symbol,
            error=result.get("error")
        )
    except Exception as e:
        logger.error("mint_nft_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/token/deploy", response_model=DeployTokenResponse)
async def deploy_token(
    request: DeployTokenRequest,
    ai_service: AIAgentService = Depends(get_ai_service)
) -> DeployTokenResponse:
    """
    Deploy a new SPL token
    """
    try:
        result = await ai_service.deploy_token(
            name=request.name,
            symbol=request.symbol,
            decimals=request.decimals,
            initial_supply=request.initial_supply
        )
        
        return DeployTokenResponse(
            success=result["success"],
            mint_address=result.get("mint_address"),
            name=request.name,
            symbol=request.symbol,
            decimals=request.decimals,
            error=result.get("error")
        )
    except Exception as e:
        logger.error("deploy_token_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/defi/lend", response_model=LendResponse)
async def lend_asset(
    request: LendRequest,
    ai_service: AIAgentService = Depends(get_ai_service)
) -> LendResponse:
    """
    Lend asset on Solend
    """
    try:
        result = await ai_service.lend_asset(
            amount=request.amount,
            asset_mint=request.asset_mint
        )
        
        return LendResponse(
            success=result["success"],
            transaction_hash=result.get("transaction_hash"),
            amount=request.amount,
            asset=request.asset_mint or "SOL",
            error=result.get("error")
        )
    except Exception as e:
        logger.error("lend_asset_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/defi/stake", response_model=StakeResponse)
async def stake_tokens(
    request: StakeRequest,
    ai_service: AIAgentService = Depends(get_ai_service)
) -> StakeResponse:
    """
    Stake SOL
    """
    try:
        result = await ai_service.stake_tokens(
            amount=request.amount
        )
        
        return StakeResponse(
            success=result["success"],
            transaction_hash=result.get("transaction_hash"),
            amount=request.amount,
            error=result.get("error")
        )
    except Exception as e:
        logger.error("stake_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/wallet", response_model=WalletInfoResponse)
async def get_wallet_info(
    ai_service: AIAgentService = Depends(get_ai_service)
) -> WalletInfoResponse:
    """
    Get wallet information
    """
    try:
        address = await ai_service.get_wallet_address()
        
        return WalletInfoResponse(
            address=address,
            network="mainnet-beta"
        )
    except Exception as e:
        logger.error("get_wallet_info_failed", error=str(e))
        raise HTTPException(status_code=500, detail=str(e))
