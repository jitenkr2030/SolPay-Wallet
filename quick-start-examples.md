# Solana AI Agent - Quick Start Examples

This document provides ready-to-use code examples for the most common use cases.

---

## Setup

### 1. Installation

```bash
# Clone the repository
git clone https://github.com/rustyneuron01/solana-ai-agent.git
cd solana-ai-agent

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: .\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Or install from PyPI
pip install solana-agentkit
```

### 2. Environment Configuration

Create a `.env` file:

```bash
# Required
PRIVATE_KEY=your_base58_encoded_private_key
RPC_URL=https://api.mainnet-beta.solana.com

# Optional for AI features
OPENAI_API_KEY=your_openai_api_key

# For development/testing
USE_DEVNET=true
DEVNET_RPC_URL=https://api.devnet.solana.com
```

### 3. Generate Test Wallet (Devnet)

```python
from solders.keypair import Keypair
import base58

# Generate new keypair
keypair = Keypair()
private_key = base58.b58encode(bytes(keypair)).decode('utf-8')
public_key = str(keypair.pubkey())

print(f"Private Key: {private_key}")
print(f"Public Key: {public_key}")

# Save to .env
with open('.env', 'a') as f:
    f.write(f"\nPRIVATE_KEY={private_key}\n")
```

---

## Example 1: Basic Operations

### Check Balance

```python
import asyncio
from solana_agentkit import SolanaAgentKit
import os
from dotenv import load_dotenv

load_dotenv()

async def check_balance():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL", "https://api.devnet.solana.com")
    )
    
    # Get SOL balance
    balance = await agent.get_balance()
    print(f"SOL Balance: {balance / 1e9} SOL")
    
    # Get token balance (example: USDC)
    from solders.pubkey import Pubkey
    usdc_mint = Pubkey.from_string("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v")
    token_balance = await agent.get_balance(token_address=usdc_mint)
    print(f"USDC Balance: {token_balance / 1e6} USDC")

if __name__ == "__main__":
    asyncio.run(check_balance())
```

### Request Devnet Funds

```python
import asyncio
from solana_agentkit import SolanaAgentKit
import os

async def request_airdrop():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url="https://api.devnet.solana.com"
    )
    
    # Request 1 SOL from faucet
    result = await agent.request_faucet_funds()
    print(f"Airdrop successful: {result}")
    
    # Check new balance
    balance = await agent.get_balance()
    print(f"New balance: {balance / 1e9} SOL")

if __name__ == "__main__":
    asyncio.run(request_airdrop())
```

---

## Example 2: Token Operations

### Deploy New Token

```python
import asyncio
from solana_agentkit import SolanaAgentKit
import os

async def deploy_my_token():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL")
    )
    
    # Deploy token with 9 decimals (standard)
    result = await agent.deploy_token(decimals=9)
    
    print(f"Token deployed!")
    print(f"Mint Address: {result['mint']}")
    print(f"Transaction: {result['signature']}")
    
    return result

if __name__ == "__main__":
    asyncio.run(deploy_my_token())
```

### Transfer Tokens

```python
import asyncio
from solana_agentkit import SolanaAgentKit
from solders.pubkey import Pubkey
import os

async def transfer_tokens():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL")
    )
    
    recipient = Pubkey.from_string("RECIPIENT_ADDRESS_HERE")
    
    # Transfer SOL
    sol_result = await agent.transfer(
        to=recipient,
        amount=int(0.1 * 1e9)  # 0.1 SOL in lamports
    )
    print(f"SOL transfer: {sol_result}")
    
    # Transfer SPL token
    token_mint = Pubkey.from_string("YOUR_TOKEN_MINT_HERE")
    token_result = await agent.transfer(
        to=recipient,
        amount=int(100 * 1e9),  # 100 tokens
        mint=token_mint
    )
    print(f"Token transfer: {token_result}")

if __name__ == "__main__":
    asyncio.run(transfer_tokens())
```

---

## Example 3: Trading Bot

### Simple Trading Bot

