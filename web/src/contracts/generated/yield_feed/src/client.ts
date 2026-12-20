import {Rate} from './types.js';
import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  rate(args: { bond: string }, options?: MethodOptions): Promise<AssembledTransaction<Rate>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  set_rate(args: { bond: string; bps: number }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  set_relayer(args: { relayer: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAQAAAAAAAAAAAAAABFJhdGUAAAACAAAALkFubnVhbCB5aWVsZCBpbiBiYXNpcyBwb2ludHMgKDExODggPSAxMS44OCAlKS4AAAAAAANicHMAAAAABAAAAAAAAAAJdGltZXN0YW1wAAAAAAAABg==", "AAAABAAAAAAAAAAAAAAACUZlZWRFcnJvcgAAAAAAAAIAAAAAAAAABk5vUmF0ZQAAAAAAAQAAAAAAAAAHQmFkUmF0ZQAAAAAC", "AAAAAAAAAAAAAAAEcmF0ZQAAAAEAAAAAAAAABGJvbmQAAAARAAAAAQAAB9AAAAAEUmF0ZQ==", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAAAAAAAIc2V0X3JhdGUAAAACAAAAAAAAAARib25kAAAAEQAAAAAAAAADYnBzAAAAAAQAAAAA", "AAAAAAAAAAAAAAALc2V0X3JlbGF5ZXIAAAAAAQAAAAAAAAAHcmVsYXllcgAAAAATAAAAAA==", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAIAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAHcmVsYXllcgAAAAATAAAAAA=="]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address; relayer: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    rate : this.txFromJson<Rate>,  version : this.txFromJson<number>,  set_rate : this.txFromJson<void>,  set_relayer : this.txFromJson<void>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

}