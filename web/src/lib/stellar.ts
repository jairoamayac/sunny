import * as S from "@stellar/stellar-sdk";

export { S };
export const NET = S.Networks.TESTNET;
export type Signer = (tx: S.Transaction) => Promise<S.Transaction>;
export const short = (a?: string | null) => (a ? `${a.slice(0, 5)}…${a.slice(-4)}` : "");
export const EXPLORER = "https://stellar.expert/explorer/testnet";
