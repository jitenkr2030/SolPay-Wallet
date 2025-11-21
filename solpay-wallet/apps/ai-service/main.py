"""
Main FastAPI Application for AI Service
"""
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import structlog
from datetime import datetime

from config.settings import settings
from src.api.routes import router as api_router
from src.api.websocket import handle_websocket
from src.services.ai_agent import AIAgentService
from src.models.schemas import HealthResponse

# Configure structured logging
structlog.configure(
    processors=[
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.add_log_level,
        structlog.processors.JSONRenderer()
    ]
)

logger = structlog.get_logger()

# Global AI service instance
ai_service: AIAgentService = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    global ai_service
    
    logger.info("starting_ai_service", version=settings.app_version)
    
    # Initialize AI service
    try:
        ai_service = AIAgentService(
            rpc_url=settings.solana_rpc_url,
            private_key=settings.solana_private_key,
            openai_api_key=settings.openai_api_key
        )
        await ai_service.initialize()
        logger.info("ai_service_initialized")
    except Exception as e:
        logger.error("ai_service_initialization_failed", error=str(e))
        raise
    
    yield
    
    # Cleanup
    logger.info("shutting_down_ai_service")
    if ai_service:
        await ai_service.close()


# Create FastAPI app
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI-powered service for SolPay Wallet with Solana blockchain integration",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Include API routes
app.include_router(api_router)


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return HealthResponse(
        status="healthy",
        version=settings.app_version,
        services={
            "ai_agent": "operational" if ai_service else "unavailable",
            "solana_rpc": settings.solana_rpc_url,
            "network": settings.solana_network
        }
    )


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "status": "operational",
        "docs": "/docs",
        "health": "/health"
    }


@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    """
    WebSocket endpoint for real-time AI communication
    
    Connect to: ws://localhost:8001/ws/{your_client_id}
    
    Message format:
    {
        "type": "chat|balance|transfer|trade",
        "data": {...}
    }
    """
    await handle_websocket(websocket, client_id, ai_service)


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler"""
    logger.error("unhandled_exception", error=str(exc), path=str(request.url))
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": str(exc) if settings.debug else "An error occurred"
        }
    )


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level=settings.log_level.lower()
    )
