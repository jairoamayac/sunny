import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  /**
   * Only the wired borrower. When the tab calls this directly, its own address is
   * authorized by the host automatically (invoker auth) — no signature involved.
   */
  borrow(args: { to: string | Address; amount: bigint; fee: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  /**
   * Admin pulls dollars back from Blend.
   */
  divest(args: { amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  /**
   * Admin moves idle dollars into Blend (keeps whatever stays liquid for payments).
   */
  invest(args: { amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  paused(options?: MethodOptions): Promise<AssembledTransaction<boolean>>;
  /**
   * Accounting only: the borrower has already moved `amount` fUSD into the pool.
   */
  repaid(args: { amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  shares(args: { lender: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  deposit(args: { lender: string | Address; amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  borrower(options?: MethodOptions): Promise<AssembledTransaction<string | null>>;
  invested(options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * Wired by `ctg wire`: the Etherfuse yield feed.
   */
  set_feed(args: { feed: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  strategy(options?: MethodOptions): Promise<AssembledTransaction<string | null>>;
  withdraw(args: { lender: string | Address; shares: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * Etherfuse Stablebond yield (bps, timestamp) read cross-contract from the yield feed.
   */
  benchmark(args: { bond: string }, options?: MethodOptions): Promise<AssembledTransaction<[number, bigint]>>;
  set_paused(args: { paused: boolean }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  outstanding(options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * Wired once by Caatinga after deploy. Write-once: the admin cannot swap the borrower later.
   */
  set_borrower(args: { borrower: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  /**
   * Wired by `ctg wire`: the Blend pool where idle dollars earn interest.
   */
  set_strategy(args: { blend_pool: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  total_assets(options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAABAAAAAAAAAAAAAAACVBvb2xFcnJvcgAAAAAAAAkAAAAAAAAADkJvcnJvd2VyTm90U2V0AAAAAAABAAAAAAAAAAlCYWRBbW91bnQAAAAAAAACAAAAAAAAABVJbnN1ZmZpY2llbnRMaXF1aWRpdHkAAAAAAAADAAAAAAAAABJJbnN1ZmZpY2llbnRTaGFyZXMAAAAAAAQAAAAAAAAAEkJvcnJvd2VyQWxyZWFkeVNldAAAAAAABQAAAAAAAAAKTm9TdHJhdGVneQAAAAAABgAAAAAAAAAGTm9GZWVkAAAAAAAHAAAAAAAAAAlJbnZlc3RDYXAAAAAAAAAIAAAAAAAAAAZQYXVzZWQAAAAAAAk=", "AAAAAQAAAAAAAAAAAAAABFJhdGUAAAACAAAAAAAAAANicHMAAAAABAAAAAAAAAAJdGltZXN0YW1wAAAAAAAABg==", "AAAAAAAAAJxPbmx5IHRoZSB3aXJlZCBib3Jyb3dlci4gV2hlbiB0aGUgdGFiIGNhbGxzIHRoaXMgZGlyZWN0bHksIGl0cyBvd24gYWRkcmVzcyBpcwphdXRob3JpemVkIGJ5IHRoZSBob3N0IGF1dG9tYXRpY2FsbHkgKGludm9rZXIgYXV0aCkg4oCUIG5vIHNpZ25hdHVyZSBpbnZvbHZlZC4AAAAGYm9ycm93AAAAAAADAAAAAAAAAAJ0bwAAAAAAEwAAAAAAAAAGYW1vdW50AAAAAAALAAAAAAAAAANmZWUAAAAACwAAAAA=", "AAAAAAAAACRBZG1pbiBwdWxscyBkb2xsYXJzIGJhY2sgZnJvbSBCbGVuZC4AAAAGZGl2ZXN0AAAAAAABAAAAAAAAAAZhbW91bnQAAAAAAAsAAAAA", "AAAAAAAAAE9BZG1pbiBtb3ZlcyBpZGxlIGRvbGxhcnMgaW50byBCbGVuZCAoa2VlcHMgd2hhdGV2ZXIgc3RheXMgbGlxdWlkIGZvciBwYXltZW50cykuAAAAAAZpbnZlc3QAAAAAAAEAAAAAAAAABmFtb3VudAAAAAAACwAAAAA=", "AAAAAAAAAAAAAAAGcGF1c2VkAAAAAAAAAAAAAQAAAAE=", "AAAAAAAAAExBY2NvdW50aW5nIG9ubHk6IHRoZSBib3Jyb3dlciBoYXMgYWxyZWFkeSBtb3ZlZCBgYW1vdW50YCBmVVNEIGludG8gdGhlIHBvb2wuAAAABnJlcGFpZAAAAAAAAQAAAAAAAAAGYW1vdW50AAAAAAALAAAAAA==", "AAAAAAAAAAAAAAAGc2hhcmVzAAAAAAABAAAAAAAAAAZsZW5kZXIAAAAAABMAAAABAAAACw==", "AAAAAAAAAAAAAAAHZGVwb3NpdAAAAAACAAAAAAAAAAZsZW5kZXIAAAAAABMAAAAAAAAABmFtb3VudAAAAAAACwAAAAEAAAAL", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAAIYm9ycm93ZXIAAAAAAAAAAQAAA+gAAAAT", "AAAAAAAAAAAAAAAIaW52ZXN0ZWQAAAAAAAAAAQAAAAs=", "AAAAAAAAAC5XaXJlZCBieSBgY3RnIHdpcmVgOiB0aGUgRXRoZXJmdXNlIHlpZWxkIGZlZWQuAAAAAAAIc2V0X2ZlZWQAAAABAAAAAAAAAARmZWVkAAAAEwAAAAA=", "AAAAAAAAAAAAAAAIc3RyYXRlZ3kAAAAAAAAAAQAAA+gAAAAT", "AAAAAAAAAAAAAAAId2l0aGRyYXcAAAACAAAAAAAAAAZsZW5kZXIAAAAAABMAAAAAAAAABnNoYXJlcwAAAAAACwAAAAEAAAAL", "AAAAAAAAAFRFdGhlcmZ1c2UgU3RhYmxlYm9uZCB5aWVsZCAoYnBzLCB0aW1lc3RhbXApIHJlYWQgY3Jvc3MtY29udHJhY3QgZnJvbSB0aGUgeWllbGQgZmVlZC4AAAAJYmVuY2htYXJrAAAAAAAAAQAAAAAAAAAEYm9uZAAAABEAAAABAAAD7QAAAAIAAAAEAAAABg==", "AAAAAAAAAAAAAAAKc2V0X3BhdXNlZAAAAAAAAQAAAAAAAAAGcGF1c2VkAAAAAAABAAAAAA==", "AAAAAAAAAAAAAAALb3V0c3RhbmRpbmcAAAAAAAAAAAEAAAAL", "AAAAAAAAAFpXaXJlZCBvbmNlIGJ5IENhYXRpbmdhIGFmdGVyIGRlcGxveS4gV3JpdGUtb25jZTogdGhlIGFkbWluIGNhbm5vdCBzd2FwIHRoZSBib3Jyb3dlciBsYXRlci4AAAAAAAxzZXRfYm9ycm93ZXIAAAABAAAAAAAAAAhib3Jyb3dlcgAAABMAAAAA", "AAAAAAAAAEVXaXJlZCBieSBgY3RnIHdpcmVgOiB0aGUgQmxlbmQgcG9vbCB3aGVyZSBpZGxlIGRvbGxhcnMgZWFybiBpbnRlcmVzdC4AAAAAAAAMc2V0X3N0cmF0ZWd5AAAAAQAAAAAAAAAKYmxlbmRfcG9vbAAAAAAAEwAAAAA=", "AAAAAAAAAAAAAAAMdG90YWxfYXNzZXRzAAAAAAAAAAEAAAAL", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAIAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAFdG9rZW4AAAAAAAATAAAAAA=="]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address; token: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    borrow : this.txFromJson<void>,  divest : this.txFromJson<void>,  invest : this.txFromJson<void>,  paused : this.txFromJson<boolean>,  repaid : this.txFromJson<void>,  shares : this.txFromJson<bigint>,  deposit : this.txFromJson<bigint>,  version : this.txFromJson<number>,  borrower : this.txFromJson<string | null>,  invested : this.txFromJson<bigint>,  set_feed : this.txFromJson<void>,  strategy : this.txFromJson<string | null>,  withdraw : this.txFromJson<bigint>,  benchmark : this.txFromJson<[number, bigint]>,  set_paused : this.txFromJson<void>,  outstanding : this.txFromJson<bigint>,  set_borrower : this.txFromJson<void>,  set_strategy : this.txFromJson<void>,  total_assets : this.txFromJson<bigint>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

}