/**
 * @sunny/sdk — pay any local QR (PIX, VietQR, QR Ph…) with USDC on Stellar.
 *
 *   const sunny = new Sunny({ apiKey: "sk_test_…" });
 *   const receipt = await sunny.payQr({ address, qr, sign });   // sign = your wallet's signer
 *
 * Non-custodial: `sign` receives an unsigned Stellar transaction (base64 XDR) and returns it signed.
 * Sunny never sees a secret key.
 */
export type Network = "testnet" | "mainnet";
export interface SunnyOptions { apiKey: string; baseUrl?: string; fetch?: typeof fetch }

export interface Quote {
  quoteId: string; expiresAt: string;
  pay: { amount: number; currency: string; to: string | null; country: string; provider: string };
  cost: { usdc: string; rate: string; feeUsd: number };
}
export interface Payment { paymentId: string; status: string; expiresAt: string; transaction: string; memo: string; depositAddress: string; usdc: string }
export interface Receipt { paymentId: string; txHash: string; status: string; quote: Quote }

/** Signs a base64 XDR transaction and returns the signed base64 XDR. */
export type Signer = (xdr: string) => Promise<string>;
/** Submits a signed base64 XDR and returns the transaction hash (defaults to Horizon testnet). */
export type Submitter = (signedXdr: string) => Promise<string>;

export class SunnyError extends Error {
  constructor(public code: string, message: string, public status: number) { super(message); }
}

const HORIZON = { testnet: "https://horizon-testnet.stellar.org", mainnet: "https://horizon.stellar.org" };

export class Sunny {
  private base: string; private f: typeof fetch;
  constructor(private opts: SunnyOptions) {
    this.base = (opts.baseUrl ?? "https://sunny-api.jairoamayac.workers.dev").replace(/\/$/, "");
    this.f = opts.fetch ?? fetch.bind(globalThis);
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const r = await this.f(this.base + path, {
      method,
      headers: { "content-type": "application/json", authorization: `Bearer ${this.opts.apiKey}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = (await r.json()) as any;
    if (!r.ok) throw new SunnyError(j?.error?.code ?? "error", j?.error?.message ?? `HTTP ${r.status}`, r.status);
    return j as T;
  }

  /** Create a sandbox key (no auth needed). */
  static async sandboxKey(name: string, baseUrl = "https://sunny-api.jairoamayac.workers.dev"): Promise<string> {
    const r = await fetch(`${baseUrl}/v1/sandbox/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
    const j = (await r.json()) as any;
    if (!j.apiKey) throw new SunnyError(j?.error?.code ?? "error", j?.error?.message ?? "could not create key", r.status);
    return j.apiKey;
  }

  rates() { return this.call<{ rates: { country: string; currency: string; perUsdc: number }[] }>("GET", "/v1/rates"); }
  registerPayer(address: string, country?: string) { return this.call<{ payer: string; markets: Record<string, string> }>("POST", "/v1/payers", { address, country }); }
  quote(p: { address: string; qr: string; amount?: number; country?: string }) { return this.call<Quote>("POST", "/v1/quotes", p); }
  createPayment(quoteId: string) { return this.call<Payment>("POST", "/v1/payments", { quoteId }); }
  confirm(paymentId: string, txHash: string) { return this.call<{ verification: "pending" | "verified" | "failed"; message: string }>("POST", `/v1/payments/${paymentId}/confirm`, { txHash }); }
  status(paymentId: string) { return this.call<{ status: string; final: boolean }>("GET", `/v1/payments/${paymentId}`); }

  /** Poll until the payment reaches a final state (completed, failed, cancelled, expired). */
  async waitFor(paymentId: string, { intervalMs = 2500, timeoutMs = 120_000 } = {}) {
    const end = Date.now() + timeoutMs;
    for (;;) {
      const s = await this.status(paymentId);
      if (s.final || Date.now() > end) return s;
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }

  /** The whole flow: quote → payment → sign (your wallet) → submit → confirm → wait. */
  async payQr(p: { address: string; qr: string; amount?: number; country?: string; sign: Signer; submit?: Submitter; network?: Network; onQuote?: (q: Quote) => void | Promise<void> }): Promise<Receipt> {
    const quote = await this.quote(p);
    await p.onQuote?.(quote);
    const pay = await this.createPayment(quote.quoteId);
    const signed = await p.sign(pay.transaction);
    const txHash = await (p.submit ?? horizonSubmit(p.network ?? "testnet"))(signed);
    for (let i = 0; i < 10; i++) {
      const v = await this.confirm(pay.paymentId, txHash);
      if (v.verification === "failed") throw new SunnyError("verification_failed", v.message, 400);
      if (v.verification === "verified") break;
      await new Promise((r) => setTimeout(r, 2500));
    }
    const s = await this.waitFor(pay.paymentId);
    return { paymentId: pay.paymentId, txHash, status: s.status, quote };
  }
}

/** Default submitter: POST /transactions on Horizon. */
export const horizonSubmit = (network: Network): Submitter => async (xdr) => {
  const r = await fetch(`${HORIZON[network]}/transactions`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: `tx=${encodeURIComponent(xdr)}` });
  const j = (await r.json()) as any;
  if (!r.ok) throw new SunnyError("submit_failed", JSON.stringify(j?.extras?.result_codes ?? j?.title ?? r.status), r.status);
  return j.hash as string;
};
