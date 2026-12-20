

    /**
 * Struct: PriceData
 */
export interface PriceData {
  price: bigint;
  timestamp: bigint;
}

/**
 * Error Enum: OracleError
 */
export const OracleError = {
  1 : { message: "NoPrice" },
  2 : { message: "BadPrice" },
  3 : { message: "PriceJump" }
}

export interface OracleError {
  message: string;
}
    
    