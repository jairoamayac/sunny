// Live sandbox test: creates a key, funds a fresh testnet account with USDC, pays Gaian's PIX sample.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Keypair, Horizon, Asset, Operation, TransactionBuilder, Networks } from "@stellar/stellar-sdk";
import { Sunny } from "../dist/index.js";

const PIX = "00020126380014br.gov.bcb.pix0116test@example.com520400005303986540525.005802BR5913FULANO DE TAL6009SAO PAULO62070503***6304EC18";
const USDC = new Asset("USDC", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");

test("pays a PIX QR end to end on the sandbox", { timeout: 240_000 }, async () => {
  const h = new Horizon.Server("https://horizon-testnet.stellar.org");
  const kp = Keypair.random();
  await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`);
  const acc = await h.loadAccount(kp.publicKey());
  const best = (await h.strictSendPaths(Asset.native(), "100", [USDC]).call()).records[0];
  const tx = new TransactionBuilder(acc, { fee: "10000", networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.changeTrust({ asset: USDC }))
    .addOperation(Operation.pathPaymentStrictSend({ sendAsset: Asset.native(), sendAmount: "100", destination: kp.publicKey(), destAsset: USDC, destMin: (Number(best.destination_amount) * 0.95).toFixed(7), path: [] }))
    .setTimeout(60).build();
  tx.sign(kp); await h.submitTransaction(tx);

  const sunny = new Sunny({ apiKey: await Sunny.sandboxKey("sdk-test") });
  const receipt = await sunny.payQr({
    address: kp.publicKey(), qr: PIX,
    sign: async (xdr) => { const t = TransactionBuilder.fromXDR(xdr, Networks.TESTNET); t.sign(kp); return t.toXDR(); },
  });
  assert.equal(receipt.quote.pay.currency, "BRL");
  assert.equal(receipt.status, "completed");
  console.log("paid", receipt.quote.pay.amount, receipt.quote.pay.currency, "for", receipt.quote.cost.usdc, "USDC — tx", receipt.txHash);
});
