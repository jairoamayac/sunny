

    /**
 * Error Enum: PoolError
 */
export const PoolError = {
  1 : { message: "BorrowerNotSet" },
  2 : { message: "BadAmount" },
  3 : { message: "InsufficientLiquidity" },
  4 : { message: "InsufficientShares" },
  5 : { message: "BorrowerAlreadySet" },
  6 : { message: "NoStrategy" },
  7 : { message: "NoFeed" },
  8 : { message: "InvestCap" },
  9 : { message: "Paused" }
}

export interface PoolError {
  message: string;
}

/**
 * Struct: Rate
 */
export interface Rate {
  bps: number;
  timestamp: bigint;
}
    
    