import {Params} from './types.js';
import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  /**
   * Collateral/debt ratio in bps at the latest price (no freshness check: read-only view).
   */
  ratio(args: { collateral: bigint; debt: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  params(options?: MethodOptions): Promise<AssembledTransaction<Params>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  set_params(args: { min_ratio_bps: bigint; liq_ratio_bps: bigint; max_age_secs: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  /**
   * Fresh price or panic. Used for anything that creates debt or releases collateral.
   */
  fresh_price(options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * Panics unless `debt_after` keeps the position at or above the minimum margin.
   */
  check_borrow(args: { collateral: bigint; debt_after: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * How much collateral (in XLM units) is worth `usd_amount` at the latest price.
   */
  collateral_for(args: { usd_amount: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * Liquidations accept any price (a stale price must never block closing risk).
   */
  is_liquidatable(args: { collateral: bigint; debt: bigint }, options?: MethodOptions): Promise<AssembledTransaction<boolean>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAQAAAAAAAAAAAAAABlBhcmFtcwAAAAAAAwAAAENCZWxvdyB0aGlzIHJhdGlvIGEgcG9zaXRpb24gY2FuIGJlIGxpcXVpZGF0ZWQgKGJwcykuIDEyMDAwID0gMTIwICUuAAAAAA1saXFfcmF0aW9fYnBzAAAAAAAACwAAAC9PbGRlc3QgcHJpY2UgYWNjZXB0ZWQgZm9yIG5ldyBkZWJ0LCBpbiBzZWNvbmRzLgAAAAAMbWF4X2FnZV9zZWNzAAAABgAAAERNaW5pbXVtIGNvbGxhdGVyYWwvZGVidCByYXRpbyBmb3IgYW55IE5FVyBkZWJ0IChicHMpLiAxNTAwMCA9IDE1MCAlLgAAAA1taW5fcmF0aW9fYnBzAAAAAAAACw==", "AAAAAQAAAAAAAAAAAAAACVByaWNlRGF0YQAAAAAAAAIAAAAAAAAABXByaWNlAAAAAAAACwAAAAAAAAAJdGltZXN0YW1wAAAAAAAABg==", "AAAABAAAAAAAAAAAAAAACkd1YXJkRXJyb3IAAAAAAAMAAAAAAAAAClN0YWxlUHJpY2UAAAAAAAEAAAAAAAAAEkJlbG93TWluaW11bU1hcmdpbgAAAAAAAgAAAAAAAAAJQmFkUGFyYW1zAAAAAAAAAw==", "AAAAAAAAAFZDb2xsYXRlcmFsL2RlYnQgcmF0aW8gaW4gYnBzIGF0IHRoZSBsYXRlc3QgcHJpY2UgKG5vIGZyZXNobmVzcyBjaGVjazogcmVhZC1vbmx5IHZpZXcpLgAAAAAABXJhdGlvAAAAAAAAAgAAAAAAAAAKY29sbGF0ZXJhbAAAAAAACwAAAAAAAAAEZGVidAAAAAsAAAABAAAACw==", "AAAAAAAAAAAAAAAGcGFyYW1zAAAAAAAAAAAAAQAAB9AAAAAGUGFyYW1zAAA=", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAAKc2V0X3BhcmFtcwAAAAAAAwAAAAAAAAANbWluX3JhdGlvX2JwcwAAAAAAAAsAAAAAAAAADWxpcV9yYXRpb19icHMAAAAAAAALAAAAAAAAAAxtYXhfYWdlX3NlY3MAAAAGAAAAAA==", "AAAAAAAAAFFGcmVzaCBwcmljZSBvciBwYW5pYy4gVXNlZCBmb3IgYW55dGhpbmcgdGhhdCBjcmVhdGVzIGRlYnQgb3IgcmVsZWFzZXMgY29sbGF0ZXJhbC4AAAAAAAALZnJlc2hfcHJpY2UAAAAAAAAAAAEAAAAL", "AAAAAAAAAE1QYW5pY3MgdW5sZXNzIGBkZWJ0X2FmdGVyYCBrZWVwcyB0aGUgcG9zaXRpb24gYXQgb3IgYWJvdmUgdGhlIG1pbmltdW0gbWFyZ2luLgAAAAAAAAxjaGVja19ib3Jyb3cAAAACAAAAAAAAAApjb2xsYXRlcmFsAAAAAAALAAAAAAAAAApkZWJ0X2FmdGVyAAAAAAALAAAAAQAAAAs=", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAUAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAGb3JhY2xlAAAAAAATAAAAAAAAAA1taW5fcmF0aW9fYnBzAAAAAAAACwAAAAAAAAANbGlxX3JhdGlvX2JwcwAAAAAAAAsAAAAAAAAADG1heF9hZ2Vfc2VjcwAAAAYAAAAA", "AAAAAAAAAE1Ib3cgbXVjaCBjb2xsYXRlcmFsIChpbiBYTE0gdW5pdHMpIGlzIHdvcnRoIGB1c2RfYW1vdW50YCBhdCB0aGUgbGF0ZXN0IHByaWNlLgAAAAAAAA5jb2xsYXRlcmFsX2ZvcgAAAAAAAQAAAAAAAAAKdXNkX2Ftb3VudAAAAAAACwAAAAEAAAAL", "AAAAAAAAAExMaXF1aWRhdGlvbnMgYWNjZXB0IGFueSBwcmljZSAoYSBzdGFsZSBwcmljZSBtdXN0IG5ldmVyIGJsb2NrIGNsb3NpbmcgcmlzaykuAAAAD2lzX2xpcXVpZGF0YWJsZQAAAAACAAAAAAAAAApjb2xsYXRlcmFsAAAAAAALAAAAAAAAAARkZWJ0AAAACwAAAAEAAAAB"]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address; oracle: string | Address; min_ratio_bps: bigint; liq_ratio_bps: bigint; max_age_secs: bigint }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    ratio : this.txFromJson<bigint>,  params : this.txFromJson<Params>,  version : this.txFromJson<number>,  set_params : this.txFromJson<void>,  fresh_price : this.txFromJson<bigint>,  check_borrow : this.txFromJson<bigint>,  collateral_for : this.txFromJson<bigint>,  is_liquidatable : this.txFromJson<boolean>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

}