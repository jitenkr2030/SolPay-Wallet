// AI Wallet JavaScript

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadWalletInfo();
});

// Load wallet information
async function loadWalletInfo() {
    try {
        const response = await fetch('/api/wallet/info');
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('wallet-address').textContent = 
                data.address.substring(0, 8) + '...' + data.address.substring(data.address.length - 8);
            document.getElementById('wallet-address').setAttribute('data-full-address', data.address);
            document.getElementById('wallet-balance').textContent = parseFloat(data.balance / 1e9).toFixed(4);
            document.getElementById('network').textContent = data.network;
        }
    } catch (error) {
        console.error('Failed to load wallet info:', error);
        showError('Failed to load wallet information');
    }
}

// Tab management
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active from all tab buttons
    document.querySelectorAll('.tab').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    
    // Set active button
    event.target.classList.add('active');
}

// Sub-tab management
function showSubTab(subTabName) {
    const parentTab = event.target.closest('.card');
    
    // Hide all sub-tabs
    parentTab.querySelectorAll('.sub-tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active from all sub-tab buttons
    parentTab.querySelectorAll('.sub-tab').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected sub-tab
    parentTab.querySelector(`#${subTabName}-subtab`).classList.add('active');
    
    // Set active button
    event.target.classList.add('active');
}

// Copy address to clipboard
function copyAddress() {
    const addressElement = document.getElementById('wallet-address');
    const fullAddress = addressElement.getAttribute('data-full-address');
    
    navigator.clipboard.writeText(fullAddress).then(() => {
        showSuccess('Address copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy:', err);
    });
}

// Chat functions
function setMessage(message) {
    document.getElementById('chat-input').value = message;
}

function handleChatKeypress(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

async function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message to chat
    addChatMessage(message, 'user');
    
    // Clear input
    input.value = '';
    
    try {
        const response = await fetch('/api/ai/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message })
        });
        
        const data = await response.json();
        
        if (data.success) {
            addChatMessage(data.response, 'ai');
        } else {
            addChatMessage('Error: ' + data.error, 'ai');
        }
    } catch (error) {
        console.error('Chat error:', error);
        addChatMessage('Error: Failed to process message', 'ai');
    }
}

