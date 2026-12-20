import * as S from "@stellar/stellar-sdk";

/** Circle's testnet USDC: the asset Gaian settles on Stellar (SAC CBIELTK6…DAMA). */
export const USDC = new S.Asset("USDC", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");
const horizon = new S.Horizon.Server("https://horizon-testnet.stellar.org");

export async function usdcBalance(address: string): Promise<number> {
  try {
    const a = await horizon.loadAccount(address);
    const b = a.balances.find((x) => "asset_code" in x && x.asset_code === "USDC" && x.asset_issuer === USDC.getIssuer());
    return b ? Number(b.balance) : 0;
  } catch { return 0; }
}

/**
 * Testnet only: add the USDC trustline and swap 150 XLM for USDC on the testnet DEX
 * (strict-send path payment to self). One transaction, signed by the user's wallet.
 */
export async function getTestUsdc(address: string, sign: (tx: S.Transaction) => Promise<S.Transaction>) {
  // A brand-new demo account may not exist on the ledger yet: create it with Friendbot first.
  let acc = await horizon.loadAccount(address).catch(() => null);
  if (!acc) {
    await fetch(`https://friendbot.stellar.org?addr=${address}`);
    acc = await horizon.loadAccount(address);
  }
  const hasLine = acc.balances.some((x) => "asset_code" in x && x.asset_code === "USDC" && x.asset_issuer === USDC.getIssuer());
  const paths = await horizon.strictSendPaths(S.Asset.native(), "150", [USDC]).call();
  const best = paths.records[0];
  if (!best) throw new Error("No XLM→USDC path on the testnet DEX right now");
  const b = new S.TransactionBuilder(acc, { fee: "10000", networkPassphrase: S.Networks.TESTNET });
  if (!hasLine) b.addOperation(S.Operation.changeTrust({ asset: USDC }));
  b.addOperation(S.Operation.pathPaymentStrictSend({
    sendAsset: S.Asset.native(), sendAmount: "150", destination: address, destAsset: USDC,
    destMin: (Number(best.destination_amount) * 0.95).toFixed(7),
    path: best.path.map((p) => (p.asset_type === "native" ? S.Asset.native() : new S.Asset(p.asset_code, p.asset_issuer))),
  }));
  const signed = await sign(b.setTimeout(60).build());
  return horizon.submitTransaction(signed);
}
