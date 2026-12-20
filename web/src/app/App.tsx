import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { useI18n, LANGS } from "@/lib/i18n";
import { useWallet } from "@/lib/wallet";
import { Wordmark } from "@/brand/Logo";
import { IconArrow, IconHome, IconPay, IconMore, IconMail, IconWallet, IconCode, ClayShop, ClayDollar, ClayShield } from "@/brand/icons";
import { cn } from "@/lib/utils";
import { Home } from "./Home";
import { PayQR } from "./PayQR";
import { Build } from "./Build";
import { More } from "./More";
import { Landing } from "./Landing";

export type Tab = "home" | "pay" | "build" | "more";
const q = new URLSearchParams(location.search);

function useDesktop() {
  const mq = "(min-width: 1024px)";
  const [d, setD] = useState(() => matchMedia(mq).matches);
  useEffect(() => { const m = matchMedia(mq); const f = () => setD(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return d;
}

export default function App() {
  const desktop = useDesktop();
  const app = <SunnyApp />;
  return (
    <>
      <Toaster />
      {desktop ? <Landing phone={<PhoneFrame>{app}</PhoneFrame>} /> : <div className="h-dvh flex flex-col bg-paper relative overflow-hidden">{app}</div>}
    </>
  );
}

/** The live app inside a phone, used by the desktop landing. */
export function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative shrink-0 flex flex-col w-[390px] h-[800px] max-h-[calc(100dvh-9rem)] min-h-[640px] bg-paper text-ink overflow-hidden rounded-[52px] border-[11px] border-[#05080f] shadow-[0_40px_120px_rgba(0,0,0,.55),0_0_0_1px_rgba(255,255,255,.08)]">
      <div className="absolute top-2.5 left-1/2 -translate-x-1/2 h-[26px] w-28 rounded-full bg-[#05080f] z-50" />
      {children}
    </div>
  );
}

function SunnyApp() {
  const w = useWallet();
  const [tab, setTab] = useState<Tab>(q.get("to") ? "pay" : "home");
  const [guest, setGuest] = useState(false);
  if (!w.address && !guest) return <Onboarding onGuest={() => setGuest(true)} />;
  return (
    <>
      <header className="shrink-0 flex items-center justify-between px-5 pt-[max(env(safe-area-inset-top),14px)] lg:pt-11 pb-2">
        <Wordmark />
        <span className="rounded-full bg-sats-tint text-sats-edge px-2.5 py-1 text-[11px] font-bold font-mono">TESTNET</span>
      </header>
      <main className="flex-1 overflow-y-auto overscroll-contain">
        {tab === "home" && <Home go={setTab} />}
        {tab === "pay" && <PayQR />}
        {tab === "build" && <Build />}
        {tab === "more" && <More />}
      </main>
      <BottomNav tab={tab} setTab={setTab} />
    </>
  );
}

const NAV = {
  en: { home: "Home", pay: "Pay", build: "Build", more: "More" },
  es: { home: "Inicio", pay: "Pagar", build: "Construir", more: "Más" },
  pt: { home: "Início", pay: "Pagar", build: "Construir", more: "Mais" },
} as const;

function BottomNav({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const { lang } = useI18n();
  const L = NAV[lang as keyof typeof NAV] ?? NAV.en;
  const items: [Tab, ReactNode][] = [["home", <IconHome />], ["pay", <IconPay />], ["build", <IconCode />], ["more", <IconMore />]];
  return (
    <nav className="absolute left-4 right-4 bottom-[max(env(safe-area-inset-bottom),16px)] z-40 h-[66px] rounded-full bg-nav text-nav-ink shadow-[var(--shadow-nav)] flex items-center px-1.5 gap-1">
      {items.map(([id, icon]) => {
        const on = id === tab;
        return (
          <button key={id} onClick={() => setTab(id)} aria-label={L[id]} aria-current={on ? "page" : undefined}
            className={cn("h-[52px] min-w-0 rounded-full flex items-center justify-center transition-all duration-300",
              on ? "flex-[1.8] gap-1.5 bg-sats text-ink font-semibold text-[14px] [&_svg]:size-[22px]"
                 : "flex-1 flex-col gap-0.5 opacity-75 hover:opacity-100 [&_svg]:size-[20px]")}>
            {icon}<span className={cn("truncate", !on && "text-[10px] font-medium leading-none")}>{L[id]}</span>
          </button>
        );
      })}
    </nav>
  );
}

const STORY = {
  en: { s: [["Hold dollars", "Your balance lives in USDC on Stellar. No bank, no borders."], ["Pay any local QR", "PIX, VietQR, QR Ph and more: the shop gets local money in seconds."], ["You hold the keys", "You sign every payment. Sunny never holds your money."]], start: "Try the live demo", sub: "No sign-up · a test wallet in this browser", email: "Email / Google", wallet: "I have a wallet", look: "Just look" },
  es: { s: [["Guarda dólares", "Tu saldo vive en USDC sobre Stellar. Sin banco, sin fronteras."], ["Paga cualquier QR local", "PIX, VietQR, QR Ph y más: el comercio recibe moneda local en segundos."], ["Tus llaves, tu dinero", "Tú firmas cada pago. Sunny nunca guarda tu dinero."]], start: "Probar la demo en vivo", sub: "Sin registro · una wallet de prueba en este navegador", email: "Email / Google", wallet: "Ya tengo wallet", look: "Solo mirar" },
  pt: { s: [["Guarde dólares", "Seu saldo vive em USDC na Stellar. Sem banco, sem fronteiras."], ["Pague qualquer QR local", "PIX, VietQR, QR Ph e mais: o lojista recebe moeda local em segundos."], ["Suas chaves, seu dinheiro", "Você assina cada pagamento. A Sunny nunca guarda seu dinheiro."]], start: "Testar a demo ao vivo", sub: "Sem cadastro · uma carteira de teste neste navegador", email: "Email / Google", wallet: "Já tenho carteira", look: "Só olhar" },
} as const;
const ART = [<ClayDollar key="d" size={150} />, <ClayShop key="s" size={150} />, <ClayShield key="g" size={140} />];

function Onboarding({ onGuest }: { onGuest: () => void }) {
  const { lang, setLang } = useI18n();
  const c = STORY[lang as keyof typeof STORY] ?? STORY.en;
  const w = useWallet();
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(() => setI((x) => (x + 1) % 3), 4200); return () => clearInterval(id); }, []);
  return (
    <div className="relative flex-1 flex flex-col overflow-hidden" style={{ background: "radial-gradient(120% 70% at 50% 108%, #ffc83d 0%, #c98e00 18%, #1a2742 55%, #0b1220 100%)" }}>
      <div className="flex items-center justify-between px-6 pt-[max(env(safe-area-inset-top),18px)] lg:pt-12">
        <Wordmark light />
        <div className="flex rounded-full bg-white/10 p-0.5">
          {LANGS.map((l) => (
            <button key={l.id} onClick={() => setLang(l.id)} className={cn("h-7 w-9 rounded-full text-[11px] font-bold font-mono", l.id === lang ? "bg-sats text-ink" : "text-hero-ink")}>{l.flag}</button>
          ))}
        </div>
      </div>
      <div className="relative flex-1 flex flex-col justify-center items-center text-center px-6 text-hero-ink">
        <div className="relative h-44 w-full flex items-center justify-center">
          {ART.map((a, k) => <div key={k} className={cn("absolute transition-all duration-500", k === i ? "opacity-100 scale-100 float" : "opacity-0 scale-75")}>{a}</div>)}
        </div>
        <div className="min-h-[96px]">
          <h2 className="text-[27px] font-semibold tracking-[-0.03em] [font-family:Outfit]">{c.s[i][0]}</h2>
          <p className="text-[15px] opacity-80 leading-snug mt-1.5 max-w-[300px]">{c.s[i][1]}</p>
        </div>
        <div className="flex gap-1.5 mt-3">
          {[0, 1, 2].map((k) => <button key={k} aria-label={`${k + 1}`} onClick={() => setI(k)} className={cn("h-2 rounded-full transition-all", k === i ? "w-6 bg-sats" : "w-2 bg-white/30")} />)}
        </div>
      </div>
      <div className="relative rounded-t-[34px] bg-paper px-6 pt-6 pb-[max(env(safe-area-inset-bottom),24px)] space-y-3">
        <Button size="lg" className="w-full !h-16 flex-col !gap-0" onClick={w.startDemo}>
          <span className="flex items-center gap-2">{c.start} <IconArrow /></span>
          <span className="text-[12px] font-medium opacity-70">{c.sub}</span>
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" disabled={!w.ready || w.creating} onClick={w.loginPrivy}><IconMail size={16} />{c.email}</Button>
          <Button variant="outline" size="sm" onClick={() => w.connectKit().catch(() => {})}><IconWallet size={16} />{c.wallet}</Button>
        </div>
        <button onClick={onGuest} className="w-full text-center text-[13px] text-ink-soft">{c.look} →</button>
      </div>
    </div>
  );
}