function addChatMessage(message, sender) {
    const messagesContainer = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${sender}`;
    messageDiv.textContent = message;
    messagesContainer.appendChild(messageDiv);
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Transfer functions
async function transferTokens(event) {
    event.preventDefault();
    showLoading();
    
    const toAddress = document.getElementById('transfer-to').value;
    const amount = parseFloat(document.getElementById('transfer-amount').value);
    const tokenAddress = document.getElementById('transfer-token').value || null;
    
    try {
        const response = await fetch('/api/wallet/transfer', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                to_address: toAddress,
                amount: amount,
                token_address: tokenAddress
            })
        });
        
        const data = await response.json();
        
        hideLoading();
        
        if (data.success) {
            showResult('transfer-result', 'success', 
                `✅ Transfer successful!<br>
                Amount: ${amount} ${data.token}<br>
                <div class="result-tx">TX: ${data.transaction_hash}</div>`
            );
            loadWalletInfo(); // Refresh balance
        } else {
            showResult('transfer-result', 'error', `❌ Transfer failed: ${data.error}`);
        }
    } catch (error) {
        hideLoading();
        showResult('transfer-result', 'error', `❌ Error: ${error.message}`);
    }
}

// Trade functions
async function tradeTokens(event) {
    event.preventDefault();
    showLoading();
    
    const inputMint = document.getElementById('trade-input').value || null;
    const inputAmount = parseFloat(document.getElementById('trade-amount').value);
    const outputMint = document.getElementById('trade-output').value;
    const slippageBps = parseInt(document.getElementById('trade-slippage').value);
    
    try {
        const response = await fetch('/api/wallet/trade', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                input_mint: inputMint,
                input_amount: inputAmount,
                output_mint: outputMint,
                slippage_bps: slippageBps
            })
        });
        
        const data = await response.json();
        
        hideLoading();
        
        if (data.success) {
            showResult('trade-result', 'success',
                `✅ Trade successful!<br>
                Input: ${inputAmount} ${inputMint || 'SOL'}<br>
                <div class="result-tx">TX: ${data.transaction_hash}</div>`
            );
            loadWalletInfo(); // Refresh balance
        } else {
            showResult('trade-result', 'error', `❌ Trade failed: ${data.error}`);
        }
    } catch (error) {
        hideLoading();
        showResult('trade-result', 'error', `❌ Error: ${error.message}`);
    }
}

// NFT functions
async function mintNFT(event) {
    event.preventDefault();
    showLoading();
    
    const name = document.getElementById('nft-name').value;
    const symbol = document.getElementById('nft-symbol').value;
    const uri = document.getElementById('nft-uri').value;
    
    try {
        const response = await fetch('/api/nft/mint', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: name,
                symbol: symbol,
                uri: uri
            })
        });
        
        const data = await response.json();
        
        hideLoading();
        
        if (data.success) {
            showResult('nft-result', 'success',
                `✅ NFT minted successfully!<br>
                Name: ${data.name}<br>
                Symbol: ${data.symbol}<br>
                <div class="result-tx">Mint: ${data.mint_address}</div>`
            );
        } else {
            showResult('nft-result', 'error', `❌ Minting failed: ${data.error}`);
        }
    } catch (error) {
        hideLoading();
        showResult('nft-result', 'error', `❌ Error: ${error.message}`);
    }
}

// Token deployment
async function deployToken(event) {
    event.preventDefault();
    showLoading();
    
    const name = document.getElementById('token-name').value;
    const symbol = document.getElementById('token-symbol').value;
    const decimals = parseInt(document.getElementById('token-decimals').value);
    
    try {
        const response = await fetch('/api/token/deploy', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: name,
                symbol: symbol,
                decimals: decimals
            })
        });
        
        const data = await response.json();
        
        hideLoading();
        
        if (data.success) {
            showResult('token-result', 'success',
                `✅ Token deployed successfully!<br>
                Name: ${data.name}<br>
                Symbol: ${data.symbol}<br>
                Decimals: ${data.decimals}<br>
                <div class="result-tx">Mint: ${data.mint_address}</div>`
            );
        } else {
            showResult('token-result', 'error', `❌ Deployment failed: ${data.error}`);
        }
    } catch (error) {
        hideLoading();
        showResult('token-result', 'error', `❌ Error: ${error.message}`);
    }
}

// DeFi functions
async function stakeTokens(event) {
    event.preventDefault();
    showLoading();
    
    const amount = parseFloat(document.getElementById('stake-amount').value);
    
    try {
        const response = await fetch('/api/defi/stake', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ amount: amount })
        });
        
        const data = await response.json();
        
        hideLoading();
        
        if (data.success) {
            showResult('stake-result', 'success',
                `✅ Staking successful!<br>
                Amount: ${amount} SOL<br>
                <div class="result-tx">TX: ${data.transaction_hash}</div>`
            );
            loadWalletInfo(); // Refresh balance
        } else {
            showResult('stake-result', 'error', `❌ Staking failed: ${data.error}`);
        }
    } catch (error) {
        hideLoading();
        showResult('stake-result', 'error', `❌ Error: ${error.message}`);
    }
}

async function lendAsset(event) {
    event.preventDefault();
    showLoading();
    
    const amount = parseFloat(document.getElementById('lend-amount').value);
    const assetMint = document.getElementById('lend-asset').value || null;
    
    try {
        const response = await fetch('/api/defi/lend', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                amount: amount,
                asset_mint: assetMint
            })
        });
        
        const data = await response.json();
        
        hideLoading();
        
        if (data.success) {
            showResult('lend-result', 'success',
                `✅ Lending successful!<br>
                Amount: ${amount} ${data.asset}<br>
                <div class="result-tx">TX: ${data.transaction_hash}</div>`
            );
            loadWalletInfo(); // Refresh balance
        } else {
            showResult('lend-result', 'error', `❌ Lending failed: ${data.error}`);
        }
    } catch (error) {
        hideLoading();
        showResult('lend-result', 'error', `❌ Error: ${error.message}`);
    }
}

// Utility functions
function showResult(elementId, type, message) {
    const resultElement = document.getElementById(elementId);
    resultElement.className = `result ${type}`;
    resultElement.innerHTML = `<div class="result-content">${message}</div>`;
    resultElement.style.display = 'block';
    
    // Auto-hide after 10 seconds for success messages
    if (type === 'success') {
        setTimeout(() => {
            resultElement.style.display = 'none';
        }, 10000);
    }
}

function showLoading() {
    document.getElementById('loading-overlay').style.display = 'flex';
}

function hideLoading() {
    document.getElementById('loading-overlay').style.display = 'none';
}

function showSuccess(message) {
    // You can implement a toast notification here
    console.log('Success:', message);
}

function showError(message) {
    // You can implement a toast notification here
    console.error('Error:', message);
}
