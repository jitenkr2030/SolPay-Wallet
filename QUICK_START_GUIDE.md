# 🚀 Quick Start Guide - AI-Powered Solana Wallet

Get up and running in 5 minutes!

---

## Option 1: Standalone AI Wallet (Easiest)

Perfect for personal use and testing.

### Step 1: Install Dependencies

```bash
cd /workspace/ai-wallet
pip install -r requirements.txt
```

### Step 2: Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit with your credentials
nano .env
```

Add your credentials:
```env
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_NETWORK=devnet
SOLANA_PRIVATE_KEY=your_base58_private_key_here
OPENAI_API_KEY=your_openai_api_key_here  # Optional
```

### Step 3: Run the Wallet

```bash
python app.py
```

### Step 4: Access the Wallet

Open your browser: **http://localhost:5000**

**You're done! 🎉**

---

## Option 2: AI Backend Service (For SolPay Integration)

Perfect for integrating with existing SolPay Wallet.

### Step 1: Install Dependencies

```bash
cd /workspace/solpay-wallet/apps/ai-service
pip install -r requirements.txt
```

### Step 2: Configure Environment

```bash
cp .env.example .env
nano .env
```

Configure:
```env
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_PRIVATE_KEY=your_base58_private_key_here
OPENAI_API_KEY=your_openai_api_key_here
DATABASE_URL=postgresql+asyncpg://user:pass@localhost/db
BACKEND_API_URL=http://localhost:8000
```

### Step 3: Run the Service

```bash
python main.py
```

### Step 4: Test the API

```bash
# Health check
curl http://localhost:8001/health

# API documentation
open http://localhost:8001/docs
```

**Service is running! 🎉**

---

## 🔑 Getting Your Private Key

### From Phantom Wallet:

1. Open Phantom wallet
2. Click Settings ⚙️
3. Select "Export Private Key"
4. Copy the private key (base58 format)
5. Add to `.env` file

### From Solana CLI:

```bash
# View your keypair
solana-keygen pubkey ~/.config/solana/id.json

# Export private key (be careful!)
cat ~/.config/solana/id.json
```

### Create New Wallet:

```bash
# Generate new keypair
solana-keygen new --outfile ~/my-wallet.json

# Get private key
cat ~/my-wallet.json
```

---

## 🧪 Testing on Devnet (Recommended)

**Why Devnet?**
- Free test SOL
- No financial risk
- Same features as mainnet

### Step 1: Switch to Devnet

```env
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_NETWORK=devnet
```

### Step 2: Get Test SOL

```bash
# Get your wallet address from the app, then:
solana airdrop 2 YOUR_WALLET_ADDRESS --url devnet
```

Or use faucet: https://faucet.solana.com/

### Step 3: Test Features

- ✅ Check balance
- ✅ Send test SOL
- ✅ Trade tokens
- ✅ Mint test NFTs
- ✅ Try DeFi operations

---

## 🐳 Docker Quick Start

### Standalone Wallet

```bash
cd /workspace/ai-wallet

# Build
docker build -t ai-wallet .

# Run
docker run -d \
  -p 5000:5000 \
  --env-file .env \
  --name ai-wallet \
  ai-wallet

# Access
open http://localhost:5000
```

### AI Service

```bash
cd /workspace/solpay-wallet/apps/ai-service

# Build
docker build -t solpay-ai-service .

# Run
docker run -d \
  -p 8001:8001 \
  --env-file .env \
  --name ai-service \
  solpay-ai-service

# Check logs
docker logs -f ai-service
```

---

## 💬 Using the AI Chat

### Standalone Wallet

1. Open http://localhost:5000
2. Go to **Chat** tab
3. Try these commands:
   - "What's my balance?"
   - "Send 0.1 SOL to [address]"
   - "Buy 10 USDC"
   - "Mint an NFT"
   - "Help"

### API Service

```bash
curl -X POST http://localhost:8001/api/v1/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is my balance?"}'
```

---

## 🔄 Common Operations

### Check Balance

**Standalone**:
- Click "Chat" tab
- Type: "What's my balance?"

**API**:
```bash
curl -X POST http://localhost:8001/api/v1/balance \
  -H "Content-Type: application/json" \
  -d '{}'
```

### Transfer SOL

**Standalone**:
- Click "Transfer" tab
- Enter address and amount
- Click "Send Transfer"

**API**:
```bash
curl -X POST http://localhost:8001/api/v1/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "to_address": "RECIPIENT_ADDRESS",
    "amount": 0.1
  }'
