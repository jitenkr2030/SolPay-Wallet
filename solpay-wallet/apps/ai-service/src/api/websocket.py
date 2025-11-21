"""
WebSocket handler for real-time AI communication
"""
from fastapi import WebSocket, WebSocketDisconnect
from typing import Dict, Set
import json
import asyncio
import structlog
from datetime import datetime

from ..models.schemas import WebSocketMessage
from ..services.ai_agent import AIAgentService

logger = structlog.get_logger()


class ConnectionManager:
    """Manage WebSocket connections"""
    
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.user_sessions: Dict[str, Set[str]] = {}
    
    async def connect(self, websocket: WebSocket, client_id: str):
        """Accept new connection"""
        await websocket.accept()
        self.active_connections[client_id] = websocket
        logger.info("websocket_connected", client_id=client_id)
    
    def disconnect(self, client_id: str):
        """Remove connection"""
        if client_id in self.active_connections:
            del self.active_connections[client_id]
        logger.info("websocket_disconnected", client_id=client_id)
    
    async def send_message(self, client_id: str, message: dict):
        """Send message to specific client"""
        if client_id in self.active_connections:
            try:
                await self.active_connections[client_id].send_json(message)
            except Exception as e:
                logger.error("send_message_failed", client_id=client_id, error=str(e))
    
    async def broadcast(self, message: dict):
        """Broadcast message to all connections"""
        disconnected = []
        for client_id, connection in self.active_connections.items():
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error("broadcast_failed", client_id=client_id, error=str(e))
                disconnected.append(client_id)
        
        # Remove disconnected clients
        for client_id in disconnected:
            self.disconnect(client_id)


manager = ConnectionManager()


async def handle_websocket(websocket: WebSocket, client_id: str, ai_service: AIAgentService):
    """
    Handle WebSocket connection
    
    Message format:
    {
        "type": "chat|balance|transfer|trade",
        "data": {...}
    }
    """
    await manager.connect(websocket, client_id)
    
    try:
        # Send welcome message
        await manager.send_message(client_id, {
            "type": "connected",
            "data": {
                "message": "Connected to SolPay AI Service",
                "client_id": client_id,
                "wallet": await ai_service.get_wallet_address()
            },
            "timestamp": datetime.utcnow().isoformat()
        })
        
        while True:
            # Receive message
            data = await websocket.receive_text()
            
            try:
                message = json.loads(data)
                message_type = message.get("type")
                message_data = message.get("data", {})
                
                logger.info("ws_message_received", client_id=client_id, type=message_type)
                
                # Process message based on type
                response = await process_websocket_message(
                    message_type,
                    message_data,
                    ai_service
                )
                
                # Send response
                await manager.send_message(client_id, {
                    "type": f"{message_type}_response",
                    "data": response,
                    "timestamp": datetime.utcnow().isoformat()
                })
                
            except json.JSONDecodeError as e:
                logger.error("invalid_json", client_id=client_id, error=str(e))
                await manager.send_message(client_id, {
                    "type": "error",
                    "data": {"error": "Invalid JSON format"},
                    "timestamp": datetime.utcnow().isoformat()
                })
            except Exception as e:
                logger.error("message_processing_failed", client_id=client_id, error=str(e))
                await manager.send_message(client_id, {
                    "type": "error",
                    "data": {"error": str(e)},
                    "timestamp": datetime.utcnow().isoformat()
                })
    
    except WebSocketDisconnect:
        manager.disconnect(client_id)
        logger.info("websocket_disconnected", client_id=client_id)
    except Exception as e:
        logger.error("websocket_error", client_id=client_id, error=str(e))
        manager.disconnect(client_id)


async def process_websocket_message(
    message_type: str,
    data: dict,
    ai_service: AIAgentService
) -> dict:
    """
    Process WebSocket message based on type
    
    Args:
        message_type: Type of message
        data: Message data
        ai_service: AI agent service
        
    Returns:
        Response data
    """
    try:
        if message_type == "chat":
            # Natural language processing
            result = await ai_service.process_natural_language(data.get("message", ""))
            return result
        
        elif message_type == "balance":
            # Get balance
            result = await ai_service.get_balance(data.get("token_address"))
            return result
        
        elif message_type == "transfer":
            # Transfer tokens
            result = await ai_service.transfer_tokens(
                to_address=data.get("to_address"),
                amount=float(data.get("amount", 0)),
                token_address=data.get("token_address")
            )
            return result
        
        elif message_type == "trade":
            # Trade tokens
            result = await ai_service.trade_tokens(
                output_mint=data.get("output_mint"),
                input_amount=float(data.get("input_amount", 0)),
                input_mint=data.get("input_mint"),
                slippage_bps=int(data.get("slippage_bps", 100))
            )
            return result
        
        elif message_type == "mint_nft":
            # Mint NFT
            result = await ai_service.mint_nft(
                name=data.get("name"),
                uri=data.get("uri"),
                symbol=data.get("symbol", "NFT")
            )
            return result
        
        elif message_type == "deploy_token":
            # Deploy token
            result = await ai_service.deploy_token(
                name=data.get("name"),
                symbol=data.get("symbol"),
                decimals=int(data.get("decimals", 9)),
                initial_supply=data.get("initial_supply")
            )
            return result
        
        elif message_type == "lend":
            # Lend asset
            result = await ai_service.lend_asset(
                amount=float(data.get("amount", 0)),
                asset_mint=data.get("asset_mint")
            )
            return result
        
        elif message_type == "stake":
            # Stake tokens
            result = await ai_service.stake_tokens(
                amount=float(data.get("amount", 0))
            )
            return result
        
        elif message_type == "ping":
            # Heartbeat
            return {"success": True, "message": "pong"}
        
        else:
            return {"success": False, "error": f"Unknown message type: {message_type}"}
    
    except Exception as e:
        logger.error("process_message_failed", type=message_type, error=str(e))
        return {"success": False, "error": str(e)}
