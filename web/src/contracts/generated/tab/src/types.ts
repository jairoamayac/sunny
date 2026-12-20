

    /**
 * Struct: Line
 */
export interface Line {
  amount: bigint;
  fee: bigint;
  memo: string;
  payee: string;
  timestamp: bigint;
}

/**
 * Struct: Config
 */
export interface Config {
  collateral_token: string;
  fee_bps: bigint;
  guard: string;
  pool: string;
  stable_token: string;
}

/**
 * Struct: Mandate
 */
export interface Mandate {
  daily_cap: bigint;
  per_payment_cap: bigint;
}

/**
 * Struct: Position
 */
export interface Position {
  collateral: bigint;
  debt: bigint;
}

/**
 * Error Enum: TabError
 */
export const TabError = {
  1 : { message: "BadAmount" },
  2 : { message: "NoMandate" },
  3 : { message: "OverPaymentCap" },
  4 : { message: "OverDailyCap" },
  5 : { message: "NotLiquidatable" },
  6 : { message: "OverCloseFactor" },
  7 : { message: "InsufficientCollateral" },
  8 : { message: "BadFee" }
}

export interface TabError {
  message: string;
}
    
    