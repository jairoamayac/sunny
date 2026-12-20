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
  pix: { label: "PIX · R$25", qr: "00020126380014br.gov.bcb.pix0116test@example.com520400005303986540525.005802BR5913FULANO DE TAL6009SAO PAULO62070503***6304EC18" },
  vietqr: { label: "VietQR · 250k₫", qr: "00020101021238600010A00000072701300006970407011697040000000000180208QRIBFTTA53037045802VN63047A5B" },
};
