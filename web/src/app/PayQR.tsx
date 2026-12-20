import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import * as S from "@stellar/stellar-sdk";
import { Button } from "@/components/ui/button";
import { useI18n, locale } from "@/lib/i18n";
import { useWallet } from "@/lib/wallet";
import { sunnyApi, SAMPLE_QR, readEmv, type Quote, type Payment } from "@/lib/api";
import { usdcBalance, getTestUsdc } from "@/lib/usdc";
import { ClayShop, IconArrow, IconCheck } from "@/brand/icons";
import { Card, Screen, Title } from "./kit";
import { cn } from "@/lib/utils";
import { record } from "@/lib/activity";

const C = {
  en: { needAmount: "This QR has no amount. How much to pay?", amountLabel: "Amount", title: "Pay any QR", sub: "PIX, VietQR, QR Ph, Peru, Argentina, Colombia: paid in local currency from your dollars.", scan: "Scan", paste: "Paste the QR code text", samples: "Try a sample", quote: "See the price", pay: "Pay", balance: "Your dollars", get: "Get test USDC", getting: "Getting test USDC…", costs: "costs you", rate: "rate", fee: "fee", to: "to", expires: "Price held for", sign: "Signing in your wallet…", sent: "Sent on Stellar", status: "Status", done: "Paid", again: "Pay another", proof: "Proof on Stellar", connect: "Start the demo or connect a wallet first", low: "Not enough USDC for this payment", noCam: "Camera scanning isn't supported in this browser: paste the code instead" },
  es: { needAmount: "Este QR no trae monto. ¿Cuánto vas a pagar?", amountLabel: "Monto", title: "Paga cualquier QR", sub: "PIX, VietQR, QR Ph, Perú, Argentina, Colombia: pagas en moneda local desde tus dólares.", scan: "Escanear", paste: "Pega el texto del QR", samples: "Prueba un ejemplo", quote: "Ver el precio", pay: "Pagar", balance: "Tus dólares", get: "Pedir USDC de prueba", getting: "Pidiendo USDC de prueba…", costs: "te cuesta", rate: "tasa", fee: "comisión", to: "a", expires: "Precio fijo por", sign: "Firmando en tu wallet…", sent: "Enviado en Stellar", status: "Estado", done: "Pagado", again: "Pagar otro", proof: "Prueba en Stellar", connect: "Empieza la demo o conecta una wallet primero", low: "No tienes suficiente USDC para este pago", noCam: "Este navegador no permite escanear con la cámara: pega el código" },
  pt: { needAmount: "Este QR não tem valor. Quanto vai pagar?", amountLabel: "Valor", title: "Pague qualquer QR", sub: "PIX, VietQR, QR Ph, Peru, Argentina, Colômbia: em moeda local, direto dos seus dólares.", scan: "Escanear", paste: "Cole o texto do QR", samples: "Teste um exemplo", quote: "Ver o preço", pay: "Pagar", balance: "Seus dólares", get: "Pegar USDC de teste", getting: "Pegando USDC de teste…", costs: "custa", rate: "taxa", fee: "tarifa", to: "para", expires: "Preço fixo por", sign: "Assinando na sua carteira…", sent: "Enviado na Stellar", status: "Status", done: "Pago", again: "Pagar outro", proof: "Prova na Stellar", connect: "Comece a demo ou conecte uma carteira", low: "USDC insuficiente para este pagamento", noCam: "Este navegador não escaneia pela câmera: cole o código" },
} as const;

type Phase = "input" | "quoted" | "paying" | "tracking";

