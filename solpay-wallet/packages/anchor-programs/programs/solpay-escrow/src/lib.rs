use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("11111111111111111111111111111111");

#[program]
pub mod solpay_escrow {
    use super::*;

    /// Initialize an escrow account for a merchant payment
    pub fn create_escrow(
        ctx: Context<CreateEscrow>,
        amount: u64,
        unlock_time: i64,
    ) -> Result<()> {
        let escrow = &mut ctx.accounts.escrow;
        escrow.merchant = ctx.accounts.merchant.key();
        escrow.payer = ctx.accounts.payer.key();
        escrow.amount = amount;
        escrow.unlock_time = unlock_time;
        escrow.is_released = false;
        escrow.bump = ctx.bumps.escrow;

        // Transfer tokens to escrow
        let cpi_accounts = Transfer {
            from: ctx.accounts.payer_token_account.to_account_info(),
            to: ctx.accounts.escrow_token_account.to_account_info(),
            authority: ctx.accounts.payer.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::transfer(cpi_ctx, amount)?;

        Ok(())
    }

    /// Release escrowed funds to merchant
    pub fn release_escrow(ctx: Context<ReleaseEscrow>) -> Result<()> {
        let escrow = &mut ctx.accounts.escrow;
        
        require!(!escrow.is_released, EscrowError::AlreadyReleased);
        
        let clock = Clock::get()?;
        require!(
            clock.unix_timestamp >= escrow.unlock_time,
            EscrowError::NotYetUnlocked
        );

        escrow.is_released = true;

        // Transfer from escrow to merchant
        let seeds = &[
            b"escrow",
            escrow.merchant.as_ref(),
            escrow.payer.as_ref(),
            &[escrow.bump],
        ];
        let signer = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.escrow_token_account.to_account_info(),
            to: ctx.accounts.merchant_token_account.to_account_info(),
            authority: ctx.accounts.escrow.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        token::transfer(cpi_ctx, escrow.amount)?;

        Ok(())
    }

    /// Refund escrowed funds to payer (only by merchant)
    pub fn refund_escrow(ctx: Context<RefundEscrow>) -> Result<()> {
        let escrow = &mut ctx.accounts.escrow;
        
        require!(!escrow.is_released, EscrowError::AlreadyReleased);

        escrow.is_released = true;

        // Transfer from escrow back to payer
        let seeds = &[
            b"escrow",
            escrow.merchant.as_ref(),
            escrow.payer.as_ref(),
            &[escrow.bump],
        ];
        let signer = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.escrow_token_account.to_account_info(),
            to: ctx.accounts.payer_token_account.to_account_info(),
            authority: ctx.accounts.escrow.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        token::transfer(cpi_ctx, escrow.amount)?;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct CreateEscrow<'info> {
    #[account(
        init,
        payer = payer,
        space = 8 + Escrow::INIT_SPACE,
        seeds = [b"escrow", merchant.key().as_ref(), payer.key().as_ref()],
        bump
    )]
    pub escrow: Account<'info, Escrow>,

    #[account(mut)]
    pub payer: Signer<'info>,

    /// CHECK: Merchant public key
    pub merchant: UncheckedAccount<'info>,

    #[account(mut)]
    pub payer_token_account: Account<'info, TokenAccount>,

    #[account(mut)]
    pub escrow_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ReleaseEscrow<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.merchant.as_ref(), escrow.payer.as_ref()],
        bump = escrow.bump
    )]
    pub escrow: Account<'info, Escrow>,

    #[account(mut)]
    pub escrow_token_account: Account<'info, TokenAccount>,

    #[account(mut)]
    pub merchant_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct RefundEscrow<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.merchant.as_ref(), escrow.payer.as_ref()],
        bump = escrow.bump,
        has_one = merchant
    )]
    pub escrow: Account<'info, Escrow>,

    pub merchant: Signer<'info>,

    #[account(mut)]
    pub escrow_token_account: Account<'info, TokenAccount>,

    #[account(mut)]
    pub payer_token_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[account]
#[derive(InitSpace)]
pub struct Escrow {
    pub merchant: Pubkey,
    pub payer: Pubkey,
    pub amount: u64,
    pub unlock_time: i64,
    pub is_released: bool,
    pub bump: u8,
}

#[error_code]
pub enum EscrowError {
    #[msg("Escrow funds have already been released")]
    AlreadyReleased,
    #[msg("Escrow unlock time has not been reached")]
    NotYetUnlocked,
}