```python
import asyncio
from solana_agentkit import SolanaAgentKit
from solders.pubkey import Pubkey
import os

async def simple_trading_bot():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL")
    )
    
    # 1. Fetch current price
    bonk_price = await agent.fetch_price("bonk")
    print(f"BONK Price: ${bonk_price}")
    
    # 2. Buy condition
    target_buy_price = 0.00001  # Example threshold
    
    if bonk_price < target_buy_price:
        print("Price is good! Buying...")
        
        # Buy on Raydium
        result = await agent.buy_with_raydium(
            pair_address="BONK_SOL_PAIR_ADDRESS",
            sol_in=0.1,  # Spend 0.1 SOL
            slippage=1   # 1% slippage
        )
        print(f"Buy successful: {result}")
    else:
        print("Price too high, waiting...")

if __name__ == "__main__":
    asyncio.run(simple_trading_bot())
```

### Automated Trading with Monitoring

```python
import asyncio
from solana_agentkit import SolanaAgentKit
from solders.pubkey import Pubkey
import os
import time

class TradingBot:
    def __init__(self):
        self.agent = SolanaAgentKit(
            private_key=os.getenv("PRIVATE_KEY"),
            rpc_url=os.getenv("RPC_URL")
        )
        self.target_token = "bonk"
        self.buy_threshold = 0.00001
        self.sell_threshold = 0.00002
        self.position = None
    
    async def monitor_price(self):
        """Monitor price and execute trades"""
        while True:
            try:
                price = await self.agent.fetch_price(self.target_token)
                print(f"[{time.strftime('%H:%M:%S')}] Price: ${price}")
                
                # Buy logic
                if self.position is None and price < self.buy_threshold:
                    await self.buy()
                
                # Sell logic
                elif self.position is not None and price > self.sell_threshold:
                    await self.sell()
                
                await asyncio.sleep(60)  # Check every minute
                
            except Exception as e:
                print(f"Error: {e}")
                await asyncio.sleep(10)
    
    async def buy(self):
        """Execute buy order"""
        print("🟢 Buying...")
        result = await self.agent.buy_with_raydium(
            pair_address="PAIR_ADDRESS",
            sol_in=0.1,
            slippage=1
        )
        self.position = result
        print(f"✅ Buy complete: {result}")
    
    async def sell(self):
        """Execute sell order"""
        print("🔴 Selling...")
        result = await self.agent.sell_with_raydium(
            pair_address="PAIR_ADDRESS",
            percentage=100,  # Sell all
            slippage=1
        )
        self.position = None
        print(f"✅ Sell complete: {result}")

async def main():
    bot = TradingBot()
    await bot.monitor_price()

if __name__ == "__main__":
    asyncio.run(main())
```

---

## Example 4: NFT Operations

### Deploy NFT Collection

```python
import asyncio
from solana_agentkit import SolanaAgentKit
import os

async def deploy_nft_collection():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL"),
        openai_api_key=os.getenv("OPENAI_API_KEY")
    )
    
    # Generate collection image with AI
    collection_image = await agent.create_image(
        "A mystical forest with glowing mushrooms and fireflies, fantasy art style"
    )
    print(f"Generated image: {collection_image}")
    
    # Deploy collection
    collection_options = {
        "name": "Mystical Forest",
        "symbol": "MYST",
        "description": "A collection of mystical forest creatures",
        "image_url": collection_image,
        "seller_fee_basis_points": 500  # 5% royalty
    }
    
    result = await agent.deploy_collection(collection_options)
    print(f"Collection deployed: {result}")
    
    return result

if __name__ == "__main__":
    asyncio.run(deploy_nft_collection())
```

### Mint NFTs from Collection

```python
import asyncio
from solana_agentkit import SolanaAgentKit
from solders.pubkey import Pubkey
import os

async def mint_nfts():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL"),
        openai_api_key=os.getenv("OPENAI_API_KEY")
    )
    
    collection_mint = Pubkey.from_string("YOUR_COLLECTION_MINT")
    
    # Mint multiple NFTs
    for i in range(5):
        # Generate unique artwork
        nft_image = await agent.create_image(
            f"Mystical forest creature #{i}, unique magical creature, fantasy art"
        )
        
        # Mint NFT
        metadata = {
            "name": f"Mystical Creature #{i}",
            "symbol": "MYST",
            "uri": nft_image,
            "attributes": [
                {"trait_type": "Rarity", "value": "Common"},
                {"trait_type": "Element", "value": "Nature"},
            ]
        }
        
        result = await agent.mint_nft(
            collection_mint=collection_mint,
            metadata=metadata
        )
        print(f"Minted NFT #{i}: {result}")
        
        await asyncio.sleep(2)  # Rate limiting

if __name__ == "__main__":
    asyncio.run(mint_nfts())
```

---

## Example 5: AI-Powered Agent

