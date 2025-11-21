"""
Python AI Wallet - Standalone Wallet Application
"""
import sys
import os
from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
import asyncio
from functools import wraps
import structlog
from datetime import datetime

# Add solana-ai-agent to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../solana-ai-agent/src'))

from src.services.wallet_service import WalletService
from src.services.ai_service import AIService

# Configure logging
structlog.configure(
    processors=[
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.add_log_level,
        structlog.processors.JSONRenderer()
    ]
)

logger = structlog.get_logger()

# Create Flask app
app = Flask(__name__)
app.secret_key = os.getenv('SECRET_KEY', 'your-secret-key-change-in-production')
CORS(app)

# Global services
wallet_service: WalletService = None
ai_service: AIService = None


def async_route(f):
    """Decorator to run async functions in Flask routes"""
    @wraps(f)
    def wrapped(*args, **kwargs):
        return asyncio.run(f(*args, **kwargs))
    return wrapped


@app.route('/')
def index():
    """Main wallet interface"""
    return render_template('index.html')


@app.route('/api/wallet/info', methods=['GET'])
@async_route
async def get_wallet_info():
    """Get wallet information"""
    try:
        address = await wallet_service.get_address()
        balance = await wallet_service.get_balance()
        
        return jsonify({
            'success': True,
            'address': address,
            'balance': balance,
            'network': os.getenv('SOLANA_NETWORK', 'mainnet-beta')
        })
    except Exception as e:
        logger.error("get_wallet_info_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/wallet/balance', methods=['POST'])
@async_route
async def get_balance():
    """Get token balance"""
    try:
        data = request.get_json()
        token_address = data.get('token_address')
        
        balance = await wallet_service.get_balance(token_address)
        
        return jsonify({
            'success': True,
            'balance': balance,
            'token': token_address or 'SOL'
        })
    except Exception as e:
        logger.error("get_balance_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/wallet/transfer', methods=['POST'])
@async_route
async def transfer():
    """Transfer tokens"""
    try:
        data = request.get_json()
        to_address = data.get('to_address')
        amount = float(data.get('amount'))
        token_address = data.get('token_address')
        
        result = await wallet_service.transfer(
            to_address=to_address,
            amount=amount,
            token_address=token_address
        )
        
        return jsonify({
            'success': True,
            'transaction_hash': result,
            'to': to_address,
            'amount': amount,
            'token': token_address or 'SOL'
        })
    except Exception as e:
        logger.error("transfer_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/wallet/trade', methods=['POST'])
@async_route
async def trade():
    """Trade tokens"""
    try:
        data = request.get_json()
        output_mint = data.get('output_mint')
        input_amount = float(data.get('input_amount'))
        input_mint = data.get('input_mint')
        slippage_bps = int(data.get('slippage_bps', 100))
        
        result = await wallet_service.trade(
            output_mint=output_mint,
            input_amount=input_amount,
            input_mint=input_mint,
            slippage_bps=slippage_bps
        )
        
        return jsonify({
            'success': True,
            'transaction_hash': result,
            'output_mint': output_mint,
            'input_amount': input_amount
        })
    except Exception as e:
        logger.error("trade_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/ai/chat', methods=['POST'])
@async_route
async def ai_chat():
    """AI chat interface"""
    try:
        data = request.get_json()
        message = data.get('message')
        
        response = await ai_service.process_message(message)
        
        return jsonify({
            'success': True,
            'response': response,
            'timestamp': datetime.utcnow().isoformat()
        })
    except Exception as e:
        logger.error("ai_chat_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/nft/mint', methods=['POST'])
@async_route
async def mint_nft():
    """Mint NFT"""
    try:
        data = request.get_json()
        name = data.get('name')
        uri = data.get('uri')
        symbol = data.get('symbol', 'NFT')
        
        result = await wallet_service.mint_nft(
            name=name,
            uri=uri,
            symbol=symbol
        )
        
        return jsonify({
            'success': True,
            'mint_address': result,
            'name': name,
            'symbol': symbol
        })
    except Exception as e:
        logger.error("mint_nft_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/token/deploy', methods=['POST'])
@async_route
async def deploy_token():
    """Deploy new token"""
    try:
        data = request.get_json()
        name = data.get('name')
        symbol = data.get('symbol')
        decimals = int(data.get('decimals', 9))
        
        result = await wallet_service.deploy_token(
            name=name,
            symbol=symbol,
            decimals=decimals
        )
        
        return jsonify({
            'success': True,
            'mint_address': result,
            'name': name,
            'symbol': symbol,
            'decimals': decimals
        })
    except Exception as e:
        logger.error("deploy_token_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/defi/stake', methods=['POST'])
@async_route
async def stake():
    """Stake SOL"""
    try:
        data = request.get_json()
        amount = float(data.get('amount'))
        
        result = await wallet_service.stake(amount)
        
        return jsonify({
            'success': True,
            'transaction_hash': result,
            'amount': amount
        })
    except Exception as e:
        logger.error("stake_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/defi/lend', methods=['POST'])
@async_route
async def lend():
    """Lend asset"""
    try:
        data = request.get_json()
        amount = float(data.get('amount'))
        asset_mint = data.get('asset_mint')
        
        result = await wallet_service.lend(
            amount=amount,
            asset_mint=asset_mint
        )
        
        return jsonify({
            'success': True,
            'transaction_hash': result,
            'amount': amount,
            'asset': asset_mint or 'SOL'
        })
    except Exception as e:
        logger.error("lend_failed", error=str(e))
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/health')
def health():
    """Health check"""
    return jsonify({
        'status': 'healthy',
        'version': '1.0.0',
        'wallet': 'operational' if wallet_service else 'unavailable'
    })


@app.errorhandler(404)
def not_found(error):
    """404 handler"""
    return jsonify({'error': 'Not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    """500 handler"""
    return jsonify({'error': 'Internal server error'}), 500


def initialize_services():
    """Initialize wallet and AI services"""
    global wallet_service, ai_service
    
    try:
        # Load environment variables
        from dotenv import load_dotenv
        load_dotenv()
        
        rpc_url = os.getenv('SOLANA_RPC_URL')
        private_key = os.getenv('SOLANA_PRIVATE_KEY')
        openai_api_key = os.getenv('OPENAI_API_KEY')
        
        if not rpc_url or not private_key:
            raise ValueError("Missing required environment variables")
        
        # Initialize services
        wallet_service = WalletService(rpc_url, private_key)
        ai_service = AIService(rpc_url, private_key, openai_api_key)
        
        # Initialize async
        asyncio.run(wallet_service.initialize())
        asyncio.run(ai_service.initialize())
        
        logger.info("services_initialized")
    except Exception as e:
        logger.error("service_initialization_failed", error=str(e))
        raise


if __name__ == '__main__':
    # Initialize services
    initialize_services()
    
    # Run app
    port = int(os.getenv('PORT', 5000))
    debug = os.getenv('DEBUG', 'True').lower() == 'true'
    
    app.run(
        host='0.0.0.0',
        port=port,
        debug=debug
    )
