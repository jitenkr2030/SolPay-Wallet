# 🤖 AI Wallet - Solana Wallet with AI

A standalone Python-based Solana wallet application powered by AI, featuring natural language processing and comprehensive blockchain operations.

## ✨ Features

- 🤖 **AI Chat Interface**: Interact with your wallet using natural language
- 💸 **Token Transfers**: Send SOL and SPL tokens
- 🔄 **Token Trading**: Swap tokens using Jupiter DEX
- 🎨 **NFT Minting**: Create and manage NFTs
- 🪙 **Token Deployment**: Launch new SPL tokens
- 💰 **DeFi Operations**: Staking and lending
- 🎨 **Modern UI**: Beautiful, responsive web interface
- 🔒 **Secure**: Runs locally on your machine

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- Solana wallet with private key
- OpenAI API key (optional, for AI features)

### Installation

1. **Clone the repository** (if not already done):
```bash
cd ai-wallet
```

2. **Install dependencies**:
```bash
pip install -r requirements.txt
```

3. **Configure environment**:
```bash
# Copy example env file
cp .env.example .env

# Edit .env with your credentials
nano .env
```

4. **Set your credentials** in `.env`:
```env
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_PRIVATE_KEY=your_base58_private_key
OPENAI_API_KEY=your_openai_api_key  # Optional
```

### Run the Wallet

```bash
python app.py
```

Visit: **http://localhost:5000**

## 📖 User Guide

### Getting Your Private Key

**⚠️ Security Warning**: Never share your private key. Keep it secure!

From Phantom/Solflare wallet:
1. Export your private key from your wallet
2. It should be in base58 format
3. Add it to `.env` file

### Using the Wallet

#### 💬 Chat Tab (AI Assistant)

Talk to your wallet naturally:

- **"What's my balance?"** - Check your SOL balance
- **"Send 1 SOL to [address]"** - Transfer tokens
- **"Buy 100 USDC"** - Trade tokens
- **"Mint an NFT called 'My Art'"** - Create NFTs
- **"Stake 50 SOL"** - Stake your tokens
- **"Help"** - See available commands

> **Note**: Full natural language processing requires an OpenAI API key. Without it, basic command parsing is available.

#### 💸 Transfer Tab

1. Enter recipient Solana address
2. Enter amount to send
3. Optionally enter SPL token address (leave empty for SOL)
4. Click "Send Transfer"

**Example**:
- To: `7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU`
- Amount: `1.5`
- Token: (empty for SOL)

#### 🔄 Trade Tab

Swap tokens using Jupiter DEX:

1. Input Token: Leave empty for SOL or enter SPL token address
2. Input Amount: Amount to trade
3. Output Token: Token address you want to receive
4. Slippage: Tolerance in basis points (100 = 1%)
5. Click "Execute Trade"

**Example - Buy USDC**:
- Input Token: (empty for SOL)
- Amount: `1.0`
- Output Token: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`
- Slippage: `100`

#### 🎨 NFT Tab

**Mint NFT**:
1. Enter NFT name
2. Enter symbol (e.g., "MNFT")
3. Enter metadata URI (Arweave or IPFS link)
4. Click "Mint NFT"

**Deploy Token**:
1. Enter token name
2. Enter symbol (e.g., "MTK")
3. Enter decimals (usually 9)
4. Click "Deploy Token"

#### 💰 DeFi Tab

**Stake SOL**:
1. Enter amount to stake
2. Click "Stake SOL"

**Lend Assets**:
1. Enter amount to lend
2. Optionally enter asset address (leave empty for SOL)
3. Click "Lend Asset"

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `SOLANA_RPC_URL` | Solana RPC endpoint | Yes |
| `SOLANA_PRIVATE_KEY` | Your wallet private key (base58) | Yes |
| `OPENAI_API_KEY` | OpenAI API key for AI features | No |
| `SECRET_KEY` | Flask secret key | Yes |
| `PORT` | Server port (default: 5000) | No |
| `DEBUG` | Debug mode (True/False) | No |

### Networks

**Mainnet** (Production):
```env
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_NETWORK=mainnet-beta
```

**Devnet** (Testing):
```env
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_NETWORK=devnet
```

## 🏗️ Architecture

```
┌────────────────────────────────────┐
│      Web Browser (React/HTML)     │
│  - Chat Interface                  │
│  - Transfer/Trade Forms            │
│  - NFT/DeFi Operations             │
└───────────────┬────────────────────┘
                │ HTTP/REST
┌───────────────▼────────────────────┐
│      Flask Application (app.py)    │
│  - API Endpoints                   │
│  - Request Routing                 │
└───────────────┬────────────────────┘
                │
        ┌───────┴───────┐
        │               │
