/**
 * Sunny agent core: a Stellar wallet an AI agent controls, with hard spending limits, that pays
 * local QR codes through the Sunny API and parks idle USDC in SunnyVault to earn yield.
 * Non-custodial: the secret key stays on the machine running the agent.
 */
import * as S from "@stellar/stellar-sdk";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const CFG = {
  api: process.env.SUNNY_API_URL ?? "https://sunny-api.jairoamayac.workers.dev",
  relayer: process.env.SUNNY_RELAYER_URL ?? "https://sunny-relayer.jairoamayac.workers.dev",
  rpc: process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org",
  horizon: process.env.STELLAR_HORIZON_URL ?? "https://horizon-testnet.stellar.org",
  vault: process.env.SUNNY_VAULT ?? "CCQT4COZ6OEVGWDKXB4VJBHIKQAKGLQYMUAGWR4QDXIW3KB7Y7TSUECS",
  maxPerPayment: Number(process.env.SUNNY_MAX_PER_PAYMENT ?? 50),
  maxPerDay: Number(process.env.SUNNY_MAX_PER_DAY ?? 200),
  /** USDC kept liquid in the wallet; anything above is swept into the vault after a payment. */
  buffer: Number(process.env.SUNNY_LIQUID_BUFFER ?? 20),
  autoSave: (process.env.SUNNY_AUTO_SAVE ?? "true") !== "false",
  stateFile: process.env.SUNNY_STATE ?? join(homedir(), ".sunny", "agent.json"),
};
const NET = S.Networks.TESTNET;
export const USDC = new S.Asset("USDC", "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5");
const horizon = new S.Horizon.Server(CFG.horizon);
const rpc = new S.rpc.Server(CFG.rpc);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const U = 1e7;

type State = { secret: string; apiKey?: string; spent: Record<string, number>; payments: { id: string; at: number; usdc: number; pay: string; tx: string; status: string }[] };

function load(): State {
  if (existsSync(CFG.stateFile)) return JSON.parse(readFileSync(CFG.stateFile, "utf8"));
  const s: State = { secret: process.env.SUNNY_AGENT_SECRET ?? S.Keypair.random().secret(), spent: {}, payments: [] };
  save(s);
  return s;
}
function save(s: State) {
  mkdirSync(join(CFG.stateFile, ".."), { recursive: true });
  writeFileSync(CFG.stateFile, JSON.stringify(s, null, 2), { mode: 0o600 });
}
const state = load();
if (process.env.SUNNY_AGENT_SECRET) state.secret = process.env.SUNNY_AGENT_SECRET;
const kp = S.Keypair.fromSecret(state.secret);
export const address = kp.publicKey();
const today = () => new Date().toISOString().slice(0, 10);