### Natural Language Blockchain Commands

```python
import asyncio
from solana_agentkit import SolanaAgent
from langchain_openai import ChatOpenAI
import os

async def ai_blockchain_assistant():
    # Initialize AI agent
    agent = SolanaAgent(
        private_key=os.getenv("PRIVATE_KEY"),
        llm=ChatOpenAI(
            api_key=os.getenv("OPENAI_API_KEY"),
            model="gpt-4"
        ),
        rpc_url=os.getenv("RPC_URL")
    )
    
    # Example commands
    commands = [
        "What is my current SOL balance?",
        "Transfer 0.1 SOL to address ABC123...",
        "Buy some BONK tokens with 0.5 SOL",
        "Show me the current network TPS",
    ]
    
    for command in commands:
        print(f"\n🤖 User: {command}")
        response = await agent.process_message(command)
        print(f"💬 Agent: {response}")
        await asyncio.sleep(1)

if __name__ == "__main__":
    asyncio.run(ai_blockchain_assistant())
```

### Interactive Chat Interface

```python
import asyncio
from solana_agentkit import SolanaAgent
from langchain_openai import ChatOpenAI
import os

async def interactive_chat():
    agent = SolanaAgent(
        private_key=os.getenv("PRIVATE_KEY"),
        llm=ChatOpenAI(api_key=os.getenv("OPENAI_API_KEY")),
        rpc_url=os.getenv("RPC_URL")
    )
    
    print("🤖 Solana AI Assistant")
    print("Type 'exit' to quit\n")
    
    while True:
        user_input = input("You: ")
        
        if user_input.lower() == "exit":
            print("Goodbye!")
            break
        
        try:
            response = await agent.process_message(user_input)
            print(f"Agent: {response}\n")
        except Exception as e:
            print(f"Error: {e}\n")

if __name__ == "__main__":
    asyncio.run(interactive_chat())
```

---

## Example 6: DeFi Operations

### Yield Farming Bot

```python
import asyncio
from solana_agentkit import SolanaAgentKit
import os

async def yield_farming():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL")
    )
    
    balance = await agent.get_balance()
    amount_to_invest = int(balance * 0.8)  # Use 80% of balance
    
    # Lend assets for yield
    result = await agent.lend_assets(amount=amount_to_invest)
    print(f"Lending successful: {result}")
    
    # Or stake with Jupiter
    # result = await agent.stake(amount=amount_to_invest)
    # print(f"Staking successful: {result}")

if __name__ == "__main__":
    asyncio.run(yield_farming())
```

### Liquidity Pool Creation

```python
import asyncio
from solana_agentkit import SolanaAgentKit
from solders.pubkey import Pubkey
import os
import time

async def create_liquidity_pool():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL")
    )
    
    # Token addresses
    token_a = Pubkey.from_string("YOUR_TOKEN_MINT")
    token_b = Pubkey.from_string("So11111111111111111111111111111111111111112")  # SOL
    
    # Create Meteora DLMM pool
    result = await agent.create_meteora_dlmm_pool(
        bin_step=10,
        token_a_mint=token_a,
        token_b_mint=token_b,
        initial_price=0.001,
        price_rounding_up=True,
        fee_bps=30,  # 0.3% fee
        activation_type="timestamp",
        has_alpha_vault=False,
        activation_point=int(time.time()) + 3600  # Activate in 1 hour
    )
    
    print(f"Pool created: {result}")

if __name__ == "__main__":
    asyncio.run(create_liquidity_pool())
```

---

## Example 7: Portfolio Tracker

### Real-time Portfolio Dashboard

