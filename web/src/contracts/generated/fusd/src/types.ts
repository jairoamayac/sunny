

    /**
 * Error Enum: TokenError
 */
export const TokenError = {
  1 : { message: "NegativeAmount" },
  2 : { message: "InsufficientBalance" },
  3 : { message: "InsufficientAllowance" },
  4 : { message: "FaucetAlreadyUsed" },
  5 : { message: "BadExpiration" }
}

export interface TokenError {
  message: string;
}
    
    