// Integrator walkthrough against the live Sunny API (sandbox). Uses only the public HTTP API.
import { createRequire } from "node:module";
const S = createRequire(import.meta.url)("@stellar/stellar-sdk");
const BASE = process.env.SUNNY_API ?? "https://sunny-api.jairoamayac.workers.dev";
const h = new S.Horizon.Server("https://horizon-testnet.stellar.org");
const USDC = new S.Asset("USDC", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");
const PIX = "00020126380014br.gov.bcb.pix0116test@example.com520400005303986540525.005802BR5913FULANO DE TAL6009SAO PAULO62070503***6304EC18";
const call = async (method, path, body, key) => {
  const r = await fetch(BASE + path, { method, headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json(); console.log(method, path, r.status, JSON.stringify(j).slice(0, 260)); return j;
};
// a fresh payer: Friendbot + USDC trustline + XLM→USDC on the testnet DEX
const kp = S.Keypair.random();
await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`);
let acc = await h.loadAccount(kp.publicKey());
const best = (await h.strictSendPaths(S.Asset.native(), "100", [USDC]).call()).records[0];
let tx = new S.TransactionBuilder(acc, { fee: "10000", networkPassphrase: S.Networks.TESTNET })
  .addOperation(S.Operation.changeTrust({ asset: USDC }))
  .addOperation(S.Operation.pathPaymentStrictSend({ sendAsset: S.Asset.native(), sendAmount: "100", destination: kp.publicKey(), destAsset: USDC, destMin: (Number(best.destination_amount) * 0.95).toFixed(7), path: [] }))
  .setTimeout(60).build();
tx.sign(kp); await h.submitTransaction(tx);

const { apiKey } = await call("POST", "/v1/sandbox/keys", { name: "e2e-test" });
await call("GET", "/v1/rates");
await call("POST", "/v1/payers", { address: kp.publicKey(), country: "BR" }, apiKey);
const q = await call("POST", "/v1/quotes", { address: kp.publicKey(), qr: PIX, country: "BR" }, apiKey);
const p = await call("POST", "/v1/payments", { quoteId: q.quoteId }, apiKey);
const signed = S.TransactionBuilder.fromXDR(p.transaction, S.Networks.TESTNET); signed.sign(kp);
const sent = await h.submitTransaction(signed); console.log("stellar tx", sent.hash);
for (let i = 0; i < 8; i++) { const c = await call("POST", `/v1/payments/${p.paymentId}/confirm`, { txHash: sent.hash }, apiKey); if (c.verification !== "pending") break; await new Promise((r) => setTimeout(r, 3000)); }
for (let i = 0; i < 20; i++) { const s = await call("GET", `/v1/payments/${p.paymentId}`, null, apiKey); if (s.final) break; await new Promise((r) => setTimeout(r, 3000)); }