```python
import asyncio
from solana_agentkit import SolanaAgentKit
from solders.pubkey import Pubkey
import os
from datetime import datetime

class PortfolioTracker:
    def __init__(self):
        self.agent = SolanaAgentKit(
            private_key=os.getenv("PRIVATE_KEY"),
            rpc_url=os.getenv("RPC_URL")
        )
        self.tracked_tokens = {
            "SOL": None,
            "BONK": "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
            "USDC": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        }
    
    async def get_portfolio_value(self):
        """Calculate total portfolio value"""
        total_value = 0.0
        portfolio = {}
        
        for token_name, mint_address in self.tracked_tokens.items():
            try:
                # Get balance
                if mint_address is None:
                    balance = await self.agent.get_balance()
                    balance = balance / 1e9
                else:
                    mint = Pubkey.from_string(mint_address)
                    balance = await self.agent.get_balance(token_address=mint)
                    balance = balance / 1e9
                
                # Get price
                price = await self.agent.fetch_price(token_name.lower())
                value = balance * price
                
                portfolio[token_name] = {
                    "balance": balance,
                    "price": price,
                    "value": value
                }
                
                total_value += value
                
            except Exception as e:
                print(f"Error fetching {token_name}: {e}")
        
        return total_value, portfolio
    
    async def display_dashboard(self):
        """Display portfolio dashboard"""
        while True:
            print("\n" + "="*50)
            print(f"Portfolio Dashboard - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
            print("="*50)
            
            total_value, portfolio = await self.get_portfolio_value()
            
            for token, data in portfolio.items():
                print(f"\n{token}:")
                print(f"  Balance: {data['balance']:.4f}")
                print(f"  Price: ${data['price']:.6f}")
                print(f"  Value: ${data['value']:.2f}")
            
            print(f"\n{'='*50}")
            print(f"Total Portfolio Value: ${total_value:.2f}")
            print("="*50)
            
            # Get network stats
            tps = await self.agent.get_tps()
            print(f"\nSolana TPS: {tps}")
            
            await asyncio.sleep(30)  # Update every 30 seconds

async def main():
    tracker = PortfolioTracker()
    await tracker.display_dashboard()

if __name__ == "__main__":
    asyncio.run(main())
```

---

## Example 8: Token Launch Platform

### Complete Token Launch

```python
import asyncio
from solana_agentkit import SolanaAgentKit
import os
import time

async def launch_token():
    agent = SolanaAgentKit(
        private_key=os.getenv("PRIVATE_KEY"),
        rpc_url=os.getenv("RPC_URL"),
        openai_api_key=os.getenv("OPENAI_API_KEY")
    )
    
    # 1. Generate marketing image
    print("🎨 Generating marketing image...")
    image = await agent.create_image(
        "A futuristic cryptocurrency coin with lightning effects, professional crypto art"
    )
    print(f"✅ Image generated: {image}")
    
    # 2. Launch on PumpFun
    print("\n🚀 Launching token on PumpFun...")
    token_result = await agent.launch_pump_fun_token(
        token_name="My Awesome Token",
        token_ticker="MAT",
        description="The next big thing in crypto!",
        image_url=image,
        options={
            "max_supply": 1_000_000_000,
            "initial_price": 0.0001,
            "liquidity_percentage": 50
        }
    )
    print(f"✅ Token launched: {token_result}")
    
    # 3. Wait a moment
    print("\n⏳ Waiting before creating liquidity pool...")
    await asyncio.sleep(10)
    
    # 4. Create liquidity pool (optional)
    print("\n💧 Creating liquidity pool...")
    # Implementation depends on your needs
    
    print("\n🎉 Token launch complete!")
    print(f"Token Address: {token_result['mint']}")
    print(f"View on Solana Explorer: https://explorer.solana.com/address/{token_result['mint']}")

if __name__ == "__main__":
    asyncio.run(launch_token())
```

---

## Example 9: Telegram Bot Integration

### Telegram Trading Bot

```python
import asyncio
from telegram import Update
from telegram.ext import Application, CommandHandler, MessageHandler, filters
from solana_agentkit import SolanaAgent
from langchain_openai import ChatOpenAI
import os

class TelegramBot:
    def __init__(self):
        self.agent = SolanaAgent(
            private_key=os.getenv("PRIVATE_KEY"),
            llm=ChatOpenAI(api_key=os.getenv("OPENAI_API_KEY")),
            rpc_url=os.getenv("RPC_URL")
        )
    
    async def start(self, update: Update, context):
        """Handle /start command"""
        await update.message.reply_text(
            "🤖 Welcome to Solana Trading Bot!\n\n"
            "Commands:\n"
            "/balance - Check your balance\n"
            "/price <token> - Get token price\n"
            "/buy <token> - Buy token\n"
            "/sell <token> - Sell token\n\n"
            "Or just chat with me naturally!"
        )
    
    async def balance(self, update: Update, context):
        """Handle /balance command"""
        balance = await self.agent.get_balance()
        await update.message.reply_text(
            f"💰 Your balance: {balance / 1e9:.4f} SOL"
        )
    
    async def price(self, update: Update, context):
        """Handle /price command"""
        if not context.args:
            await update.message.reply_text("Usage: /price <token>")
            return
        
        token = context.args[0].lower()
        price = await self.agent.fetch_price(token)
        await update.message.reply_text(
            f"📊 {token.upper()} Price: ${price:.8f}"
        )
    
    async def chat(self, update: Update, context):
        """Handle natural language messages"""
        user_message = update.message.text
        
        try:
            response = await self.agent.process_message(user_message)
            await update.message.reply_text(response)
        except Exception as e:
            await update.message.reply_text(f"Error: {e}")

def main():
    bot = TelegramBot()
    
    # Create application
    app = Application.builder().token(os.getenv("TELEGRAM_TOKEN")).build()
    
    # Add handlers
    app.add_handler(CommandHandler("start", bot.start))
    app.add_handler(CommandHandler("balance", bot.balance))
    app.add_handler(CommandHandler("price", bot.price))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, bot.chat))
    
    # Start bot
    print("🤖 Telegram bot started!")
    app.run_polling()

if __name__ == "__main__":
    main()
```

