import {Stats, Position, ContractEvent} from './types.js';
import {Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address, xdr} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  stats(options?: MethodOptions): Promise<AssembledTransaction<Stats>>;
  /**
   * Burn `shares` and send what they are worth to `to`. Returns the assets paid.
   */
  redeem(args: { owner: string | Address; to: string | Address; shares: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * Put `assets` of `from` to work. Returns the shares minted.
   */
  deposit(args: { from: string | Address; assets: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  /**
   * Strategy keeper adds realised yield; the share price rises for every holder.
   */
  harvest(args: { assets: bigint; apr_bps: number }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
  position(args: { owner: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Position>>;
  /**
   * Take exactly `assets` out of `owner`'s position and send them to `to` (e.g. straight to the
   * merchant's payout address). Returns the shares burned (rounded up, in the vault's favour).
   */
  withdraw(args: { owner: string | Address; to: string | Address; assets: bigint }, options?: MethodOptions): Promise<AssembledTransaction<bigint>>;
  set_keeper(args: { keeper: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<void>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAAAQAAAAAAAAAAAAAABVN0YXRzAAAAAAAABQAAAAAAAAAHYXByX2JwcwAAAAAEAAAAAAAAAAVhc3NldAAAAAAAABMAAAAAAAAADGxhc3RfaGFydmVzdAAAAAYAAAAAAAAADHRvdGFsX2Fzc2V0cwAAAAsAAAAAAAAADHRvdGFsX3NoYXJlcwAAAAs=", "AAAABQAAAAAAAAAAAAAAB0RlcG9zaXQAAAAAAQAAAAdkZXBvc2l0AAAAAAMAAAAAAAAABW93bmVyAAAAAAAAEwAAAAEAAAAAAAAABmFzc2V0cwAAAAAACwAAAAAAAAAAAAAABnNoYXJlcwAAAAAACwAAAAAAAAAC", "AAAABQAAAAAAAAAAAAAAB0hhcnZlc3QAAAAAAQAAAAdoYXJ2ZXN0AAAAAAMAAAAAAAAABmFzc2V0cwAAAAAACwAAAAAAAAAAAAAAB2Fwcl9icHMAAAAABAAAAAAAAAAAAAAADHRvdGFsX2Fzc2V0cwAAAAsAAAAAAAAAAg==", "AAAAAQAAAAAAAAAAAAAACFBvc2l0aW9uAAAAAgAAAAAAAAAGYXNzZXRzAAAAAAALAAAAAAAAAAZzaGFyZXMAAAAAAAs=", "AAAABQAAAAAAAAAAAAAACFdpdGhkcmF3AAAAAQAAAAh3aXRoZHJhdwAAAAQAAAAAAAAABW93bmVyAAAAAAAAEwAAAAEAAAAAAAAAAnRvAAAAAAATAAAAAAAAAAAAAAAGYXNzZXRzAAAAAAALAAAAAAAAAAAAAAAGc2hhcmVzAAAAAAALAAAAAAAAAAI=", "AAAABAAAAAAAAAAAAAAAClZhdWx0RXJyb3IAAAAAAAUAAAAAAAAACUJhZEFtb3VudAAAAAAAAAEAAAAAAAAAEkluc3VmZmljaWVudFNoYXJlcwAAAAAAAgAAAAAAAAAGQmFkQXByAAAAAAADAAAAAAAAAApaZXJvU2hhcmVzAAAAAAAEAAAAAAAAAA1UcmFuc2ZlclNob3J0AAAAAAAABQ==", "AAAAAAAAAAAAAAAFc3RhdHMAAAAAAAAAAAAAAQAAB9AAAAAFU3RhdHMAAAA=", "AAAAAAAAAExCdXJuIGBzaGFyZXNgIGFuZCBzZW5kIHdoYXQgdGhleSBhcmUgd29ydGggdG8gYHRvYC4gUmV0dXJucyB0aGUgYXNzZXRzIHBhaWQuAAAABnJlZGVlbQAAAAAAAwAAAAAAAAAFb3duZXIAAAAAAAATAAAAAAAAAAJ0bwAAAAAAEwAAAAAAAAAGc2hhcmVzAAAAAAALAAAAAQAAAAs=", "AAAAAAAAADpQdXQgYGFzc2V0c2Agb2YgYGZyb21gIHRvIHdvcmsuIFJldHVybnMgdGhlIHNoYXJlcyBtaW50ZWQuAAAAAAAHZGVwb3NpdAAAAAACAAAAAAAAAARmcm9tAAAAEwAAAAAAAAAGYXNzZXRzAAAAAAALAAAAAQAAAAs=", "AAAAAAAAAExTdHJhdGVneSBrZWVwZXIgYWRkcyByZWFsaXNlZCB5aWVsZDsgdGhlIHNoYXJlIHByaWNlIHJpc2VzIGZvciBldmVyeSBob2xkZXIuAAAAB2hhcnZlc3QAAAAAAgAAAAAAAAAGYXNzZXRzAAAAAAALAAAAAAAAAAdhcHJfYnBzAAAAAAQAAAAA", "AAAAAAAAAAAAAAAIcG9zaXRpb24AAAABAAAAAAAAAAVvd25lcgAAAAAAABMAAAABAAAH0AAAAAhQb3NpdGlvbg==", "AAAAAAAAALZUYWtlIGV4YWN0bHkgYGFzc2V0c2Agb3V0IG9mIGBvd25lcmAncyBwb3NpdGlvbiBhbmQgc2VuZCB0aGVtIHRvIGB0b2AgKGUuZy4gc3RyYWlnaHQgdG8gdGhlCm1lcmNoYW50J3MgcGF5b3V0IGFkZHJlc3MpLiBSZXR1cm5zIHRoZSBzaGFyZXMgYnVybmVkIChyb3VuZGVkIHVwLCBpbiB0aGUgdmF1bHQncyBmYXZvdXIpLgAAAAAACHdpdGhkcmF3AAAAAwAAAAAAAAAFb3duZXIAAAAAAAATAAAAAAAAAAJ0bwAAAAAAEwAAAAAAAAAGYXNzZXRzAAAAAAALAAAAAQAAAAs=", "AAAAAAAAAAAAAAAKc2V0X2tlZXBlcgAAAAAAAQAAAAAAAAAGa2VlcGVyAAAAAAATAAAAAA==", "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAMAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAGa2VlcGVyAAAAAAATAAAAAAAAAAVhc3NldAAAAAAAABMAAAAA"]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address; keeper: string | Address; asset: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    stats : this.txFromJson<Stats>,  redeem : this.txFromJson<bigint>,  deposit : this.txFromJson<bigint>,  harvest : this.txFromJson<void>,  position : this.txFromJson<Position>,  withdraw : this.txFromJson<bigint>,  set_keeper : this.txFromJson<void>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "Deposit" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  depositEventFilter(topicValues?: { owner?: string | Address }): string[] {
    return this.spec.eventTopicFilter("Deposit", topicValues);
  }
  /**
   * Build a topics filter row for the "Harvest" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  harvestEventFilter(): string[] {
    return this.spec.eventTopicFilter("Harvest");
  }
  /**
   * Build a topics filter row for the "Withdraw" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  withdrawEventFilter(topicValues?: { owner?: string | Address }): string[] {
    return this.spec.eventTopicFilter("Withdraw", topicValues);
  }
}