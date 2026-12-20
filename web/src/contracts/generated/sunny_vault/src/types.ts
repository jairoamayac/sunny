

    /**
 * Struct: Stats
 */
export interface Stats {
  apr_bps: number;
  asset: string;
  last_harvest: bigint;
  total_assets: bigint;
  total_shares: bigint;
}

/**
 * Event: Deposit
 */
export interface DepositEvent {
  name: "Deposit";
  data: {
    owner: string;
    assets?: bigint;
    shares?: bigint;
  };
}

/**
 * Event: Harvest
 */
export interface HarvestEvent {
  name: "Harvest";
  data: {
    assets?: bigint;
    apr_bps?: number;
    total_assets?: bigint;
  };
}

/**
 * Struct: Position
 */
export interface Position {
  assets: bigint;
  shares: bigint;
}

/**
 * Event: Withdraw
 */
export interface WithdrawEvent {
  name: "Withdraw";
  data: {
    owner: string;
    to?: string;
    assets?: bigint;
    shares?: bigint;
  };
}

/**
 * Error Enum: VaultError
 */
export const VaultError = {
  1 : { message: "BadAmount" },
  2 : { message: "InsufficientShares" },
  3 : { message: "BadApr" },
  4 : { message: "ZeroShares" },
  5 : { message: "TransferShort" }
}

export interface VaultError {
  message: string;
}
    export type ContractEvent = DepositEvent | HarvestEvent | WithdrawEvent;
    