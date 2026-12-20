import {Line, Config, Mandate, Position} from './types.js';
import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  /**
   * Pay `payee` in fUSD by borrowing exactly `amount` against the user's BTC.
   */
  pay(args: { user: string | Address; payee: string | Address; amount: bigint; memo: string }, options?: MethodOptions): Promise<AssembledTransaction<Line>>;
  /**
   * Anyone (`from`) can repay a user's debt — the user, a friend, or a keeper.
   */
  repay(args: { from: string | Address; user: string | Address; amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  config(options?: MethodOptions): Promise<AssembledTransaction<Config>>;
  /**
   * Collateral/debt ratio in bps (i128::MAX when there is no debt).
   */
  health(args: { user: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  deposit(args: { user: string | Address; amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  mandate(args: { user: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Mandate | null>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  position(args: { user: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Position>>;
  withdraw(args: { user: string | Address; amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  /**
   * Permissionless "cobro": repay up to 50 % of an unhealthy debt, receive BTC + 5 %.
   */
  liquidate(args: { liquidator: string | Address; user: string | Address; amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  statement(args: { user: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Array<Line>>>;
  set_mandate(args: { user: string | Address; per_payment_cap: bigint; daily_cap: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAQAAAAAAAAAAAAAABExpbmUAAAAFAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAAA2ZlZQAAAAALAAAAAAAAAARtZW1vAAAAEQAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAAAAAAl0aW1lc3RhbXAAAAAAAAAG", "AAAAAQAAAAAAAAAAAAAABkNvbmZpZwAAAAAABQAAAAAAAAAQY29sbGF0ZXJhbF90b2tlbgAAABMAAAAAAAAAB2ZlZV9icHMAAAAACwAAAAAAAAAFZ3VhcmQAAAAAAAATAAAAAAAAAARwb29sAAAAEwAAAAAAAAAMc3RhYmxlX3Rva2VuAAAAEw==", "AAAAAQAAAAAAAAAAAAAAB01hbmRhdGUAAAAAAgAAAAAAAAAJZGFpbHlfY2FwAAAAAAAACwAAAAAAAAAPcGVyX3BheW1lbnRfY2FwAAAAAAs=", "AAAAAQAAAAAAAAAAAAAACFBvc2l0aW9uAAAAAgAAAAAAAAAKY29sbGF0ZXJhbAAAAAAACwAAAAAAAAAEZGVidAAAAAs=", "AAAABAAAAAAAAAAAAAAACFRhYkVycm9yAAAACAAAAAAAAAAJQmFkQW1vdW50AAAAAAAAAQAAAAAAAAAJTm9NYW5kYXRlAAAAAAAAAgAAAAAAAAAOT3ZlclBheW1lbnRDYXAAAAAAAAMAAAAAAAAADE92ZXJEYWlseUNhcAAAAAQAAAAAAAAAD05vdExpcXVpZGF0YWJsZQAAAAAFAAAAAAAAAA9PdmVyQ2xvc2VGYWN0b3IAAAAABgAAAAAAAAAWSW5zdWZmaWNpZW50Q29sbGF0ZXJhbAAAAAAABwAAAAAAAAAGQmFkRmVlAAAAAAAI", "AAAAAAAAAElQYXkgYHBheWVlYCBpbiBmVVNEIGJ5IGJvcnJvd2luZyBleGFjdGx5IGBhbW91bnRgIGFnYWluc3QgdGhlIHVzZXIncyBCVEMuAAAAAAAAA3BheQAAAAAEAAAAAAAAAAR1c2VyAAAAEwAAAAAAAAAFcGF5ZWUAAAAAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAAAAAABG1lbW8AAAARAAAAAQAAB9AAAAAETGluZQ==", "AAAAAAAAAExBbnlvbmUgKGBmcm9tYCkgY2FuIHJlcGF5IGEgdXNlcidzIGRlYnQg4oCUIHRoZSB1c2VyLCBhIGZyaWVuZCwgb3IgYSBrZWVwZXIuAAAABXJlcGF5AAAAAAAAAwAAAAAAAAAEZnJvbQAAABMAAAAAAAAABHVzZXIAAAATAAAAAAAAAAZhbW91bnQAAAAAAAsAAAABAAAACw==", "AAAAAAAAAAAAAAAGY29uZmlnAAAAAAAAAAAAAQAAB9AAAAAGQ29uZmlnAAA=", "AAAAAAAAAD9Db2xsYXRlcmFsL2RlYnQgcmF0aW8gaW4gYnBzIChpMTI4OjpNQVggd2hlbiB0aGVyZSBpcyBubyBkZWJ0KS4AAAAABmhlYWx0aAAAAAAAAQAAAAAAAAAEdXNlcgAAABMAAAABAAAACw==", "AAAAAAAAAAAAAAAHZGVwb3NpdAAAAAACAAAAAAAAAAR1c2VyAAAAEwAAAAAAAAAGYW1vdW50AAAAAAALAAAAAA==", "AAAAAAAAAAAAAAAHbWFuZGF0ZQAAAAABAAAAAAAAAAR1c2VyAAAAEwAAAAEAAAPoAAAH0AAAAAdNYW5kYXRlAA==", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAAIcG9zaXRpb24AAAABAAAAAAAAAAR1c2VyAAAAEwAAAAEAAAfQAAAACFBvc2l0aW9u", "AAAAAAAAAAAAAAAId2l0aGRyYXcAAAACAAAAAAAAAAR1c2VyAAAAEwAAAAAAAAAGYW1vdW50AAAAAAALAAAAAA==", "AAAAAAAAAFFQZXJtaXNzaW9ubGVzcyAiY29icm8iOiByZXBheSB1cCB0byA1MCAlIG9mIGFuIHVuaGVhbHRoeSBkZWJ0LCByZWNlaXZlIEJUQyArIDUgJS4AAAAAAAAJbGlxdWlkYXRlAAAAAAAAAwAAAAAAAAAKbGlxdWlkYXRvcgAAAAAAEwAAAAAAAAAEdXNlcgAAABMAAAAAAAAABmFtb3VudAAAAAAACwAAAAEAAAAL", "AAAAAAAAAAAAAAAJc3RhdGVtZW50AAAAAAAAAQAAAAAAAAAEdXNlcgAAABMAAAABAAAD6gAAB9AAAAAETGluZQ==", "AAAAAAAAAAAAAAALc2V0X21hbmRhdGUAAAAAAwAAAAAAAAAEdXNlcgAAABMAAAAAAAAAD3Blcl9wYXltZW50X2NhcAAAAAALAAAAAAAAAAlkYWlseV9jYXAAAAAAAAALAAAAAA==", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAUAAAAAAAAAEGNvbGxhdGVyYWxfdG9rZW4AAAATAAAAAAAAAAxzdGFibGVfdG9rZW4AAAATAAAAAAAAAARwb29sAAAAEwAAAAAAAAAFZ3VhcmQAAAAAAAATAAAAAAAAAAdmZWVfYnBzAAAAAAsAAAAA"]),
      options
    );
  }

   static deploy<T = Client>(args: { collateral_token: string | Address; stable_token: string | Address; pool: string | Address; guard: string | Address; fee_bps: bigint }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    pay : this.txFromJson<Line>,  repay : this.txFromJson<bigint>,  config : this.txFromJson<Config>,  health : this.txFromJson<bigint>,  deposit : this.txFromJson<void>,  mandate : this.txFromJson<Mandate | null>,  version : this.txFromJson<number>,  position : this.txFromJson<Position>,  withdraw : this.txFromJson<void>,  liquidate : this.txFromJson<bigint>,  statement : this.txFromJson<Array<Line>>,  set_mandate : this.txFromJson<void>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

}