import { Keypair, Networks, TransactionBuilder, Contract, rpc, nativeToScVal, scValToNative, xdr, Account } from "@stellar/stellar-sdk";
import artifacts from "../../caatinga.artifacts.json";

interface Env { RPC_URL: string; REFLECTOR: string; RELAYER_SECRET: string }

const ORACLE = artifacts.networks.testnet.contracts.price_oracle.contractId;
const FEED = (artifacts.networks.testnet.contracts as Record<string, { contractId: string }>).yield_feed.contractId;
// Etherfuse Stablebonds we publish on-chain (public API: api.etherfuse.com/lookup/bonds/cost).
const BONDS = ["CETES", "TESOURO", "USTRY"];
const NET = Networks.TESTNET;
const VAULT = (artifacts.networks.testnet.contracts as Record<string, { contractId: string }>).sunny_vault.contractId;
// Blend v2 testnet pool and its USDC reserve: the live rate the vault mirrors.
const BLEND_POOL = "CCEBVDYM32YNYCVNRXQKDFFPISJJCV557CDZEIRBEE4NCV4KHPQ44HGF";
const BLEND_USDC = "CAQCFVLOBK5GIULPNZRGATJJMIZL5BSP7X5YJVMGCPTUEPFM4AVSRCJU";
const YEAR = 365 * 24 * 3600;

async function read(server: rpc.Server, contract: string, fn: string, args: xdr.ScVal[], from: string) {
  const tx = new TransactionBuilder(new Account(from, "0"), { fee: "100", networkPassphrase: NET })
    .addOperation(new Contract(contract).call(fn, ...args)).setTimeout(30).build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(sim.error);
  return scValToNative(sim.result!.retval);
}

/** Submit one contract call and wait for it; retries twice (testnet RPC drops some sends). */
async function invoke(server: rpc.Server, kp: Keypair, contract: string, fn: string, args: xdr.ScVal[]) {
  let err: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return await invokeOnce(server, kp, contract, fn, args); } catch (e) { err = e; }
  }
  throw err;
}

async function invokeOnce(server: rpc.Server, kp: Keypair, contract: string, fn: string, args: xdr.ScVal[]) {
  const acct = await server.getAccount(kp.publicKey());
  let tx = new TransactionBuilder(acct, { fee: "1000000", networkPassphrase: NET })
    .addOperation(new Contract(contract).call(fn, ...args)).setTimeout(60).build();
  tx = await server.prepareTransaction(tx);
  tx.sign(kp);
  const sent = await server.sendTransaction(tx);
  if (sent.status === "ERROR") throw new Error(`${fn} send failed`);
  // Wait for inclusion so the next call gets a fresh sequence number.
  for (let i = 0; i < 20; i++) {
    const r = await server.getTransaction(sent.hash);
    if (r.status === "SUCCESS") return sent.hash;
    if (r.status === "FAILED") throw new Error(`${fn} failed`);
    await new Promise((ok) => setTimeout(ok, 1500));
  }
  throw new Error(`${fn} not confirmed`);
}

/**
 * Blend v2 supply APR for a reserve, from on-chain state: utilisation → piecewise borrow rate
 * (r_base, r_one/two/three around the target util, scaled by the reactive ir_mod), then
 * supply = borrow × util × (1 − backstop take rate). Same model as blend-contracts' interest.rs.
 */
async function blendSupplyApr(server: rpc.Server, from: string) {
  const [r, cfg] = await Promise.all([
    read(server, BLEND_POOL, "get_reserve", [new Contract(BLEND_USDC).address().toScVal()], from),
    read(server, BLEND_POOL, "get_config", [], from),
  ]);
  const n = (x: unknown) => Number(x);
  const S7 = 1e7, S12 = 1e12;
  const supplied = (n(r.data.b_supply) * n(r.data.b_rate)) / S12;
  const borrowed = (n(r.data.d_supply) * n(r.data.d_rate)) / S12;
  const u = supplied > 0 ? Math.min(borrowed / supplied, 1) : 0;
  const c = r.config, target = n(c.util) / S7, base = n(c.r_base) / S7, r1 = n(c.r_one) / S7, r2 = n(c.r_two) / S7, r3 = n(c.r_three) / S7;
  const mod = n(r.data.ir_mod) / S7;
  let borrow: number;
  if (u <= target) borrow = (base + (u / target) * r1) * mod;
  else if (u <= 0.95) borrow = (base + r1 + ((u - target) / (0.95 - target)) * r2) * mod;
  else borrow = (base + r1 + r2) * mod + ((u - 0.95) / 0.05) * r3;
  const supply = borrow * u * (1 - n(cfg.bstop_rate) / S7);
  return { utilization: u, borrowApr: borrow, supplyApr: supply };
}