┌───────▼─────┐  ┌─────▼────────┐
│WalletService│  │  AIService   │
│- Transfer   │  │- NL Processing│
│- Trade      │  │- Chat        │
│- NFT/DeFi   │  │- Commands    │
└───────┬─────┘  └─────┬────────┘
        │               │
        └───────┬───────┘
                │
┌───────────────▼────────────────────┐
│    Solana AI Agent Kit             │
│  - Blockchain Operations           │
│  - RPC Communication               │
└───────────────┬────────────────────┘
                │ RPC
┌───────────────▼────────────────────┐
│      Solana Blockchain             │
│  (Mainnet/Devnet/Testnet)          │
└────────────────────────────────────┘
```

## 📁 Project Structure

```
ai-wallet/
├── app.py                    # Main Flask application
├── requirements.txt          # Python dependencies
├── .env.example             # Environment template
├── README.md                # This file
│
├── src/
│   ├── services/
│   │   ├── wallet_service.py    # Blockchain operations
│   │   └── ai_service.py        # AI processing
│   │
│   ├── templates/
│   │   └── index.html           # Web interface
│   │
│   └── static/
│       ├── css/
│       │   └── style.css        # Styles
│       └── js/
│           └── app.js           # Frontend logic
│
├── tests/                   # Test files
└── config/                  # Configuration files
```

## 🔒 Security Best Practices

1. **Never commit `.env` file** - Add to `.gitignore`
2. **Keep private key secure** - Never share or expose
3. **Use strong SECRET_KEY** - Generate random string
4. **Run on localhost** - Don't expose to internet without HTTPS
5. **Test on devnet first** - Before using mainnet
6. **Verify addresses** - Double-check before sending
7. **Start with small amounts** - Test transactions first

## 🧪 Testing

### On Devnet

1. Change to devnet:
```env
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_NETWORK=devnet
```

2. Get devnet SOL:
```bash
solana airdrop 2 YOUR_ADDRESS --url devnet
```

3. Test all features without risk

## 🐛 Troubleshooting

### Common Issues

**"Invalid private key"**
- Ensure private key is in base58 format
- Check for extra spaces or newlines
- Verify it's the correct key from your wallet

**"Connection refused"**
- Check Solana RPC URL is correct
- Verify internet connection
- Try alternative RPC endpoint

**"Insufficient funds"**
- Check wallet balance
- Ensure enough SOL for transaction fees
- Consider using devnet for testing

**"AI features not working"**
- Verify OpenAI API key is set
- Check API key has credits
- Basic command parsing works without API key

### Getting Help

1. Check application logs in terminal
2. Verify all environment variables are set
3. Test with devnet first
4. Ensure Python dependencies are installed

## 🎯 Use Cases

### Personal Use
- Manage your Solana portfolio
- Send/receive tokens easily
- Trade tokens with natural language
- Mint personal NFTs

### Development
- Test Solana integrations
- Prototype wallet features
- Learn Solana blockchain
- Build custom tools

### DeFi Participation
- Stake SOL for rewards
- Lend assets on Solend
- Manage liquidity positions
- Track portfolio performance

## 🔄 Updates & Maintenance

### Updating Dependencies

```bash
pip install --upgrade -r requirements.txt
```

### Updating Solana AI Agent

```bash
cd ../solana-ai-agent
git pull origin main
```

## 📊 API Reference

### REST API Endpoints

All endpoints return JSON responses.

#### `GET /api/wallet/info`
Get wallet information
```json
{
  "success": true,
  "address": "wallet_address",
  "balance": "1500000000",
  "network": "mainnet-beta"
}
```

#### `POST /api/wallet/transfer`
Transfer tokens
```json
{
  "to_address": "recipient_address",
  "amount": 1.5,
  "token_address": null
}
```

#### `POST /api/ai/chat`
Chat with AI
```json
{
  "message": "What's my balance?"
}
```

See source code for complete API documentation.

## 🤝 Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file

## 🙏 Acknowledgments

- [Solana AI Agent Kit](https://github.com/rustyneuron01/solana-ai-agent)
- Solana Foundation
- Jupiter DEX
- OpenAI

## 💡 Tips

- **Start small**: Test with small amounts first
- **Use devnet**: Practice without risk
- **Keep backups**: Save your private key securely
- **Check transactions**: Verify on Solana Explorer
- **Stay updated**: Keep dependencies current
- **Ask for help**: Join Solana Discord if stuck

## 🌟 Features Roadmap

Future enhancements:
- [ ] Multi-wallet support
- [ ] Transaction history
- [ ] Portfolio analytics
- [ ] Mobile app version
- [ ] Hardware wallet integration
- [ ] Advanced DeFi features
- [ ] NFT gallery view
- [ ] Price alerts
- [ ] Multi-language support

## 📞 Support

For issues and questions:
- GitHub Issues
- Solana Stack Exchange
- Solana Discord

---

**Built with ❤️ using Solana AI Agent Kit**

Happy trading! 🚀