/* ---------------------------------------------------------------- Sunny API */
async function apiKey() {
  if (process.env.SUNNY_API_KEY) return process.env.SUNNY_API_KEY;
  if (state.apiKey) return state.apiKey;
  const r = await fetch(`${CFG.api}/v1/sandbox/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "sunny-mcp-agent" }) });
  const j = await r.json() as { apiKey: string };
  state.apiKey = j.apiKey; save(state);
  return j.apiKey;
}
async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(CFG.api + path, { method, headers: { "content-type": "application/json", authorization: `Bearer ${await apiKey()}` }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json() as any;
  if (!r.ok) throw new Error(`${j?.error?.code ?? r.status}: ${j?.error?.message ?? "Sunny API error"}`);
  return j as T;
}
export type Quote = { quoteId: string; expiresAt: string; pay: { amount: number; currency: string; to: string | null; country: string; provider: string }; cost: { usdc: string; rate: string; feeUsd: number } };

/* ---------------------------------------------------------------- chain */
export async function walletUsdc(): Promise<number | null> {
  const a = await horizon.loadAccount(address).catch(() => null);
  if (!a) return null;
  const b = a.balances.find((x: any) => x.asset_code === "USDC" && x.asset_issuer === USDC.getIssuer());
  return b ? Number(b.balance) : 0;
}
async function sim(fn: string, args: S.xdr.ScVal[]) {
  const acc = new S.Account(address, "0");
  const tx = new S.TransactionBuilder(acc, { fee: "100", networkPassphrase: NET }).addOperation(new S.Contract(CFG.vault).call(fn, ...args)).setTimeout(30).build();
  const r = await rpc.simulateTransaction(tx);
  if (S.rpc.Api.isSimulationError(r)) throw new Error(r.error);
  return S.scValToNative(r.result!.retval);
}
async function invoke(fn: string, args: S.xdr.ScVal[]) {
  const acc = await rpc.getAccount(address);
  let tx = new S.TransactionBuilder(acc, { fee: "1000000", networkPassphrase: NET }).addOperation(new S.Contract(CFG.vault).call(fn, ...args)).setTimeout(60).build();
  tx = await rpc.prepareTransaction(tx);
  tx.sign(kp);
  const sent = await rpc.sendTransaction(tx);
  if (sent.status === "ERROR") throw new Error(`${fn}: send failed`);
  for (let i = 0; i < 30; i++) {
    const r = await rpc.getTransaction(sent.hash);
    if (r.status === "SUCCESS") return sent.hash;
    if (r.status === "FAILED") throw new Error(`${fn}: failed on-chain (${sent.hash})`);
    await sleep(1500);
  }
  throw new Error(`${fn}: not confirmed`);
}
const addr = (a: string) => new S.Address(a).toScVal();
const i128 = (n: number) => S.nativeToScVal(BigInt(Math.round(n * U)), { type: "i128" });

export async function savings() {
  const [p, v] = await Promise.all([
    sim("position", [addr(address)]).catch(() => ({ shares: 0n, assets: 0n })),
    fetch(`${CFG.relayer}/vault`).then((r) => r.json() as Promise<any>).catch(() => null),
  ]);
  return {
    usdc: Number(p.assets) / U,
    aprPct: v ? Number(v.aprBps || Math.round(v.source.supplyApr * 1e4)) / 100 : null,
    source: v ? `${v.source.protocol} USDC supply rate (utilization ${(v.source.utilization * 100).toFixed(1)}%)` : null,
    vault: CFG.vault,
  };
}
export async function deposit(amount: number) {
  if (!(amount > 0)) throw new Error("amount must be > 0");
  return invoke("deposit", [addr(address), i128(amount)]);
}
export async function withdraw(amount: number) {
  if (!(amount > 0)) throw new Error("amount must be > 0");
  return invoke("withdraw", [addr(address), addr(address), i128(amount)]);
}

/** Testnet only: create the account, add the USDC trustline and buy USDC with test XLM. */
export async function fundTestWallet(xlm = 2000) {
  let acc = await horizon.loadAccount(address).catch(() => null);
  if (!acc) { await fetch(`https://friendbot.stellar.org?addr=${address}`); acc = await horizon.loadAccount(address); }
  const has = acc.balances.some((x: any) => x.asset_code === "USDC" && x.asset_issuer === USDC.getIssuer());
  const p = (await horizon.strictSendPaths(S.Asset.native(), String(xlm), [USDC]).call()).records[0];
  if (!p) throw new Error("No XLM→USDC route on the testnet DEX right now");
  const b = new S.TransactionBuilder(acc, { fee: "10000", networkPassphrase: NET });
  if (!has) b.addOperation(S.Operation.changeTrust({ asset: USDC }));
  b.addOperation(S.Operation.pathPaymentStrictSend({
    sendAsset: S.Asset.native(), sendAmount: String(xlm), destination: address, destAsset: USDC,
    destMin: (Number(p.destination_amount) * 0.95).toFixed(7),
    path: p.path.map((x: any) => (x.asset_type === "native" ? S.Asset.native() : new S.Asset(x.asset_code, x.asset_issuer))),
  }));
  const tx = b.setTimeout(60).build(); tx.sign(kp);
  const r = await horizon.submitTransaction(tx);
  return { tx: r.hash, usdc: await walletUsdc() };
}

/* ---------------------------------------------------------------- payments */
export function limits() {
  const spent = state.spent[today()] ?? 0;
  return { maxPerPayment: CFG.maxPerPayment, maxPerDay: CFG.maxPerDay, spentToday: +spent.toFixed(2), leftToday: +(CFG.maxPerDay - spent).toFixed(2) };
}
export const quote = (qr: string, amount?: number) => api<Quote>("POST", "/v1/quotes", { address, qr, amount });
export const status = (id: string) => api<{ status: string; final: boolean }>("GET", `/v1/payments/${id}`);
export const history = () => state.payments.slice(0, 20);

/**
 * Pay a QR end to end: quote → limits → top up from savings if short → sign the unsigned Stellar
 * transaction from the Sunny API → submit → confirm → wait for Gaian → sweep the rest to savings.
 */
export async function payQr(qr: string, opts: { amount?: number; maxUsdc?: number; log?: (m: string) => void } = {}) {
  const log = opts.log ?? (() => {});
  await ensureAccount();
  const q = await quote(qr, opts.amount);
  const cost = Number(q.cost.usdc);
  const lim = limits();
  if (cost > CFG.maxPerPayment) throw new Error(`Blocked by policy: ${cost} USDC is above the per-payment limit of ${CFG.maxPerPayment} USDC`);
  if (cost > lim.leftToday) throw new Error(`Blocked by policy: ${cost} USDC would exceed today's limit (${lim.leftToday} USDC left)`);
  if (opts.maxUsdc !== undefined && cost > opts.maxUsdc) throw new Error(`Quote is ${cost} USDC, above your max of ${opts.maxUsdc} USDC`);
  log(`Quoted ${q.pay.amount} ${q.pay.currency} to ${q.pay.to ?? "merchant"} = ${cost} USDC`);

  let liquid = (await walletUsdc()) ?? 0;
  let fromSavings = 0;
  if (liquid < cost) {
    const need = +(cost - liquid + 0.01).toFixed(7);
    const sv = await savings();
    if (sv.usdc < need) throw new Error(`Not enough USDC: wallet ${liquid}, savings ${sv.usdc}, need ${cost}`);
    log(`Wallet short by ${need} USDC: withdrawing from SunnyVault`);
    await withdraw(need); fromSavings = need;
    liquid = (await walletUsdc()) ?? 0;
  }

  const p = await api<{ paymentId: string; transaction: string; memo: string; depositAddress: string }>("POST", "/v1/payments", { quoteId: q.quoteId });
  const tx = S.TransactionBuilder.fromXDR(p.transaction, NET) as S.Transaction;
  tx.sign(kp);
  const sent = await horizon.submitTransaction(tx);
  log(`Sent ${cost} USDC on Stellar: ${sent.hash}`);
  for (let i = 0; i < 10; i++) { const v = await api<{ verification: string }>("POST", `/v1/payments/${p.paymentId}/confirm`, { txHash: sent.hash }); if (v.verification !== "pending") break; await sleep(2500); }
  let st = { status: "processing", final: false };
  for (let i = 0; i < 40 && !st.final; i++) { st = await status(p.paymentId); if (!st.final) await sleep(2500); }

  state.spent[today()] = (state.spent[today()] ?? 0) + cost;
  state.payments.unshift({ id: p.paymentId, at: Date.now(), usdc: cost, pay: `${q.pay.amount} ${q.pay.currency}`, tx: sent.hash, status: st.status });
  save(state);

  let swept = 0;
  if (CFG.autoSave) {
    const now = (await walletUsdc()) ?? 0;
    const extra = +(now - CFG.buffer).toFixed(7);
    if (extra >= 1) { await deposit(extra); swept = extra; log(`Swept ${extra} idle USDC into SunnyVault`); }
  }
  return {
    paymentId: p.paymentId, status: st.status, paid: `${q.pay.amount} ${q.pay.currency}`, to: q.pay.to, provider: q.pay.provider,
    costUsdc: cost, fromSavingsUsdc: fromSavings, sweptToSavingsUsdc: swept,
    proof: `https://stellar.expert/explorer/testnet/tx/${sent.hash}`, limits: limits(),
  };
}

async function ensureAccount() {
  const a = await horizon.loadAccount(address).catch(() => null);
  if (!a) throw new Error(`Agent wallet ${address} does not exist yet. Call fund_test_wallet first (testnet).`);
}
