/**
 * Sunny API — pay any local QR with USDC on Stellar.
 *
 * One Worker serves two audiences:
 *  - the Sunny app (same flow, called from the browser), and
 *  - integrators, through a self-serve **sandbox**: create a `sk_test_…` key, then quote, pay and
 *    track local-QR payments (PIX, VietQR, QR Ph, Peru, Argentina, Colombia…) settled in USDC on
 *    Stellar testnet. Payouts are provided by Gaian (https://developer.gaian.network); in sandbox
 *    the Stellar leg is real and the local payout is simulated by Gaian.
 *
 * Sunny never holds user funds or keys: every payment is a transaction the payer signs.
 */
import { gaian, type GaianEnv } from "./gaian";
import { DOCS_HTML } from "./docs";
import { OPENAPI } from "./openapi";

interface Env extends GaianEnv {
  SUNNY: KVNamespace;
  APP_ORIGIN: string; // the Sunny web app, allowed without an API key
}

const STELLAR_CHAIN_ID = 148;
const STATUS: Record<number, string> = {
  0: "pending", 1: "awaiting_payment", 2: "payment_received", 3: "queued", 4: "processing",
  10: "completed", 20: "failed", 21: "cancelled", 22: "expired", 99: "unknown",
};

const cors = (origin: string | null) => ({
  "access-control-allow-origin": origin ?? "*",
  "access-control-allow-headers": "authorization, content-type, idempotency-key",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  vary: "origin",
});
const json = (data: unknown, status = 200, origin: string | null = "*") =>
  new Response(JSON.stringify(data, null, 2), { status, headers: { "content-type": "application/json", ...cors(origin) } });
const fail = (status: number, code: string, message: string, origin: string | null) => json({ error: { code, message } }, status, origin);

const sha256 = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, "0")).join("");
/** EMV-QR (PIX, VietQR, QR Ph…) is a TLV string: 2-digit tag, 2-digit length, value. Tag 54 = amount. */
export function emvAmount(qr: string): number | undefined {
  for (let i = 0; i + 4 <= qr.length; ) {
    const tag = qr.slice(i, i + 2), len = Number(qr.slice(i + 2, i + 4));
    if (!Number.isFinite(len)) return undefined;
    const val = qr.slice(i + 4, i + 4 + len);
    if (tag === "54") return Number(val) || undefined;
    i += 4 + len;
  }
  return undefined;
}

const isStellar = (a: unknown): a is string => typeof a === "string" && /^G[A-Z2-7]{55}$/.test(a);

/** Who is calling: the Sunny app (by Origin) or an integrator (by sandbox key). */
async function caller(req: Request, env: Env): Promise<{ kind: "app" | "partner"; id: string } | null> {
  const origin = req.headers.get("origin");
  const auth = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (auth?.startsWith("sk_test_")) {
    const rec = await env.SUNNY.get(`key:${await sha256(auth)}`, "json") as { name: string } | null;
    return rec ? { kind: "partner", id: rec.name } : null;
  }
  if (origin && (origin === env.APP_ORIGIN || origin.startsWith("http://localhost"))) return { kind: "app", id: "sunny-app" };
  return null;
}

