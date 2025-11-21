import { HttpException, HttpStatus } from '@nestjs/common';

export class BadRequestException extends HttpException {
  constructor(message: string = 'Bad Request') {
    super(message, HttpStatus.BAD_REQUEST);
  }
}

export class UnauthorizedException extends HttpException {
  constructor(message: string = 'Unauthorized') {
    super(message, HttpStatus.UNAUTHORIZED);
  }
}

export class ForbiddenException extends HttpException {
  constructor(message: string = 'Forbidden') {
    super(message, HttpStatus.FORBIDDEN);
  }
}

export class NotFoundException extends HttpException {
  constructor(message: string = 'Not Found') {
    super(message, HttpStatus.NOT_FOUND);
  }
}

export class ConflictException extends HttpException {
  constructor(message: string = 'Conflict') {
    super(message, HttpStatus.CONFLICT);
  }
}

export class InternalServerException extends HttpException {
  constructor(message: string = 'Internal Server Error') {
    super(message, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

// Solana specific errors
export class SolanaRPCException extends HttpException {
  constructor(message: string = 'Solana RPC Error') {
    super(message, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class InsufficientBalanceException extends HttpException {
  constructor(message: string = 'Insufficient Balance') {
    super(message, HttpStatus.BAD_REQUEST);
  }
}

export class TransactionFailedException extends HttpException {
  constructor(message: string = 'Transaction Failed') {
    super(message, HttpStatus.BAD_REQUEST);
  }
}

export class WalletNotFoundException extends NotFoundException {
  constructor(message: string = 'Wallet not found') {
    super(message);
  }
}

export class InvalidSignatureException extends UnauthorizedException {
  constructor(message: string = 'Invalid signature') {
    super(message);
  }
}

export class InvoiceExpiredException extends BadRequestException {
  constructor(message: string = 'Invoice expired') {
    super(message);
  }
}