export function PayQR() {
  const { lang } = useI18n();
  const c = C[lang as keyof typeof C] ?? C.en;
  const L = locale(lang);
  const w = useWallet();
  const [qr, setQr] = useState(new URLSearchParams(location.search).get("qr") ?? "");
  const [phase, setPhase] = useState<Phase>("input");
  const [busy, setBusy] = useState(false);
  const [bal, setBal] = useState<number | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [pay, setPay] = useState<Payment | null>(null);
  const [tx, setTx] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");
  const [left, setLeft] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [amount, setAmount] = useState("");
  const emv = readEmv(qr.trim());
  const needsAmount = qr.trim().length > 20 && !emv.amount;

  const refresh = () => w.address && usdcBalance(w.address).then(setBal);
  useEffect(() => { refresh(); }, [w.address]); // eslint-disable-line react-hooks/exhaustive-deps

  // countdown on the held price
  useEffect(() => {
    if (!quote || phase !== "quoted") return;
    const t = setInterval(() => setLeft(Math.max(0, Math.round((Date.parse(quote.expiresAt) - Date.now()) / 1000))), 500);
    return () => clearInterval(t);
  }, [quote, phase]);

  const money = (n: number, cur: string) => n.toLocaleString(L, { style: "currency", currency: cur, maximumFractionDigits: 2 });

  async function fund() {
    if (!w.address || !w.sign) return;
    setBusy(true);
    const id = toast.loading(c.getting);
    try { await getTestUsdc(w.address, w.sign); await refresh(); toast.success("USDC ✓", { id }); }
    catch (e) { toast.error(String((e as Error).message ?? e), { id }); }
    finally { setBusy(false); }
  }

  async function getQuote() {
    if (!w.address) return toast.error(c.connect);
    setBusy(true);
    try {
      const amt = needsAmount ? Number(amount.replace(/[^\d.]/g, "")) : undefined;
      if (needsAmount && !amt) { setBusy(false); return toast.error(c.needAmount); }
      const q = await sunnyApi.quote({ address: w.address, qr: qr.trim(), amount: amt });
      setLeft(Math.max(0, Math.round((Date.parse(q.expiresAt) - Date.now()) / 1000)));
      setQuote(q); setPhase("quoted");
    }
    catch (e) { toast.error(String((e as Error).message ?? e)); }
    finally { setBusy(false); }
  }

  async function confirm() {
    if (!quote || !w.address || !w.sign) return;
    if (bal !== null && bal < Number(quote.cost.usdc)) return toast.error(c.low);
    setBusy(true); setPhase("paying");
    try {
      const p = await sunnyApi.pay(quote.quoteId);
      setPay(p);
      // Non-custodial: the API hands back an unsigned Stellar transaction; the user's wallet signs it.
      const signed = await w.sign(S.TransactionBuilder.fromXDR(p.transaction, S.Networks.TESTNET) as S.Transaction);
      const res = await new S.Horizon.Server("https://horizon-testnet.stellar.org").submitTransaction(signed);
      setTx(res.hash); setPhase("tracking");
      for (let i = 0; i < 10; i++) { const v = await sunnyApi.confirm(p.paymentId, res.hash); if (v.verification !== "pending") break; await sleep(2500); }
      let last = "";
      for (let i = 0; i < 30; i++) { const s = await sunnyApi.status(p.paymentId); setStatus(s.status); last = s.status; if (s.final) break; await sleep(2500); }
      record({ id: p.paymentId, amount: quote.pay.amount, currency: quote.pay.currency, country: quote.pay.country, usdc: Number(quote.cost.usdc), tx: res.hash, status: last || "processing", at: Date.now() });
      refresh();
    } catch (e) { toast.error(String((e as Error).message ?? e)); setPhase("quoted"); }
    finally { setBusy(false); }
  }

  const reset = () => { setPhase("input"); setQuote(null); setPay(null); setTx(null); setStatus(""); setQr(""); setAmount(""); };

  return (
    <Screen>
      <Title art={<ClayShop size={92} />}>{c.title}</Title>
      <p className="text-ink-soft -mt-3 text-[14px]">{c.sub}</p>

      <Card className="flex items-center justify-between">
        <div><p className="text-[12px] text-ink-soft">{c.balance}</p><p className="num text-[26px]">{bal === null ? "—" : `${bal.toLocaleString(L, { maximumFractionDigits: 2 })} USDC`}</p></div>
        <Button variant="soft" size="sm" disabled={busy || !w.address} onClick={fund}>{c.get}</Button>
      </Card>

      {phase === "input" && (
        <Card className="space-y-3">
          <div className="flex gap-2">
            <textarea value={qr} onChange={(e) => setQr(e.target.value)} placeholder={c.paste} rows={3}
              className="flex-1 rounded-2xl bg-paper-2 p-3 font-mono text-[12px] outline-none focus:ring-2 ring-sats resize-none" />
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <Scanner c={c} onCode={(t) => { setQr(t); setScanning(false); }} active={scanning} setActive={setScanning} />
            <span className="text-[12px] text-ink-soft ml-1">{c.samples}:</span>
            {Object.entries(SAMPLE_QR).map(([k, v]) => (
              <button key={k} onClick={() => { setQr(v.qr); setAmount(v.amount ? String(v.amount) : ""); }} className="rounded-full bg-sats-tint px-3 py-1 text-[12px] font-semibold">{v.label}</button>
            ))}
          </div>
          {needsAmount && (
            <label className="block">
              <span className="text-[12px] text-ink-soft">{c.amountLabel}{emv.currency ? ` (${emv.currency})` : ""}</span>
              <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0"
                className="mt-1 w-full h-12 rounded-2xl bg-paper-2 px-4 num text-[20px] outline-none focus:ring-2 ring-sats" />
            </label>
          )}
          <Button size="lg" className="w-full" disabled={busy || !qr.trim() || (needsAmount && !amount)} onClick={getQuote}>{c.quote} <IconArrow /></Button>
        </Card>
      )}

      {quote && phase !== "input" && (
        <Card tone="ink" className="space-y-3">
          <p className="text-[13px] opacity-70">{c.pay} {c.to} <b className="opacity-100">{quote.pay.to ?? "—"}</b> · {quote.pay.provider?.toUpperCase()} · {quote.pay.country}</p>
          <p className="num text-[44px] leading-none">{money(quote.pay.amount, quote.pay.currency)}</p>
          <div className="grid grid-cols-3 gap-2 text-[12px]">
            <div className="rounded-2xl bg-white/10 p-2.5"><p className="opacity-60">{c.costs}</p><p className="num text-[18px] text-sats">{Number(quote.cost.usdc).toFixed(2)} USDC</p></div>
            <div className="rounded-2xl bg-white/10 p-2.5"><p className="opacity-60">{c.rate}</p><p className="num text-[18px]">{Number(quote.cost.rate).toLocaleString(L)}</p></div>
            <div className="rounded-2xl bg-white/10 p-2.5"><p className="opacity-60">{c.fee}</p><p className="num text-[18px]">${quote.cost.feeUsd.toFixed(2)}</p></div>
          </div>
          {phase === "quoted" && (
            <>
              <p className="text-[12px] opacity-60">{c.expires} {left}s</p>
              <Button size="lg" className="w-full" disabled={busy || left === 0} onClick={confirm}>{c.pay} {Number(quote.cost.usdc).toFixed(2)} USDC <IconArrow /></Button>
            </>
          )}
          {phase === "paying" && <p className="text-[14px] animate-pulse">{c.sign}</p>}
        </Card>
      )}

      {phase === "tracking" && pay && (
        <Card className="space-y-3">
          <Steps status={status} c={c} />
          {tx && <a className="block text-[13px] text-renglon underline" target="_blank" href={`https://stellar.expert/explorer/testnet/tx/${tx}`}>{c.proof} ↗ {tx.slice(0, 10)}…</a>}
          {status === "completed" && <Button variant="soft" className="w-full" onClick={reset}>{c.again}</Button>}
        </Card>
      )}
    </Screen>
  );
}

