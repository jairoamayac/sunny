import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useI18n, locale } from "@/lib/i18n";
import { useWallet } from "@/lib/wallet";
import { usdcBalance, getTestUsdc } from "@/lib/usdc";
import { activity, FLAG, type Activity } from "@/lib/activity";
import { EXPLORER } from "@/lib/stellar";
import { Skeleton } from "@/components/ui/skeleton";
import { IconPay, IconDollar, IconRefresh } from "@/brand/icons";
import { Screen, Card } from "./kit";
import { useRates } from "./dev";
import type { Tab } from "./App";

const T = {
  en: { hi: "Your dollars", sub: "USDC on Stellar · testnet", pay: "Pay a QR", get: "Get test USDC", getting: "Getting…", dev: "Build", worth: "Worth today", recent: "Recent payments", none: "No payments yet. Try a sample PIX on the Pay tab: it settles for real on Gaian's sandbox.", how: "How a payment works", steps: ["Scan any local QR", "Sunny quotes it in USDC (price held 2 min)", "Your wallet signs; Gaian pays the merchant in local money"] },
  es: { hi: "Tus dólares", sub: "USDC en Stellar · testnet", pay: "Pagar un QR", get: "Pedir USDC de prueba", getting: "Pidiendo…", dev: "Construir", worth: "Equivale hoy a", recent: "Pagos recientes", none: "Aún no hay pagos. Prueba un PIX de ejemplo en Pagar: se liquida de verdad en el sandbox de Gaian.", how: "Cómo funciona un pago", steps: ["Escanea cualquier QR local", "Sunny lo cotiza en USDC (precio fijo 2 min)", "Tu wallet firma; Gaian le paga al comercio en moneda local"] },
  pt: { hi: "Seus dólares", sub: "USDC na Stellar · testnet", pay: "Pagar um QR", get: "Pegar USDC de teste", getting: "Pegando…", dev: "Construir", worth: "Vale hoje", recent: "Pagamentos recentes", none: "Nenhum pagamento ainda. Teste um PIX de exemplo em Pagar: ele liquida de verdade no sandbox da Gaian.", how: "Como funciona um pagamento", steps: ["Escaneie qualquer QR local", "A Sunny cota em USDC (preço fixo por 2 min)", "Sua carteira assina; a Gaian paga o lojista em moeda local"] },
} as const;

export function Home({ go }: { go: (t: Tab) => void }) {
  const { lang } = useI18n();
  const c = T[lang as keyof typeof T] ?? T.en;
  const w = useWallet();
  const rates = useRates();
  const [bal, setBal] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<Activity[]>(activity);
  const refresh = () => { if (w.address) usdcBalance(w.address).then(setBal); };
  useEffect(refresh, [w.address]);
  useEffect(() => { const f = () => setList(activity()); addEventListener("sunny:activity", f); return () => removeEventListener("sunny:activity", f); }, []);
  const L = locale(lang as "es");

  async function topUp() {
    if (!w.address || !w.sign) return;
    setBusy(true);
    try { await getTestUsdc(w.address, w.sign); refresh(); toast.success("+ USDC"); }
    catch (e) { toast.error(String((e as Error).message ?? e)); } finally { setBusy(false); }
  }

  return (
    <Screen>
      <div className="relative overflow-hidden rounded-[28px] p-5 text-hero-ink shadow-[var(--shadow-hero)]" style={{ background: "linear-gradient(150deg, var(--hero-from), var(--hero-to))" }}>
        <div className="absolute -right-10 -top-14 size-48 rounded-full bg-sats/40 blur-3xl" />
        <div className="absolute right-5 top-5 size-14 rounded-full bg-sats shadow-[0_0_40px_rgba(255,200,61,.6)]" aria-hidden />
        <div className="relative">
          <p className="text-[14px] opacity-80">{c.hi}</p>
          {bal === null ? <Skeleton className="h-12 w-40 bg-white/10 mt-1" /> : (
            <p className="num text-[42px] leading-[1.05] mt-1">${bal.toLocaleString(L, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          )}
          <div className="flex items-center gap-2 mt-1">
            <p className="text-[12px] opacity-60 font-mono">{c.sub}</p>
            <button onClick={refresh} aria-label="refresh" className="opacity-60 hover:opacity-100"><IconRefresh size={14} /></button>
          </div>
          {!!rates.length && !!bal && (
            <div className="mt-4">
              <p className="text-[11px] uppercase tracking-[0.14em] opacity-60 mb-1.5">{c.worth}</p>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
                {rates.slice(0, 5).map((r) => (
                  <span key={r.country} className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[12px]">
                    {FLAG[r.country]} <span className="num">{(bal * r.perUsdc).toLocaleString(L, { maximumFractionDigits: 0 })}</span> {r.currency}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => go("pay")} className="h-[92px] rounded-[24px] bg-sats text-ink p-4 text-left shadow-[0_4px_0_var(--sats-edge)] active:translate-y-[2px] active:shadow-none flex flex-col justify-between">
          <IconPay size={24} /><span className="font-semibold text-[16px]">{c.pay}</span>
        </button>
        <button onClick={topUp} disabled={busy || !w.sign} className="h-[92px] rounded-[24px] bg-card shadow-[var(--shadow-soft)] p-4 text-left flex flex-col justify-between disabled:opacity-60">
          <IconDollar size={24} className="text-dolar" /><span className="font-semibold text-[15px] leading-tight">{busy ? c.getting : c.get}</span>
        </button>
      </div>

      <div className="space-y-2">
        <h2 className="text-[19px] font-semibold tracking-tight">{c.recent}</h2>
        {!list.length ? <Card><p className="text-[14px] text-ink-soft">{c.none}</p></Card> : (
          <Card className="!p-2">
            {list.map((a) => (
              <a key={a.id} href={`${EXPLORER}/tx/${a.tx}`} target="_blank" className="flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-paper-2">
                <span className="size-10 rounded-full bg-paper-2 grid place-items-center text-[20px]">{FLAG[a.country] ?? "🏳️"}</span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-[15px]">{a.amount.toLocaleString(L)} {a.currency}</span>
                  <span className="block text-[12px] text-ink-soft">{new Date(a.at).toLocaleString(L, { dateStyle: "short", timeStyle: "short" })} · {a.status}</span>
                </span>
                <span className="num text-[15px]">−${a.usdc.toFixed(2)}</span>
              </a>
            ))}
          </Card>
        )}
      </div>

      <Card tone="ink" className="!p-5">
        <p className="font-semibold mb-3">{c.how}</p>
        <ol className="space-y-2.5">
          {c.steps.map((s, i) => (
            <li key={i} className="flex gap-3 text-[14px]"><span className="size-6 shrink-0 rounded-full bg-sats text-ink grid place-items-center text-[12px] font-bold">{i + 1}</span><span className="opacity-90">{s}</span></li>
          ))}
        </ol>
      </Card>
    </Screen>
  );
}
