import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SUNNY_API, sunnyApi } from "@/lib/api";
import { FLAG } from "@/lib/activity";
import { IconCopy } from "@/brand/icons";
import { cn } from "@/lib/utils";

/** Every public link in one place, so the app, the landing and the footer agree. */
export const LINKS = {
  app: "https://sunny.jairoamayac.workers.dev",
  docs: "https://sunny-api.jairoamayac.workers.dev/docs",
  api: "https://sunny-api.jairoamayac.workers.dev",
  github: "https://github.com/jairoamayac/sunny",
  sdk: "https://github.com/jairoamayac/sunny/tree/main/sdk",
  example: "https://github.com/jairoamayac/sunny/blob/main/examples/pay-pix-sandbox.mjs",
  gaian: "https://developer.gaian.network",
  fystack: "https://docs.fystack.io",
  stellar: "https://stellar.org",
  mcp: "https://github.com/jairoamayac/sunny/tree/main/mcp",
  vault: "https://stellar.expert/explorer/testnet/contract/CCQT4COZ6OEVGWDKXB4VJBHIKQAKGLQYMUAGWR4QDXIW3KB7Y7TSUECS",
  treasury: "https://stellar.expert/explorer/testnet/account/GBFOG2T6BYQIN2MDU5BGF7FN5GEFHEVWIGWLCFS5UB4CUQJF4PVC26LY",
};

/** Real testnet payments made end to end through Gaian's sandbox. */
export const PROOFS = [
  { label: "Sunny API · PIX R$25", tx: "89f37e6ac4c93fa37909f50deda05da55e818e1a3fa3e1056de8839c736f5c30" },
  { label: "@sunny/sdk · PIX R$25", tx: "1fc94fd860936c0ffdc2de8cb460382d32c072d76f9779724283e8854c9207c7" },
  { label: "Web app · PIX R$25", tx: "b5033f86f43b7f33864102c02f7268e73f355494eed898150140aeea3bbc263f" },
];

export const SNIPPETS = {
  sdk: `import { Sunny } from "@sunny/sdk";

const sunny = new Sunny({ apiKey: "sk_test_…" });

const receipt = await sunny.payQr({
  address: user.stellarAddress,
  qr: scannedCode,              // PIX, VietQR, QR Ph…
  sign: (xdr) => wallet.sign(xdr),
});

receipt.status   // "completed"`,
  curl: `# 1 · quote the QR (price held 120 s)
curl -X POST $SUNNY/v1/quotes -H "Authorization: Bearer $KEY" \\
  -d '{"address":"G…","qr":"000201…"}'

# 2 · get the unsigned Stellar tx, sign it, submit it
curl -X POST $SUNNY/v1/payments -d '{"quoteId":"…"}'

# 3 · confirm and poll
curl -X POST $SUNNY/v1/payments/$ID/confirm -d '{"txHash":"…"}'
curl $SUNNY/v1/payments/$ID`,
};

export function useVault() {
  const [v, setV] = useState<{ apr: number; tvl: number; util: number } | null>(null);
  useEffect(() => {
    fetch("https://sunny-relayer.jairoamayac.workers.dev/vault").then((r) => r.json())
      .then((j) => setV({ apr: (j.aprBps || j.source.supplyApr * 1e4) / 100, tvl: j.totalAssets, util: j.source.utilization * 100 })).catch(() => {});
  }, []);
  return v;
}

export const MCP_CHAT = [
  ["you", "Pay this PIX for the office coffee: 000201…6304EC18"],
  ["tool", "quote_qr → R$25.00 to FULANO DE TAL · 4.79 USDC"],
  ["agent", "That's R$25 (4.79 USDC) via PIX. Under your $50 limit. Pay it?"],
  ["you", "Yes"],
  ["tool", "pay_qr → 3.80 USDC pulled from savings · signed · completed ✓"],
  ["agent", "Paid. Merchant received R$25 by PIX. Proof on Stellar ↗"],
] as const;

export function useRates() {
  const [rates, setRates] = useState<{ country: string; currency: string; perUsdc: number }[]>([]);
  useEffect(() => { sunnyApi.rates().then((r) => setRates(r.rates)).catch(() => {}); }, []);
  return rates;
}

export function RateChip({ r, dark }: { r: { country: string; currency: string; perUsdc: number }; dark?: boolean }) {
  return (
    <span className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[13px] whitespace-nowrap", dark ? "bg-white/8 ring-1 ring-white/10 text-paper" : "bg-card shadow-[var(--shadow-soft)]")}>
      {FLAG[r.country] ?? "🏳️"} <b>{r.currency}</b> <span className="num">{r.perUsdc.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
      <span className="opacity-60"> / USDC</span>
    </span>
  );
}

/** Creates a real sandbox key on the live API. */
export function SandboxKey({ label, note, dark }: { label: string; note: string; dark?: boolean }) {
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function make() {
    setBusy(true);
    try {
      const r = await fetch(`${SUNNY_API}/v1/sandbox/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "web" }) });
      const j = await r.json();
      if (j.apiKey) setKey(j.apiKey); else toast.error(j?.error?.message ?? "error");
    } finally { setBusy(false); }
  }
  if (key) return (
    <div className={cn("rounded-2xl p-4", dark ? "bg-white/8 ring-1 ring-sats/40" : "bg-sats-tint")}>
      <div className="flex items-center gap-2 font-mono text-[13px]"><span className="truncate">{key}</span>
        <button aria-label="copy" onClick={() => { navigator.clipboard.writeText(key); toast.success("✓"); }}><IconCopy size={16} /></button></div>
      <p className="text-[12px] opacity-70 mt-1">{note}</p>
    </div>
  );
  return (
    <button onClick={make} disabled={busy} className="h-12 px-6 rounded-full bg-sats text-ink font-semibold shadow-[0_4px_0_var(--sats-edge)] active:translate-y-[2px] active:shadow-none inline-flex items-center gap-2 disabled:opacity-60">
      {busy ? "…" : label} <span aria-hidden>→</span>
    </button>
  );
}

export function Code({ children, className }: { children: string; className?: string }) {
  return <pre className={cn("rounded-2xl bg-[#060b16] text-[#e8ecf5] p-5 text-[12.5px] leading-[1.65] overflow-auto font-mono ring-1 ring-white/10", className)}><code>{children}</code></pre>;
}