const ORDER = ["awaiting_payment", "payment_received", "queued", "processing", "completed"];
function Steps({ status, c }: { status: string; c: (typeof C)[keyof typeof C] }) {
  const i = Math.max(0, ORDER.indexOf(status));
  const done = status === "completed";
  return (
    <div className="space-y-2">
      <p className="font-semibold">{done ? `${c.done} ✓` : `${c.status}: ${status || "…"}`}</p>
      <div className="flex gap-1.5">{ORDER.map((s, k) => <i key={s} className={cn("h-1.5 flex-1 rounded-full", k <= i ? (done ? "bg-dolar" : "bg-sats") : "bg-paper-2")} />)}</div>
      {done && <div className="flex items-center gap-2 text-dolar font-semibold"><IconCheck />{c.sent}</div>}
    </div>
  );
}

/** Camera QR scanning with the native BarcodeDetector (Chrome/Android/desktop). */
function Scanner({ c, onCode, active, setActive }: { c: (typeof C)[keyof typeof C]; onCode: (t: string) => void; active: boolean; setActive: (b: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!active) return;
    let stop = false; let stream: MediaStream | null = null;
    (async () => {
      const BD = (window as unknown as { BarcodeDetector?: new (o: object) => { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
      if (!BD) { toast.error(c.noCam); setActive(false); return; }
      const det = new BD({ formats: ["qr_code"] });
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (video.current) { video.current.srcObject = stream; await video.current.play(); }
      while (!stop && video.current) {
        const r = await det.detect(video.current).catch(() => []);
        if (r[0]?.rawValue) { onCode(r[0].rawValue); break; }
        await sleep(300);
      }
    })().catch(() => { toast.error(c.noCam); setActive(false); });
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <button onClick={() => setActive(!active)} className="rounded-full bg-ink text-paper px-3 py-1 text-[12px] font-semibold">{c.scan}</button>
      {active && <video ref={video} className="w-full rounded-2xl bg-ink aspect-square object-cover" muted playsInline />}
    </>
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
