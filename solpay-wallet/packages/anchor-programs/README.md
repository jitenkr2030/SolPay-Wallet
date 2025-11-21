# Anchor Programs

This directory contains optional Solana on-chain programs for advanced features.

## Programs

### solpay-escrow

A simple escrow program for merchant payments with time-lock functionality.

**Features:**
- Create escrow with unlock time
- Release funds to merchant after unlock time
- Refund to payer (merchant-initiated)

## When to Use

You typically don't need custom on-chain programs for standard wallet + Solana Pay flows. Consider building Anchor programs for:

- Multi-merchant escrow (hold funds until delivery)
- Subscription or scheduled payouts (time-lock)
- Custom merchant loyalty tokens (mint logic)

## Development

### Prerequisites

- Rust & Cargo
- Solana CLI tools
- Anchor CLI (`cargo install --git https://github.com/coral-xyz/anchor anchor-cli --locked`)

### Build

```bash
anchor build
```

### Test

```bash
anchor test
```

### Deploy

```bash
# Deploy to devnet
anchor deploy --provider.cluster devnet

# Deploy to mainnet (after audit!)
anchor deploy --provider.cluster mainnet
```

## Security

⚠️ **Important**: Before deploying to mainnet:

1. Get a professional security audit
2. Test extensively on devnet/testnet
3. Use multi-sig for program upgrades
4. Keep program logic simple and minimal