/** Pay the vault the yield it earned since the last harvest at Blend's live supply APR. */
async function harvest(env: Env) {
  const server = new rpc.Server(env.RPC_URL);
  const kp = Keypair.fromSecret(env.RELAYER_SECRET);
  const [rate, st] = await Promise.all([blendSupplyApr(server, kp.publicKey()), read(server, VAULT, "stats", [], kp.publicKey())]);
  const apr = Math.min(rate.supplyApr, 0.5);
  const dt = Math.max(0, Math.floor(Date.now() / 1000) - Number(st.last_harvest));
  const amount = Math.floor((Number(st.total_assets) * apr * dt) / YEAR);
  const aprBps = Math.round(apr * 10_000);
  if (amount < 10) return { skipped: "nothing to harvest yet", apr, dt, totalAssets: Number(st.total_assets) / 1e7 };
  const hash = await invoke(server, kp, VAULT, "harvest", [nativeToScVal(BigInt(amount), { type: "i128" }), nativeToScVal(aprBps, { type: "u32" })]);
  return { harvested: amount / 1e7, aprBps, dt, hash, blend: rate };
}

/** Copy Etherfuse's current yields (basis points) into the yield_feed contract. */
async function syncYields(env: Env) {
  const server = new rpc.Server(env.RPC_URL);
  const kp = Keypair.fromSecret(env.RELAYER_SECRET);
  const res = await fetch("https://api.etherfuse.com/lookup/bonds/cost", { headers: { "user-agent": "sunny-relayer" } });
  const data = (await res.json()) as Record<string, { bond_symbol: string; current_basis_points: number }>;
  const out: Record<string, number> = {};
  for (const b of Object.values(data)) {
    if (!BONDS.includes(b.bond_symbol) || !(b.current_basis_points > 0)) continue;
    await invoke(server, kp, FEED, "set_rate", [xdr.ScVal.scvSymbol(b.bond_symbol), nativeToScVal(b.current_basis_points, { type: "u32" })]);
    out[b.bond_symbol] = b.current_basis_points;
  }
  return out;
}

async function sync(env: Env) {
  const server = new rpc.Server(env.RPC_URL);
  const kp = Keypair.fromSecret(env.RELAYER_SECRET);
  const btc = xdr.ScVal.scvVec([xdr.ScVal.scvSymbol("Other"), xdr.ScVal.scvSymbol("BTC")]);
  const r = await read(server, env.REFLECTOR, "lastprice", [btc], kp.publicKey());
  if (!r?.price) throw new Error("Reflector returned no BTC price");
  const price = BigInt(r.price) / 10_000_000n; // Reflector: 14 decimals -> Sunny: 7 decimals

  const acct = await server.getAccount(kp.publicKey());
  let tx = new TransactionBuilder(acct, { fee: "1000000", networkPassphrase: NET })
    .addOperation(new Contract(ORACLE).call("set_price", nativeToScVal(price, { type: "i128" })))
    .setTimeout(60).build();
  tx = await server.prepareTransaction(tx);
  tx.sign(kp);
  const sent = await server.sendTransaction(tx);
  if (sent.status === "ERROR") throw new Error("send failed");
  return { price: Number(price) / 1e7, hash: sent.hash };
}

export default {
  async scheduled(c: ScheduledController, env: Env) {
    console.log("sync", await sync(env));
    // Bond yields move slowly: refresh them once an hour.
    if (new Date(c.scheduledTime).getUTCMinutes() < 5) console.log("yields", await syncYields(env));
    console.log("harvest", await harvest(env).catch((e) => String(e)));
  },
  // GET / -> status; POST /sync -> manual sync (for the demo video)
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (req.method === "POST" && url.pathname === "/sync") return Response.json(await sync(env));
    if (req.method === "POST" && url.pathname === "/sync-yields") return Response.json(await syncYields(env));
    if (req.method === "POST" && url.pathname === "/harvest") return Response.json(await harvest(env));
    if (url.pathname === "/vault") {
      const server = new rpc.Server(env.RPC_URL);
      const from = Keypair.fromSecret(env.RELAYER_SECRET).publicKey();
      const [rate, st] = await Promise.all([blendSupplyApr(server, from), read(server, VAULT, "stats", [], from)]);
      return Response.json({ vault: VAULT, asset: st.asset, totalAssets: Number(st.total_assets) / 1e7, aprBps: st.apr_bps, lastHarvest: Number(st.last_harvest),
        source: { protocol: "Blend v2", pool: BLEND_POOL, reserve: BLEND_USDC, ...rate } }, { headers: { "access-control-allow-origin": "*" } });
    }
    const server = new rpc.Server(env.RPC_URL);
    const kp = Keypair.fromSecret(env.RELAYER_SECRET);
    const p = await read(server, ORACLE, "lastprice", [], kp.publicKey());
    const age = Math.floor(Date.now() / 1000) - Number(p.timestamp);
    return Response.json({ oracle: ORACLE, btcUsd: Number(p.price) / 1e7, ageSeconds: age, fresh: age < 3600 },
      { headers: { "access-control-allow-origin": "*" } });
  },
};
