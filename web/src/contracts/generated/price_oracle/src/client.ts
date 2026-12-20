import {PriceData} from './types.js';
import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  decimals(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  lastprice(options?: MethodOptions): Promise<AssembledTransaction<PriceData>>;
  set_price(args: { price: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  set_relayer(args: { relayer: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  /**
   * Admin-only escape hatch past the circuit breaker (a real 30 %+ move, or the demo's
   * "bitcoin crash"). Emits its own event so every override is visible on-chain.
   */
  override_price(args: { price: bigint }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAQAAAAAAAAAAAAAACVByaWNlRGF0YQAAAAAAAAIAAAAAAAAABXByaWNlAAAAAAAACwAAAAAAAAAJdGltZXN0YW1wAAAAAAAABg==", "AAAABAAAAAAAAAAAAAAAC09yYWNsZUVycm9yAAAAAAMAAAAAAAAAB05vUHJpY2UAAAAAAQAAAAAAAAAIQmFkUHJpY2UAAAACAAAAAAAAAAlQcmljZUp1bXAAAAAAAAAD", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAAIZGVjaW1hbHMAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAAJbGFzdHByaWNlAAAAAAAAAAAAAAEAAAfQAAAACVByaWNlRGF0YQAAAA==", "AAAAAAAAAAAAAAAJc2V0X3ByaWNlAAAAAAAAAQAAAAAAAAAFcHJpY2UAAAAAAAALAAAAAA==", "AAAAAAAAAAAAAAALc2V0X3JlbGF5ZXIAAAAAAQAAAAAAAAAHcmVsYXllcgAAAAATAAAAAA==", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAIAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAHcmVsYXllcgAAAAATAAAAAA==", "AAAAAAAAAJ9BZG1pbi1vbmx5IGVzY2FwZSBoYXRjaCBwYXN0IHRoZSBjaXJjdWl0IGJyZWFrZXIgKGEgcmVhbCAzMCAlKyBtb3ZlLCBvciB0aGUgZGVtbydzCiJiaXRjb2luIGNyYXNoIikuIEVtaXRzIGl0cyBvd24gZXZlbnQgc28gZXZlcnkgb3ZlcnJpZGUgaXMgdmlzaWJsZSBvbi1jaGFpbi4AAAAADm92ZXJyaWRlX3ByaWNlAAAAAAABAAAAAAAAAAVwcmljZQAAAAAAAAsAAAAA"]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address; relayer: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    version : this.txFromJson<number>,  decimals : this.txFromJson<number>,  lastprice : this.txFromJson<PriceData>,  set_price : this.txFromJson<void>,  set_relayer : this.txFromJson<void>,  override_price : this.txFromJson<void>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

}