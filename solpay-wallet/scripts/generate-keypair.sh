#!/bin/bash

# Generate Solana keypair for testing

set -e

echo "Generating test keypair..."

# Check if solana-keygen is available
if ! command -v solana-keygen &> /dev/null; then
    echo "⚠️  solana-keygen not found. Install Solana CLI tools:"
    echo "   sh -c \"\$(curl -sSfL https://release.solana.com/stable/install)\""
    exit 1
fi

OUTPUT_DIR="./test-keys"
mkdir -p $OUTPUT_DIR

solana-keygen new --outfile $OUTPUT_DIR/test-wallet.json --no-bip39-passphrase

echo "✅ Keypair generated: $OUTPUT_DIR/test-wallet.json"
echo ""
echo "To get devnet SOL:"
echo "  solana airdrop 2 --keypair $OUTPUT_DIR/test-wallet.json --url devnet"
