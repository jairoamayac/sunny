import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { SUNNY_API, sunnyApi } from "@/lib/api";
import { Wordmark } from "@/brand/Logo";
import { IconArrow, IconCopy } from "@/brand/icons";

const FLAG: Record<string, string> = { BR: "🇧🇷", VN: "🇻🇳", PH: "🇵🇭", AR: "🇦🇷", PE: "🇵🇪", CO: "🇨🇴", TH: "🇹🇭", ID: "🇮🇩", BO: "🇧🇴" };

const T = {
  en: { kicker: "API · SANDBOX · STELLAR", h1a: "Pay any local QR", h1b: "with dollars on Stellar.", lead: "One API to settle PIX, VietQR, QR Ph and more from a USDC wallet. Non-custodial: your users sign, Sunny never holds funds or keys.", key: "Get a sandbox key", keyNote: "Shown once. Use it as Authorization: Bearer …", docs: "API docs", code: "Source", live: "Live corridors", try: "Try it on the phone →", calls: "Three calls to a paid QR" },
  es: { kicker: "API · SANDBOX · STELLAR", h1a: "Paga cualquier QR local", h1b: "con dólares en Stellar.", lead: "Una API para liquidar PIX, VietQR, QR Ph y más desde una wallet con USDC. Sin custodia: tus usuarios firman, Sunny nunca guarda fondos ni llaves.", key: "Crear llave de sandbox", keyNote: "Se muestra una vez. Úsala como Authorization: Bearer …", docs: "Docs de la API", code: "Código", live: "Corredores en vivo", try: "Pruébalo en el teléfono →", calls: "Tres llamadas hasta un QR pagado" },
  pt: { kicker: "API · SANDBOX · STELLAR", h1a: "Pague qualquer QR local", h1b: "com dólares na Stellar.", lead: "Uma API para liquidar PIX, VietQR, QR Ph e mais a partir de uma carteira em USDC. Sem custódia: seus usuários assinam, a Sunny nunca guarda fundos nem chaves.", key: "Criar chave de sandbox", keyNote: "Mostrada uma vez. Use como Authorization: Bearer …", docs: "Docs da API", code: "Código", live: "Corredores ao vivo", try: "Teste no celular →", calls: "Três chamadas até um QR pago" },
} as const;

const SNIPPET = `import { Sunny } from "@sunny/sdk";

const sunny = new Sunny({ apiKey: "sk_test_…" });

// quote → unsigned Stellar tx → your wallet signs → confirm
const receipt = await sunny.payQr({
  address: user.stellarAddress,
  qr: scannedPixCode,          // PIX, VietQR, QR Ph…
  sign: (xdr) => wallet.sign(xdr),
});

receipt.quote.pay   // { amount: 25, currency: "BRL" }
receipt.status      // "completed"`;

/** Desktop-only: the developer story next to the live phone app. */
export function DevPanel() {
  const { lang } = useI18n();
  const c = T[lang as keyof typeof T] ?? T.en;
  const [rates, setRates] = useState<{ country: string; currency: string; perUsdc: number }[]>([]);
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => { sunnyApi.rates().then((r) => setRates(r.rates)).catch(() => {}); }, []);

  async function newKey() {
    const r = await fetch(`${SUNNY_API}/v1/sandbox/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "web-panel" }) });
    const j = await r.json();
    if (j.apiKey) setKey(j.apiKey); else toast.error(j?.error?.message ?? "error");
  }

  return (
    <section className="hidden lg:flex flex-col justify-center gap-7 px-14 xl:px-20 py-12 max-w-[720px]">
      <Wordmark />
      <div>
        <p className="font-mono text-[12px] tracking-[0.2em] text-sats-edge font-semibold">{c.kicker}</p>
        <h1 className="mt-3 text-[54px] xl:text-[62px] font-extrabold leading-[1.02] tracking-[-0.035em]">{c.h1a}<br /><span className="text-ink-soft">{c.h1b}</span></h1>
        <p className="mt-5 text-[18px] text-ink-soft max-w-[560px]">{c.lead}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button onClick={newKey} className="h-12 px-6 rounded-full bg-sats text-ink font-semibold shadow-[0_4px_0_var(--sats-edge)] active:translate-y-[2px] active:shadow-none inline-flex items-center gap-2">{c.key} <IconArrow size={18} /></button>
        <a href={SUNNY_API} target="_blank" className="h-12 px-6 rounded-full border-2 border-ink font-semibold inline-flex items-center">{c.docs}</a>
        <a href="https://github.com/jairoamayac/sunny" target="_blank" className="h-12 px-6 rounded-full font-semibold inline-flex items-center text-ink-soft hover:text-ink">{c.code} ↗</a>
      </div>
      {key && (
        <div className="rounded-2xl bg-sats-tint p-4">
          <div className="flex items-center gap-2 font-mono text-[14px]"><span className="truncate">{key}</span>
            <button onClick={() => { navigator.clipboard.writeText(key); toast.success("✓"); }}><IconCopy size={16} /></button></div>
          <p className="text-[12px] text-ink-soft mt-1">{c.keyNote}</p>
        </div>
      )}

      <div>
        <p className="text-[13px] font-semibold text-ink-soft mb-2">{c.calls}</p>
        <pre className="rounded-2xl bg-ink text-[#e8ecf5] p-5 text-[12.5px] leading-[1.6] overflow-auto font-mono shadow-[0_20px_50px_rgba(11,18,32,.18)]"><code>{SNIPPET}</code></pre>
      </div>

      {!!rates.length && (
        <div>
          <p className="text-[13px] font-semibold text-ink-soft mb-2">{c.live}</p>
          <div className="flex flex-wrap gap-2">
            {rates.map((r) => (
              <span key={r.country} className="rounded-full bg-card shadow-[var(--shadow-soft)] px-3 py-1.5 text-[13px]">
                {FLAG[r.country] ?? "🏳️"} <b>{r.currency}</b> <span className="num">{r.perUsdc.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span><span className="text-ink-soft">/USDC</span>
              </span>
            ))}
          </div>
        </div>
      )}
      <p className="text-[13px] text-ink-soft">{c.try}</p>
    </section>
  );
}