/** Make sure the payer exists at Gaian, with their Stellar wallet and (sandbox) KYC approved. */
async function ensurePayer(env: Env, address: string, country = "BR") {
  const k = `payer:${address}`;
  let rec = await env.SUNNY.get(k, "json") as { userId: string } | null;
  if (!rec) {
    // The wallet may already be linked to a Gaian user (registered elsewhere): reuse it.
    const found = await gaian<{ data: { id: string } }>(env, "GET", `/api/v2/users/wallet/${address}`).catch(() => null);
    if (found?.data?.id) { rec = { userId: found.data.id }; await env.SUNNY.put(k, JSON.stringify(rec)); }
  }
  if (!rec) {
    const u = await gaian<{ data: { userId: string } }>(env, "POST", "/api/v2/users");
    rec = { userId: u.data.userId };
    await gaian(env, "POST", `/api/v2/users/${rec.userId}/wallets`, { address, chain: "stellar" });
    // Sandbox: Gaian approves test KYC data within seconds. Production uses Gaian's hosted KYC link instead.
    await gaian(env, "POST", `/api/v2/users/${rec.userId}/kyc`, {
      email: `${address.slice(0, 10).toLowerCase()}@sandbox.sunny.app`, firstName: "Sandbox", lastName: "Payer",
      dateOfBirth: "1990-01-01", nationality: country, type: "PASSPORT", nationalId: address.slice(-8),
      expiryDate: "2031-01-01", addressLine1: "Sandbox street 1", city: "Sandbox", countryOfResidence: country, occupation: "OCC1",
    });
    await env.SUNNY.put(k, JSON.stringify(rec));
  }
  // Sandbox approval lands within seconds: wait for the requested corridor (max ~12 s).
  let markets: Record<string, string> = {};
  for (let i = 0; i < 8; i++) {
    const m = await gaian<{ data: { markets: Record<string, { status: string }> } }>(env, "GET", `/api/v2/users/${rec.userId}/markets`);
    markets = Object.fromEntries(Object.entries(m.data.markets ?? {}).map(([c, v]) => [c, v.status]));
    if (markets[country] === "APPROVED") break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return { userId: rec.userId, markets };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const origin = req.headers.get("origin");
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });

    try {
      // ---------- public
      if (url.pathname === "/" || url.pathname === "/docs")
        return new Response(DOCS_HTML, { headers: { "content-type": "text/html; charset=utf-8" } });
      if (url.pathname === "/openapi.json") return json(OPENAPI, 200, origin);
      if (url.pathname === "/v1/health") return json({ ok: true, network: "stellar-testnet", payouts: "gaian-sandbox" }, 200, origin);

      if (req.method === "POST" && url.pathname === "/v1/sandbox/keys") {
        const body = await req.json().catch(() => ({})) as { name?: string };
        const name = String(body.name ?? "").trim().slice(0, 60);
        if (!name) return fail(400, "name_required", "Send {\"name\": \"your company or project\"}", origin);
        const key = `sk_test_${crypto.randomUUID().replace(/-/g, "")}`;
        await env.SUNNY.put(`key:${await sha256(key)}`, JSON.stringify({ name, created: new Date().toISOString() }));
        return json({ apiKey: key, environment: "sandbox", note: "Shown once. Send it as `Authorization: Bearer <key>`." }, 201, origin);
      }

      if (url.pathname === "/v1/rates") {
        const r = await gaian<{ data: { rates: { country: string; fiatCurrency: string; exchangeRate: string }[] } }>(env, "GET", "/api/v2/exchange-rate");
        return json({ settlement: "USDC on Stellar", rates: r.data.rates.map((x) => ({ country: x.country, currency: x.fiatCurrency, perUsdc: Number(x.exchangeRate) })) }, 200, origin);
      }

      // ---------- authenticated
      const who = await caller(req, env);
      if (!who) return fail(401, "unauthorized", "Use the Sunny app or `Authorization: Bearer sk_test_…` (POST /v1/sandbox/keys to get one).", origin);

      if (req.method === "POST" && url.pathname === "/v1/payers") {
        const { address, country } = await req.json() as { address?: string; country?: string };
        if (!isStellar(address)) return fail(400, "invalid_address", "address must be a Stellar G… account", origin);
        const p = await ensurePayer(env, address, country);
        return json({ payer: address, markets: p.markets }, 200, origin);
      }

      if (req.method === "POST" && url.pathname === "/v1/quotes") {
        const { address, qr, amount, country } = await req.json() as { address?: string; qr?: string; amount?: number; country?: string };
        if (!isStellar(address)) return fail(400, "invalid_address", "address must be a Stellar G… account", origin);
        if (!qr) return fail(400, "qr_required", "qr must be the raw string decoded from the local QR code", origin);
        const p = await ensurePayer(env, address, country);
        const body: Record<string, unknown> = { qrString: qr, chainId: STELLAR_CHAIN_ID, settlementCurrency: "USDC", userId: p.userId, fromAddress: address };
        const amt = amount ?? emvAmount(qr);
        if (!amt) return fail(400, "amount_required", "This QR has no amount: send `amount` in the local currency", origin);
        body.amount = amt;
        if (country) body.country = country;
        const q = await gaian<{ data: any }>(env, "POST", "/api/v2/quote", body);
        const d = q.data;
        return json({
          quoteId: d.quoteId, expiresAt: d.expiresAt,
          pay: { amount: d.fiatAmount, currency: d.fiatCurrency, to: d.qrInfo?.beneficiaryName ?? null, country: d.qrInfo?.country, provider: d.qrInfo?.qrProvider },
          cost: { usdc: d.settlementAmount, rate: d.exchangeRate, feeUsd: Math.max(Number(d.protocolFeeUsd ?? 0), Number(d.minimumFeeUsd ?? 0)) },
        }, 200, origin);
      }

      if (req.method === "POST" && url.pathname === "/v1/payments") {
        const { quoteId } = await req.json() as { quoteId?: string };
        if (!quoteId) return fail(400, "quote_required", "Create a quote first (POST /v1/quotes); quotes live 120 s", origin);
        const o = await gaian<{ data: any }>(env, "POST", "/api/v2/orders", { quoteId });
        const d = o.data;
        await env.SUNNY.put(`pay:${d.orderId}`, JSON.stringify({ by: who.id, at: Date.now() }), { expirationTtl: 60 * 60 * 24 * 30 });
        return json({
          paymentId: d.orderId, status: STATUS[d.status] ?? d.statusLabel, expiresAt: d.expiresAt,
          // Unsigned Stellar transaction (base64 XDR): USDC to Gaian's deposit address with the order memo.
          // The payer signs it with their own wallet and submits it; Sunny never sees a secret key.
          transaction: d.encodedTransaction, memo: d.memo, depositAddress: d.depositAddress, usdc: d.settlementAmount,
        }, 201, origin);
      }

      const m = url.pathname.match(/^\/v1\/payments\/([\w-]+)(\/confirm)?$/);
      if (m && req.method === "POST" && m[2]) {
        const { txHash } = await req.json() as { txHash?: string };
        if (!txHash) return fail(400, "tx_required", "Send the Stellar transaction hash", origin);
        const v = await gaian<{ data: any }>(env, "POST", `/api/v2/orders/${m[1]}/verify`, { transactionHash: txHash });
        return json({ paymentId: m[1], verification: ["pending", "verified", "failed"][v.data.status] ?? v.data.statusLabel, message: v.data.message, reason: v.data.reasonCode ?? null }, 200, origin);
      }
      if (m && req.method === "GET" && !m[2]) {
        const s = await gaian<{ data: any }>(env, "GET", `/api/v2/orders/${m[1]}`);
        return json({ paymentId: m[1], status: STATUS[s.data.status] ?? s.data.statusLabel, final: [10, 20, 21, 22].includes(s.data.status), raw: { status: s.data.status, label: s.data.statusLabel } }, 200, origin);
      }

      return fail(404, "not_found", "See /docs", origin);
    } catch (e: any) {
      const g = e?.body?.error ?? e?.body;
      return fail(e?.status && e.status < 500 ? e.status : 502, g?.code ?? "upstream_error", g?.message ?? String(e?.message ?? e), origin);
    }
  },
};