```

### Trade Tokens

**Standalone**:
- Click "Trade" tab
- Enter output token address
- Enter amount to trade
- Click "Execute Trade"

**API**:
```bash
curl -X POST http://localhost:8001/api/v1/trade \
  -H "Content-Type: application/json" \
  -d '{
    "output_mint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    "input_amount": 1.0,
    "slippage_bps": 100
  }'
```

---

## 🎨 Popular Token Addresses

Use these for testing:

| Token | Address | Network |
|-------|---------|---------|
| USDC | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | Mainnet |
| USDT | `Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB` | Mainnet |
| BONK | `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263` | Mainnet |
| RAY | `4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R` | Mainnet |

---

## 🛠️ Troubleshooting

### Issue: "Invalid private key"
**Solution**: 
- Ensure key is in base58 format
- Remove any quotes or spaces
- Verify it's the correct key

### Issue: "Connection refused"
**Solution**:
- Check RPC URL is correct
- Try alternative RPC: `https://api.mainnet-beta.solana.com`
- Verify internet connection

### Issue: "Insufficient funds"
**Solution**:
- Check wallet balance
- Get devnet SOL: `solana airdrop 2 YOUR_ADDRESS --url devnet`
- Ensure enough for transaction fees (~0.000005 SOL)

### Issue: "AI not working"
**Solution**:
- Verify OpenAI API key is set
- Check API key has credits
- Basic commands work without OpenAI

### Issue: "Module not found"
**Solution**:
```bash
# Reinstall dependencies
pip install --force-reinstall -r requirements.txt

# Check Python version
python --version  # Should be 3.11+
```

---

## 📊 Checking Transactions

### Solana Explorer

After any transaction, check on explorer:

**Mainnet**: https://explorer.solana.com/tx/YOUR_TX_HASH
**Devnet**: https://explorer.solana.com/tx/YOUR_TX_HASH?cluster=devnet

### In Application

- Transaction hash is displayed after each operation
- Click to copy and paste into explorer
- Verify transaction status

---

## 🔐 Security Checklist

Before going to production:

- [ ] Never commit `.env` file
- [ ] Use strong `SECRET_KEY`
- [ ] Keep private key secure
- [ ] Test on devnet first
- [ ] Start with small amounts
- [ ] Verify all addresses
- [ ] Enable HTTPS in production
- [ ] Set up rate limiting
- [ ] Implement authentication
- [ ] Regular security audits

---

## 📈 Next Steps

### After Setup:

1. **Test thoroughly on devnet**
   - Try all features
   - Test error handling
   - Verify transactions

2. **Customize for your needs**
   - Modify UI/UX
   - Add custom features
   - Integrate with existing apps

3. **Deploy to production**
   - Use mainnet RPC
   - Configure monitoring
   - Set up backups

4. **Monitor and maintain**
   - Check logs regularly
   - Update dependencies
   - Monitor transactions

---

## 🆘 Getting Help

### Documentation
- Standalone Wallet: `/workspace/ai-wallet/README.md`
- AI Service: `/workspace/solpay-wallet/apps/ai-service/README.md`
- Implementation Summary: `/workspace/AI_WALLET_IMPLEMENTATION_SUMMARY.md`

### Resources
- Solana Docs: https://docs.solana.com
- Solana AI Agent: https://github.com/rustyneuron01/solana-ai-agent
- Solana Discord: https://discord.gg/solana
- Stack Exchange: https://solana.stackexchange.com

### Support
- Check GitHub issues
- Join Solana Discord
- Ask on Stack Exchange
- Review source code

---

## ✅ Success Checklist

You're ready when you can:

- [ ] Access the wallet interface
- [ ] See your wallet address and balance
- [ ] Send a test transaction
- [ ] Chat with the AI assistant
- [ ] Trade tokens successfully
- [ ] Mint a test NFT
- [ ] Use DeFi features
- [ ] View transaction on explorer

**Congratulations! You're all set! 🎉**

---

## 🚀 Quick Commands Reference

### Standalone Wallet
```bash
# Start
cd /workspace/ai-wallet && python app.py

# Access
open http://localhost:5000
```

### AI Service
```bash
# Start
cd /workspace/solpay-wallet/apps/ai-service && python main.py

# Docs
open http://localhost:8001/docs
```

### Docker
```bash
# Build & Run Wallet
docker run -p 5000:5000 --env-file .env ai-wallet

# Build & Run Service
docker run -p 8001:8001 --env-file .env solpay-ai-service
```

### Testing
```bash
# Get devnet SOL
solana airdrop 2 YOUR_ADDRESS --url devnet

# Check balance
solana balance YOUR_ADDRESS --url devnet
```

---

**Happy coding! 🚀**

Need help? Check the detailed READMEs in each component directory!
