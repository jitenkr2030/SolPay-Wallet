# SolPay AI Service

AI-powered backend service for SolPay Wallet with natural language processing and Solana blockchain integration.

## Features

- 🤖 **Natural Language Processing**: Chat with your wallet using plain English
- 💸 **Token Transfers**: Send SOL and SPL tokens
- 🔄 **Token Swaps**: Trade tokens using Jupiter DEX
- 🎨 **NFT Minting**: Create and manage NFTs
- 🪙 **Token Deployment**: Launch new SPL tokens
- 💰 **DeFi Operations**: Lending and staking
- 🔌 **WebSocket Support**: Real-time communication
- 📊 **REST API**: Complete HTTP API

## Quick Start

### Prerequisites

- Python 3.11+
- Solana wallet with private key
- OpenAI API key (for AI features)

### Installation

```bash
# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env

# Edit .env with your credentials
nano .env
```

### Configuration

Edit `.env` file:

```env
# Solana
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_PRIVATE_KEY=your_base58_private_key

# OpenAI
OPENAI_API_KEY=your_openai_api_key

# Other settings...
```

### Run

```bash
# Development
python main.py

# Production
uvicorn main:app --host 0.0.0.0 --port 8001 --workers 4
```

## Docker Deployment

```bash
# Build image
docker build -t solpay-ai-service .

# Run container
docker run -d \
  -p 8001:8001 \
  --env-file .env \
  --name solpay-ai \
  solpay-ai-service
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8001/docs
- ReDoc: http://localhost:8001/redoc

## API Endpoints

### Chat (Natural Language)

```bash
curl -X POST http://localhost:8001/api/v1/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Send 10 SOL to 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
  }'
```

### Get Balance

```bash
curl -X POST http://localhost:8001/api/v1/balance \
  -H "Content-Type: application/json" \
  -d '{}'
```

### Transfer Tokens

```bash
curl -X POST http://localhost:8001/api/v1/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "to_address": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    "amount": 1.5
  }'
```

### Trade Tokens

```bash
curl -X POST http://localhost:8001/api/v1/trade \
  -H "Content-Type: application/json" \
  -d '{
    "output_mint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    "input_amount": 1.0,
    "slippage_bps": 100
  }'
```

### Mint NFT

```bash
curl -X POST http://localhost:8001/api/v1/nft/mint \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My NFT",
    "uri": "https://arweave.net/...",
    "symbol": "MNFT"
  }'
```

## WebSocket Usage

```javascript
const ws = new WebSocket('ws://localhost:8001/ws/my_client_id');

ws.onopen = () => {
  // Send chat message
  ws.send(JSON.stringify({
    type: 'chat',
    data: { message: 'What is my balance?' }
  }));
};

ws.onmessage = (event) => {
  const response = JSON.parse(event.data);
  console.log(response);
};
```

### WebSocket Message Types

- `chat`: Natural language queries
- `balance`: Get balance
- `transfer`: Transfer tokens
- `trade`: Trade tokens
- `mint_nft`: Mint NFT
- `deploy_token`: Deploy token
- `lend`: Lend assets
- `stake`: Stake SOL
- `ping`: Heartbeat

## Integration with SolPay Wallet

### Frontend Integration

```typescript
// Example React hook
import { useState, useEffect } from 'react';

export function useAIService() {
  const [ws, setWs] = useState<WebSocket | null>(null);

  useEffect(() => {
    const websocket = new WebSocket('ws://localhost:8001/ws/user123');
    setWs(websocket);

    return () => websocket.close();
  }, []);

  const chat = async (message: string) => {
    if (ws) {
      ws.send(JSON.stringify({
        type: 'chat',
        data: { message }
      }));
    }
  };

  return { chat };
}
```

### Backend Integration

Add to `docker-compose.yml`:

```yaml
services:
  ai-service:
    build: ./apps/ai-service
    ports:
      - "8001:8001"
    environment:
      - BACKEND_API_URL=http://backend-api:8000
    env_file:
      - ./apps/ai-service/.env
```

## Natural Language Examples

The AI service understands natural language commands:

- **Transfers**: "Send 10 SOL to [address]"
- **Balance**: "What's my balance?", "How much SOL do I have?"
- **Trading**: "Buy 100 USDC", "Swap 5 SOL for USDC"
- **NFTs**: "Mint an NFT called 'My Art'"
- **DeFi**: "Stake 50 SOL", "Lend 100 USDC on Solend"

## Architecture

```
┌─────────────────────────────────────────────┐
│         SolPay Web/Mobile Frontend          │
└──────────────────┬──────────────────────────┘
                   │ HTTP/WebSocket
┌──────────────────▼──────────────────────────┐
│            AI Service (FastAPI)             │
│  ┌─────────────────────────────────────┐   │
│  │    Natural Language Processing      │   │
│  │         (OpenAI + LangChain)        │   │
│  └─────────────────────────────────────┘   │
│  ┌─────────────────────────────────────┐   │
│  │       Solana AI Agent Kit           │   │
│  │   (Transfer, Trade, NFT, DeFi)      │   │
│  └─────────────────────────────────────┘   │
└──────────────────┬──────────────────────────┘
                   │ RPC
┌──────────────────▼──────────────────────────┐
│          Solana Blockchain                  │
│   (Mainnet, Devnet, Testnet)                │
└─────────────────────────────────────────────┘
```

## Security

- Never commit `.env` file
- Use environment variables for secrets
- Implement rate limiting in production
- Use HTTPS in production
- Validate all inputs
- Implement authentication/authorization

## Monitoring

Health check endpoint:

```bash
curl http://localhost:8001/health
```

Response:

```json
{
  "status": "healthy",
  "version": "1.0.0",
  "services": {
    "ai_agent": "operational",
    "solana_rpc": "https://api.mainnet-beta.solana.com",
    "network": "mainnet-beta"
  }
}
```

## Testing

```bash
# Run tests
pytest

# With coverage
pytest --cov=src --cov-report=html
```

## Troubleshooting

### Common Issues

**Private Key Error**:
```
Ensure SOLANA_PRIVATE_KEY is a valid base58 encoded private key
```

**OpenAI API Error**:
```
Check OPENAI_API_KEY is valid and has credits
```

**Connection Refused**:
```
Verify Solana RPC URL is accessible
```

## License

MIT

## Support

For issues and questions:
- GitHub Issues: [SolPay Wallet Issues]
- Documentation: `/docs`
