

    /**
 * Struct: Rate
 */
export interface Rate {
  /**
   * Annual yield in basis points (1188 = 11.88 %).
   */
  bps: number;
  timestamp: bigint;
}

/**
 * Error Enum: FeedError
 */
export const FeedError = {
  1 : { message: "NoRate" },
  2 : { message: "BadRate" }
}

export interface FeedError {
  message: string;
}
    
    