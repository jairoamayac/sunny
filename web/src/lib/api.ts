/** Thin client for the Sunny API (same endpoints integrators use; see api/src/docs.ts). */
export const SUNNY_API = (import.meta.env.VITE_SUNNY_API as string | undefined) ?? "https://sunny-api.jairoamayac.workers.dev";

export type Quote = {
  quoteId: string; expiresAt: string;
  pay: { amount: number; currency: string; to: string | null; country: string; provider: string };
  cost: { usdc: string; rate: string; feeUsd: number };
};
export type Payment = { paymentId: string; status: string; expiresAt: string; transaction: string; memo: string; depositAddress: string; usdc: string };

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(SUNNY_API + path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message ?? `Sunny API ${r.status}`);
  return j as T;
}

export const sunnyApi = {
  rates: () => call<{ rates: { country: string; currency: string; perUsdc: number }[] }>("GET", "/v1/rates"),
  quote: (b: { address: string; qr: string; amount?: number; country?: string }) => call<Quote>("POST", "/v1/quotes", b),
  pay: (quoteId: string) => call<Payment>("POST", "/v1/payments", { quoteId }),
  confirm: (id: string, txHash: string) => call<{ verification: string; message: string }>("POST", `/v1/payments/${id}/confirm`, { txHash }),
  status: (id: string) => call<{ status: string; final: boolean }>("GET", `/v1/payments/${id}`),
};

/** Gaian's sandbox sample codes (developer.gaian.network). */
export const SAMPLE_QR = {
  pix: { label: "PIX · R$25", amount: undefined as number | undefined, qr: "00020126380014br.gov.bcb.pix0116test@example.com520400005303986540525.005802BR5913FULANO DE TAL6009SAO PAULO62070503***6304EC18" },
  vietqr: { label: "VietQR · 250k₫", amount: 250000, qr: "00020101021238600010A00000072701300006970407011697040000000000180208QRIBFTTA53037045802VN63047A5B" },
};

/** Reads the EMV merchant QR: tag 54 = amount, tag 53 = ISO-4217 numeric currency. */
const ISO: Record<string, string> = { "986": "BRL", "704": "VND", "608": "PHP", "032": "ARS", "604": "PEN", "170": "COP", "764": "THB", "360": "IDR", "068": "BOB", "484": "MXN" };
export function readEmv(qr: string): { amount?: number; currency?: string } {
  const out: { amount?: number; currency?: string } = {};
  for (let i = 0; i + 4 <= qr.length; ) {
    const tag = qr.slice(i, i + 2), len = Number(qr.slice(i + 2, i + 4));
    if (!Number.isFinite(len)) break;
    const val = qr.slice(i + 4, i + 4 + len);
    if (tag === "54") out.amount = Number(val) || undefined;
    if (tag === "53") out.currency = ISO[val];
    i += 4 + len;
  }
  return out;
}
