

    /**
 * Struct: Params
 */
export interface Params {
  /**
   * Below this ratio a position can be liquidated (bps). 12000 = 120 %.
   */
  liq_ratio_bps: bigint;
  /**
   * Oldest price accepted for new debt, in seconds.
   */
  max_age_secs: bigint;
  /**
   * Minimum collateral/debt ratio for any NEW debt (bps). 15000 = 150 %.
   */
  min_ratio_bps: bigint;
}

/**
 * Struct: PriceData
 */
export interface PriceData {
  price: bigint;
  timestamp: bigint;
}

/**
 * Error Enum: GuardError
 */
export const GuardError = {
  1 : { message: "StalePrice" },
  2 : { message: "BelowMinimumMargin" },
  3 : { message: "BadParams" }
}

export interface GuardError {
  message: string;
}
    
    