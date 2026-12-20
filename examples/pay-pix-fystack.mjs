// Treasury mode: a company pays a PIX from its Fystack MPC wallet.
// Sunny quotes the QR and creates the Gaian order; Fystack signs the USDC withdrawal (with the order memo)
// through its MPC signers and workspace policy; Sunny confirms the payment until Gaian pays the merchant.
//
//   FYSTACK_API_KEY=… FYSTACK_API_SECRET=… FYSTACK_WALLET_ID=… FYSTACK_WALLET_ADDRESS=G… node pay-pix-fystack.mjs
//
// Policy used in the demo workspace: ALLOW (bypass approval) when amount <= 50 USDC AND destination == Gaian's
// deposit address. Anything else waits for a human approver in the Fystack dashboard.
import crypto from "node:crypto";

const API = process.env.SUNNY_API_URL ?? "https://sunny-api.jairoamayac.workers.dev";
const FY = (process.env.FYSTACK_BASE ?? "https://api.enterprise-sandbox.fystack.io").replace(/\/api\/v1\/?$/, "");
const { FYSTACK_API_KEY, FYSTACK_API_SECRET, FYSTACK_WALLET_ID, FYSTACK_WALLET_ADDRESS } = process.env;
const USDC_ASSET_ID = process.env.FYSTACK_USDC_ASSET_ID ?? "e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b"; // USDC on Stellar testnet in Fystack sandbox
const PIX = process.argv[2] ?? "00020126380014br.gov.bcb.pix0116test@example.com520400005303986540525.005802BR5913FULANO DE TAL6009SAO PAULO62070503***6304EC18";
if (!FYSTACK_API_KEY || !FYSTACK_API_SECRET || !FYSTACK_WALLET_ID || !FYSTACK_WALLET_ADDRESS) throw new Error("Set the FYSTACK_* env vars");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Fystack API request signed with HMAC-SHA256 (method, path, timestamp, body). */
async function fystack(method, path, body) {
  const ts = Math.floor(Date.now() / 1000).toString(), raw = body ? JSON.stringify(body) : "", full = "/api/v1" + path;
  const sign = Buffer.from(crypto.createHmac("sha256", FYSTACK_API_SECRET).update(`method=${method}&path=${full.split("?")[0]}&timestamp=${ts}&body=${raw}`).digest("hex")).toString("base64");
  const r = await fetch(FY + full, { method, headers: { "content-type": "application/json", "ACCESS-API-KEY": FYSTACK_API_KEY, "ACCESS-TIMESTAMP": ts, "ACCESS-SIGN": sign }, body: raw || undefined });
  const j = await r.json(); if (!r.ok) throw new Error(`Fystack ${r.status}: ${JSON.stringify(j)}`); return j.data;
}

// 1. Sunny: sandbox key, quote, order
const { apiKey } = await (await fetch(`${API}/v1/sandbox/keys`, { method: "POST", body: JSON.stringify({ name: "fystack-treasury-example" }) })).json();
const sunny = async (method, path, body) => (await fetch(API + path, { method, headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" }, body: body && JSON.stringify(body) })).json();
const quote = await sunny("POST", "/v1/quotes", { address: FYSTACK_WALLET_ADDRESS, qr: PIX });
console.log(`Quote: ${quote.pay.amount} ${quote.pay.currency} to ${quote.pay.to} = ${quote.cost.usdc} USDC`);
const pay = await sunny("POST", "/v1/payments", { quoteId: quote.quoteId });
console.log(`Order ${pay.paymentId}: send to ${pay.depositAddress} with memo ${pay.memo}`);

// 2. Fystack: MPC withdrawal of exactly that USDC to Gaian's deposit address, tagged with the order memo
const req = await fystack("POST", `/wallets/${FYSTACK_WALLET_ID}/request-withdrawal`, { asset_id: USDC_ASSET_ID, amount: quote.cost.usdc, recipient_address: pay.depositAddress, memo: pay.memo });
const id = (req.withdrawal ?? req).id;
console.log(`Fystack withdrawal ${id} (auto-approved by policy: ${req.auto_approved})`);
let hash;
for (let i = 0; i < 60 && !hash; i++) { await wait(3000); const w = await fystack("GET", `/wallets/${FYSTACK_WALLET_ID}/withdrawals/${id}`); hash = w.transaction?.tx_hash; if (["FAILED", "CANCELLED", "REJECTED"].includes(w.status)) throw new Error(`Withdrawal ${w.status}`); }
if (!hash) throw new Error("Withdrawal still waiting for approval in the Fystack dashboard");
console.log(`Signed by Fystack MPC: https://stellar.expert/explorer/testnet/tx/${hash}`);

// 3. Sunny: confirm and wait for Gaian to pay the merchant
for (let i = 0; i < 10; i++) { const v = await sunny("POST", `/v1/payments/${pay.paymentId}/confirm`, { txHash: hash }); if (v.verification !== "pending") break; await wait(2500); }
let st; for (let i = 0; i < 40; i++) { st = await sunny("GET", `/v1/payments/${pay.paymentId}`); if (st.final) break; await wait(3000); }
console.log(`Payment ${st.status}`);