---

## Example 10: Web API Backend

### FastAPI Trading API

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from solana_agentkit import SolanaAgentKit
from solders.pubkey import Pubkey
import os
import uvicorn

app = FastAPI(title="Solana Trading API")

agent = SolanaAgentKit(
    private_key=os.getenv("PRIVATE_KEY"),
    rpc_url=os.getenv("RPC_URL")
)

# Request models
class TransferRequest(BaseModel):
    recipient: str
    amount: float
    token_mint: str = None

class TradeRequest(BaseModel):
    token: str
    amount: float
    action: str  # "buy" or "sell"

# Endpoints
@app.get("/")
async def root():
    return {"message": "Solana Trading API"}

@app.get("/balance")
async def get_balance():
    """Get SOL balance"""
    try:
        balance = await agent.get_balance()
        return {"balance": balance / 1e9, "unit": "SOL"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/price/{token}")
async def get_price(token: str):
    """Get token price"""
    try:
        price = await agent.fetch_price(token.lower())
        return {"token": token.upper(), "price": price}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/transfer")
async def transfer(request: TransferRequest):
    """Transfer SOL or tokens"""
    try:
        recipient = Pubkey.from_string(request.recipient)
        
        if request.token_mint:
            mint = Pubkey.from_string(request.token_mint)
            result = await agent.transfer(
                to=recipient,
                amount=int(request.amount * 1e9),
                mint=mint
            )
        else:
            result = await agent.transfer(
                to=recipient,
                amount=int(request.amount * 1e9)
            )
        
        return {"success": True, "signature": str(result)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/trade")
async def trade(request: TradeRequest):
    """Execute trade"""
    try:
        # Implementation depends on your trading logic
        if request.action == "buy":
            result = await agent.buy_with_raydium(
                pair_address="PAIR_ADDRESS",
                sol_in=request.amount,
                slippage=1
            )
        elif request.action == "sell":
            result = await agent.sell_with_raydium(
                pair_address="PAIR_ADDRESS",
                percentage=100,
                slippage=1
            )
        else:
            raise ValueError("Invalid action")
        
        return {"success": True, "result": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/tps")
async def get_tps():
    """Get Solana network TPS"""
    try:
        tps = await agent.get_tps()
        return {"tps": tps}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

---

## Testing on Devnet

Always test on devnet before mainnet:

```python
# .env for devnet
PRIVATE_KEY=your_devnet_private_key
RPC_URL=https://api.devnet.solana.com

# Request faucet funds
agent = SolanaAgentKit(
    private_key=os.getenv("PRIVATE_KEY"),
    rpc_url="https://api.devnet.solana.com"
)
await agent.request_faucet_funds()
```

---

## Common Issues & Solutions

### Issue 1: RPC Rate Limiting
```python
# Use premium RPC
RPC_URL=https://your-helius-endpoint.com
```

### Issue 2: Transaction Timeout
```python
# Increase timeout
from solana.rpc.api import Client
from solana.rpc.commitment import Confirmed

client = Client(RPC_URL, commitment=Confirmed, timeout=60)
```

### Issue 3: Insufficient Funds
```python
# Check balance before operations
balance = await agent.get_balance()
if balance < required_amount:
    raise ValueError("Insufficient funds")
```

---

## Next Steps

1. Start with basic examples (balance check, transfers)
2. Test on devnet extensively
3. Add error handling and logging
4. Implement your specific use case
5. Deploy to production with proper security

For more information, see the full leveraging plan document.
