import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n, LANGS } from "@/lib/i18n";
import { Wordmark } from "@/brand/Logo";
import { cn } from "@/lib/utils";
import { LINKS, PROOFS, SNIPPETS, MCP_CHAT, SandboxKey, Code, RateChip, useRates, useVault } from "./dev";

const T = {
  en: {
    nav: ["How it works", "AI agents", "Developers", "Proof"], docs: "Docs", open: "Get a key",
    kicker: "Stellar payments API · Gaian + Fystack",
    h: ["Pay any local QR", "with dollars."], lead: "Sunny turns a USDC balance on Stellar into PIX, VietQR, QR Ph and more. Your users scan, sign and the shop gets local money in seconds.",
    lead2: "One API. A free sandbox. Real settlement on testnet.",
    cta: "Get a sandbox key", cta2: "Try the live app", note: "No sign-up · keys are free · testnet only", keyNote: "Shown once · Authorization: Bearer …",
    phone: "This is the real app. Tap it.",
    corridors: "Live corridors from Gaian",
    st: [["3", "API calls", "from scanned QR to paid merchant"], ["120 s", "price lock", "every quote holds its rate for two minutes"], ["0", "keys held", "users sign; Sunny never touches funds"], ["~5 s", "on Stellar", "to settle the USDC leg"]],
    howK: "HOW IT WORKS", howH: ["A local payment,", "settled in dollars."],
    steps: [["Quote", "Send the QR text. Sunny parses the EMV code, asks Gaian for the rate and returns the USDC cost.", "POST /v1/quotes"], ["Sign", "You get an unsigned Stellar transaction with the order memo. Your user's wallet signs it, or your Fystack MPC treasury pays it.", "POST /v1/payments"], ["Settle", "Submit and confirm. Gaian sees the USDC on Stellar and pays the merchant through PIX, VietQR or QR Ph.", "POST /v1/payments/:id/confirm"]],
    modesK: "TWO WAYS TO PAY", modes: [["Your users' wallets", "Non-custodial. Works with any Stellar wallet, passkeys or an embedded wallet. Sunny only builds the transaction.", "Live"], ["Your company treasury", "Hold USDC in a Fystack MPC wallet with approval policies. Sunny pays QR orders from it: payroll, suppliers, refunds.", "Sandbox"]],
    agK: "AI AGENTS · MCP", agH: ["Your agent can now", "pay the real world."], agLead: "Plug Sunny into Claude or any MCP agent. It gets a Stellar wallet with hard spending limits, quotes any local QR, asks before paying, and settles through PIX, VietQR or QR Ph.", agPts: ["Per-payment and daily limits enforced before money moves", "Tops up from savings just in time, sweeps the rest back", "Every payment has a Stellar proof link"], agCta: "Add to your agent",
    vK: "SUNNYVAULT", vH: "Idle dollars earn while they wait.", vLead: "Balances sit in a Soroban savings vault that tracks Blend's live USDC supply rate, read on-chain every five minutes. Withdrawn the second a QR needs paying.", vApr: "live APR", vTvl: "in the vault", vUtil: "Blend utilization", vNote: "Testnet: Blend lends a different test USDC, so the keeper mirrors its rate. On mainnet the vault supplies to Blend directly.",
    devK: "FOR DEVELOPERS", devH: ["Ship QR payments", "this afternoon."], devLead: "Typed SDK, plain REST, a sandbox that settles for real on Gaian's test network. Create a key and run the example in under five minutes.",
    proofK: "PROOF, NOT SLIDES", proofH: "Paid end to end on testnet.", proofLead: "Each one went QR → quote → signed Stellar tx → Gaian order completed.", treasury: "Fystack MPC treasury on Stellar",
    endH: ["Your users already have", "a QR in front of them."], endCta: "Start building",
    foot: [["Product", [["Live app", "#app"], ["How it works", "#how"], ["Proof", "#proof"]]], ["Developers", [["API docs", LINKS.docs], ["SDK", LINKS.sdk], ["Example", LINKS.example], ["GitHub", LINKS.github]]], ["Built on", [["Stellar", LINKS.stellar], ["Gaian", LINKS.gaian], ["Fystack", LINKS.fystack]]]],
    legal: "Testnet only. No real money moves. Built for the Build Your Bridge hackathon.",
  },
  es: {
    nav: ["Cómo funciona", "Agentes IA", "Desarrolladores", "Pruebas"], docs: "Docs", open: "Crear llave",
    kicker: "API de pagos en Stellar · Gaian + Fystack",
    h: ["Paga cualquier QR local", "con dólares."], lead: "Sunny convierte un saldo en USDC sobre Stellar en PIX, VietQR, QR Ph y más. Tus usuarios escanean, firman y el comercio recibe moneda local en segundos.",
    lead2: "Una API. Un sandbox gratis. Liquidación real en testnet.",
    cta: "Crear llave de sandbox", cta2: "Probar la app en vivo", note: "Sin registro · llaves gratis · solo testnet", keyNote: "Se muestra una vez · Authorization: Bearer …",
    phone: "Esta es la app real. Tócala.",
    corridors: "Corredores en vivo desde Gaian",
    st: [["3", "llamadas", "del QR escaneado al comercio pagado"], ["120 s", "precio fijo", "cada cotización mantiene su tasa dos minutos"], ["0", "llaves custodiadas", "el usuario firma; Sunny nunca toca fondos"], ["~5 s", "en Stellar", "para liquidar el tramo en USDC"]],
    howK: "CÓMO FUNCIONA", howH: ["Un pago local,", "liquidado en dólares."],
    steps: [["Cotiza", "Envía el texto del QR. Sunny lee el código EMV, le pide la tasa a Gaian y devuelve el costo en USDC.", "POST /v1/quotes"], ["Firma", "Recibes una transacción de Stellar sin firmar con el memo de la orden. La firma la wallet de tu usuario, o la paga tu tesorería MPC de Fystack.", "POST /v1/payments"], ["Liquida", "Envía y confirma. Gaian ve el USDC en Stellar y le paga al comercio por PIX, VietQR o QR Ph.", "POST /v1/payments/:id/confirm"]],
    modesK: "DOS FORMAS DE PAGAR", modes: [["Wallets de tus usuarios", "Sin custodia. Funciona con cualquier wallet de Stellar, passkeys o una wallet embebida. Sunny solo arma la transacción.", "En vivo"], ["Tesorería de tu empresa", "Guarda USDC en una wallet MPC de Fystack con políticas de aprobación. Sunny paga órdenes QR desde ahí: nómina, proveedores, reembolsos.", "Sandbox"]],
    agK: "AGENTES DE IA · MCP", agH: ["Tu agente ya puede", "pagar el mundo real."], agLead: "Conecta Sunny a Claude o a cualquier agente MCP. Recibe una wallet de Stellar con límites de gasto, cotiza cualquier QR local, pregunta antes de pagar y liquida por PIX, VietQR o QR Ph.", agPts: ["Límites por pago y por día que se revisan antes de mover dinero", "Saca de los ahorros justo a tiempo y devuelve el resto", "Cada pago tiene su prueba en Stellar"], agCta: "Agrégalo a tu agente",
    vK: "SUNNYVAULT", vH: "Los dólares quietos rinden mientras esperan.", vLead: "El saldo espera en una bóveda de ahorro en Soroban que sigue la tasa real de USDC de Blend, leída en la cadena cada cinco minutos. Sale en el segundo en que hay que pagar un QR.", vApr: "APR en vivo", vTvl: "en la bóveda", vUtil: "utilización de Blend", vNote: "Testnet: Blend presta otro USDC de prueba, así que el keeper replica su tasa. En mainnet la bóveda deposita directo en Blend.",
    devK: "PARA DESARROLLADORES", devH: ["Pagos QR en tu app", "esta misma tarde."], devLead: "SDK tipado, REST simple y un sandbox que liquida de verdad en la red de prueba de Gaian. Crea una llave y corre el ejemplo en menos de cinco minutos.",
    proofK: "PRUEBAS, NO DIAPOSITIVAS", proofH: "Pagados de punta a punta en testnet.", proofLead: "Cada uno fue QR → cotización → tx de Stellar firmada → orden de Gaian completada.", treasury: "Tesorería MPC de Fystack en Stellar",
    endH: ["Tus usuarios ya tienen", "un QR enfrente."], endCta: "Empieza a construir",
    foot: [["Producto", [["App en vivo", "#app"], ["Cómo funciona", "#how"], ["Pruebas", "#proof"]]], ["Desarrolladores", [["Docs de la API", LINKS.docs], ["SDK", LINKS.sdk], ["Ejemplo", LINKS.example], ["GitHub", LINKS.github]]], ["Construido sobre", [["Stellar", LINKS.stellar], ["Gaian", LINKS.gaian], ["Fystack", LINKS.fystack]]]],
    legal: "Solo testnet. No se mueve dinero real. Hecho para el hackathon Build Your Bridge.",
  },
};

/** Fades a block in the first time it scrolls into view. */
function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); o.disconnect(); } }, { threshold: 0.15 });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={cn("transition-all duration-700 ease-out", on ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8", className)}>{children}</div>;
}

const Kicker = ({ children, dark }: { children: ReactNode; dark?: boolean }) =>
  <p className={cn("font-mono text-[12px] tracking-[0.22em] uppercase font-semibold", dark ? "text-sats" : "text-sats-edge")}>{children}</p>;

export function Landing({ phone }: { phone: ReactNode }) {
  const { lang, setLang } = useI18n();
  const c = lang === "es" || lang === "pt" ? T.es : T.en;
  const rates = useRates();
  const vault = useVault();
  const [tab, setTab] = useState<"sdk" | "curl">("sdk");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const f = () => setScrolled(scrollY > 20); addEventListener("scroll", f); return () => removeEventListener("scroll", f); }, []);
  const ext = (h: string) => (h.startsWith("#") ? {} : { target: "_blank", rel: "noreferrer" });

  return (
    <div className="bg-[#0b1220] text-paper min-h-dvh [font-feature-settings:'ss01']">
      {/* NAV */}
      <header className={cn("fixed inset-x-0 top-0 z-50 transition-all", scrolled ? "bg-[#0b1220]/80 backdrop-blur-xl border-b border-white/8" : "")}>
        <nav className="mx-auto max-w-[1240px] h-[72px] px-8 flex items-center gap-8">
          <a href="#top"><Wordmark light /></a>
          <div className="flex gap-7 text-[14px] text-paper/70">
            {(["#how", "#agents", "#dev", "#proof"] as const).map((h, i) => <a key={h} href={h} className="hover:text-paper">{c.nav[i]}</a>)}
            <a href={LINKS.docs} {...ext(LINKS.docs)} className="hover:text-paper">{c.docs} ↗</a>
            <a href={LINKS.github} {...ext(LINKS.github)} className="hover:text-paper">GitHub ↗</a>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="flex rounded-full bg-white/8 p-0.5">
              {LANGS.filter((l) => l.id !== "pt").map((l) => (
                <button key={l.id} onClick={() => setLang(l.id)} className={cn("h-7 px-3 rounded-full text-[11px] font-bold font-mono uppercase", (l.id === lang || (lang === "pt" && l.id === "es")) ? "bg-paper text-ink" : "text-paper/70")}>{l.id}</button>
              ))}
            </div>
            <a href="#dev" className="h-10 px-5 rounded-full bg-sats text-ink text-[14px] font-semibold inline-flex items-center gap-2 hover:brightness-105">{c.open} →</a>
          </div>
        </nav>
      </header>

      {/* HERO */}
      <section id="top" className="relative overflow-clip">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-[58%] top-[62%] size-[900px] rounded-full bg-[radial-gradient(circle,rgba(255,200,61,.42),rgba(201,142,0,.14)_38%,transparent_68%)] sun-pulse" />
          <div className="absolute -left-40 -top-40 size-[600px] rounded-full bg-[radial-gradient(circle,rgba(30,66,216,.25),transparent_65%)]" />
          <div className="absolute inset-0 opacity-[.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_60%_at_50%_40%,black,transparent)]" />
        </div>
        <div className="relative mx-auto max-w-[1240px] px-8 pt-[96px] pb-10 grid grid-cols-[1fr_auto] gap-12 items-center min-h-dvh">
          <div className="max-w-[640px]">
            <Reveal><Kicker dark>{c.kicker}</Kicker></Reveal>
            <Reveal delay={80}>
              <h1 className="mt-5 [font-family:Outfit] text-[clamp(52px,5.6vw,84px)] font-semibold leading-[0.98] tracking-[-0.045em]">
                {c.h[0]}<br /><span className="bg-gradient-to-r from-[#ffe08a] via-sats to-[#ff9f1c] bg-clip-text text-transparent">{c.h[1]}</span>
              </h1>
            </Reveal>
            <Reveal delay={160}>
              <p className="mt-6 text-[19px] leading-relaxed text-paper/75">{c.lead}</p>
              <p className="mt-3 text-[16px] font-semibold text-paper">{c.lead2}</p>
            </Reveal>
            <Reveal delay={240} className="mt-8 flex flex-wrap items-center gap-3">
              <SandboxKey label={c.cta} note={c.keyNote} dark />
              <a href="#app" className="h-12 px-6 rounded-full ring-1 ring-white/25 hover:ring-white/60 font-semibold inline-flex items-center">{c.cta2}</a>
            </Reveal>
            <Reveal delay={300}><p className="mt-4 text-[13px] text-paper/50">{c.note}</p></Reveal>
          </div>
          <div id="app" className="relative scroll-mt-24 flex flex-col items-center">
            <div className="hero-phone">{phone}</div>
            <p className="mt-4 text-[13px] text-paper/60 font-mono">↑ {c.phone}</p>
          </div>
        </div>
      </section>

      {/* CORRIDORS MARQUEE */}
      {!!rates.length && (
        <section className="border-y border-white/8 py-5 overflow-hidden">
          <div className="mx-auto max-w-[1240px] px-8 flex items-center gap-6">
            <p className="shrink-0 font-mono text-[11px] uppercase tracking-[0.2em] text-paper/50 flex items-center gap-2"><span className="size-2 rounded-full bg-dolar animate-pulse" />{c.corridors}</p>
            <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
              <div className="flex gap-3 w-max marquee">{[...rates, ...rates].map((r, i) => <RateChip key={i} r={r} dark />)}</div>
            </div>
          </div>
        </section>
      )}

      {/* STATS (light) */}
      <section className="bg-paper text-ink">
        <div className="mx-auto max-w-[1240px] px-8 py-24 grid grid-cols-4 gap-5">
          {c.st.map(([n, l, d], i) => (
            <Reveal key={l} delay={i * 80} className={cn("rounded-[28px] p-7 h-full", i === 3 ? "bg-sats" : "bg-white shadow-[0_1px_0_rgba(11,18,32,.06),0_20px_40px_-20px_rgba(11,18,32,.15)]")}>
              <p className="[font-family:Outfit] text-[56px] font-semibold tracking-[-0.04em] leading-none">{n}</p>
              <div className={cn("my-5 h-px", i === 3 ? "bg-ink/20" : "bg-ink/10")} />
              <p className="font-semibold">{l}</p>
              <p className="text-[14px] text-ink/60 mt-1">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="bg-paper text-ink scroll-mt-16">
        <div className="mx-auto max-w-[1240px] px-8 pb-28">
          <Reveal><Kicker>{c.howK}</Kicker>
            <h2 className="mt-4 [font-family:Outfit] text-[56px] font-semibold leading-[1] tracking-[-0.04em]">{c.howH[0]}<br /><span className="text-ink/35">{c.howH[1]}</span></h2></Reveal>
          <div className="mt-14 grid grid-cols-3 gap-5">
            {c.steps.map(([t, d, ep], i) => (
              <Reveal key={t} delay={i * 120} className="group relative rounded-[28px] bg-white p-7 shadow-[0_20px_40px_-24px_rgba(11,18,32,.2)] hover:-translate-y-1 transition-transform h-full">
                <span className="size-11 rounded-full bg-ink text-sats grid place-items-center font-mono font-bold">0{i + 1}</span>
                <h3 className="mt-6 text-[26px] font-semibold tracking-[-0.02em]">{t}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{d}</p>
                <code className="mt-6 inline-block rounded-full bg-sats-tint text-sats-edge px-3 py-1 text-[12px] font-mono font-semibold">{ep}</code>
                {i < 2 && <span className="absolute -right-4 top-1/2 z-10 size-8 rounded-full bg-paper grid place-items-center text-ink/40">→</span>}
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-16"><Kicker>{c.modesK}</Kicker></Reveal>
          <div className="mt-5 grid grid-cols-2 gap-5">
            {c.modes.map(([t, d, badge], i) => (
              <Reveal key={t} delay={i * 120} className={cn("rounded-[28px] p-8 h-full", i === 0 ? "bg-ink text-paper" : "bg-[linear-gradient(135deg,#fff1c7,#ffe08a)]")}>
                <div className="flex items-center justify-between">
                  <h3 className="text-[24px] font-semibold tracking-[-0.02em]">{t}</h3>
                  <span className={cn("rounded-full px-3 py-1 text-[12px] font-bold font-mono", i === 0 ? "bg-dolar text-white" : "bg-ink text-sats")}>{badge}</span>
                </div>
                <p className={cn("mt-3 text-[15px] leading-relaxed", i === 0 ? "text-paper/70" : "text-ink/70")}>{d}</p>
                <p className={cn("mt-6 font-mono text-[12px]", i === 0 ? "text-paper/50" : "text-ink/50")}>{i === 0 ? "Privy · Stellar Wallets Kit · passkeys" : "Fystack MPC · approval policies · USDC trustline"}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* AI AGENTS (dark) */}
      <section id="agents" className="relative overflow-clip scroll-mt-16">
        <div className="pointer-events-none absolute left-[-200px] top-[10%] size-[700px] rounded-full bg-[radial-gradient(circle,rgba(30,66,216,.28),transparent_65%)]" />
        <div className="relative mx-auto max-w-[1240px] px-8 py-28 grid grid-cols-[1fr_1fr] gap-14 items-center">
          <Reveal>
            <Kicker dark>{c.agK}</Kicker>
            <h2 className="mt-4 [font-family:Outfit] text-[56px] font-semibold leading-[1] tracking-[-0.04em]">{c.agH[0]}<br /><span className="text-sats">{c.agH[1]}</span></h2>
            <p className="mt-6 text-[17px] leading-relaxed text-paper/70 max-w-[500px]">{c.agLead}</p>
            <ul className="mt-6 space-y-2.5">{c.agPts.map((t) => <li key={t} className="flex gap-3 text-[15px] text-paper/85"><span className="text-sats">✓</span>{t}</li>)}</ul>
            <a href={LINKS.mcp} target="_blank" rel="noreferrer" className="mt-8 h-12 px-6 rounded-full bg-sats text-ink font-semibold inline-flex items-center gap-2 shadow-[0_4px_0_var(--sats-edge)]">{c.agCta} ↗</a>
          </Reveal>
          <Reveal delay={150}>
            <div className="rounded-[24px] bg-white/5 ring-1 ring-white/10 p-5 space-y-3 shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)]">
              {MCP_CHAT.map(([who, t], i) => (
                <div key={i} className={cn("flex", who === "you" ? "justify-end" : "justify-start")}>
                  {who === "tool"
                    ? <div className="font-mono text-[12px] text-paper/60 rounded-xl ring-1 ring-white/10 px-3 py-2"><span className="text-sats">⚙ </span>{t}</div>
                    : <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px]", who === "you" ? "bg-sats text-ink rounded-br-md" : "bg-white/10 rounded-bl-md")}>{t}</div>}
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* SUNNYVAULT (light) */}
      <section className="bg-paper text-ink">
        <div className="mx-auto max-w-[1240px] px-8 py-24 grid grid-cols-[1.1fr_1fr] gap-12 items-center">
          <Reveal>
            <Kicker>{c.vK}</Kicker>
            <h2 className="mt-4 [font-family:Outfit] text-[48px] font-semibold leading-[1.02] tracking-[-0.04em]">{c.vH}</h2>
            <p className="mt-4 text-ink/65 text-[17px] leading-relaxed max-w-[540px]">{c.vLead}</p>
            <p className="mt-4 text-[13px] text-ink/45 max-w-[540px]">{c.vNote}</p>
            <a href={LINKS.vault} target="_blank" rel="noreferrer" className="mt-5 inline-block font-mono text-[12px] text-renglon">SunnyVault · CCQT4C…SUECS ↗</a>
          </Reveal>
          <Reveal delay={120} className="grid grid-cols-2 gap-4">
            <div className="col-span-2 rounded-[28px] bg-ink text-paper p-8 relative overflow-clip">
              <div className="absolute -right-10 -top-10 size-40 rounded-full bg-sats/40 blur-3xl" />
              <p className="text-[13px] text-paper/60 font-mono uppercase tracking-[0.16em]">{c.vApr}</p>
              <p className="[font-family:Outfit] text-[72px] font-semibold tracking-[-0.04em] leading-none mt-2 text-sats">{vault ? vault.apr.toFixed(2) : "—"}%</p>
            </div>
            <div className="rounded-[24px] bg-white p-6 shadow-[0_20px_40px_-24px_rgba(11,18,32,.2)]"><p className="[font-family:Outfit] text-[30px] font-semibold">${vault ? vault.tvl.toLocaleString(undefined, { maximumFractionDigits: 0 }) : "—"}</p><p className="text-[13px] text-ink/55">{c.vTvl}</p></div>
            <div className="rounded-[24px] bg-white p-6 shadow-[0_20px_40px_-24px_rgba(11,18,32,.2)]"><p className="[font-family:Outfit] text-[30px] font-semibold">{vault ? vault.util.toFixed(0) : "—"}%</p><p className="text-[13px] text-ink/55">{c.vUtil}</p></div>
          </Reveal>
        </div>
      </section>

      {/* DEVELOPERS (dark) */}
      <section id="dev" className="relative overflow-clip scroll-mt-16">
        <div className="pointer-events-none absolute right-[-200px] top-[-100px] size-[700px] rounded-full bg-[radial-gradient(circle,rgba(255,200,61,.18),transparent_65%)]" />
        <div className="relative mx-auto max-w-[1240px] px-8 py-28 grid grid-cols-[1fr_1.1fr] gap-14 items-center">
          <Reveal>
            <Kicker dark>{c.devK}</Kicker>
            <h2 className="mt-4 [font-family:Outfit] text-[56px] font-semibold leading-[1] tracking-[-0.04em]">{c.devH[0]}<br /><span className="text-sats">{c.devH[1]}</span></h2>
            <p className="mt-6 text-[17px] leading-relaxed text-paper/70 max-w-[480px]">{c.devLead}</p>
            <div className="mt-8"><SandboxKey label={c.cta} note={c.keyNote} dark /></div>
            <div className="mt-8 grid grid-cols-2 gap-2 max-w-[440px]">
              {([["API docs", LINKS.docs], ["@sunny/sdk", LINKS.sdk], ["Node example", LINKS.example], ["GitHub", LINKS.github]] as const).map(([l, h]) => (
                <a key={l} href={h} target="_blank" rel="noreferrer" className="rounded-2xl bg-white/5 ring-1 ring-white/10 hover:ring-sats/60 px-4 py-3 flex justify-between font-semibold text-[14px]">{l}<span className="text-paper/40">↗</span></a>
              ))}
            </div>
          </Reveal>
          <Reveal delay={150}>
            <div className="rounded-[24px] bg-white/5 ring-1 ring-white/10 p-2 shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)]">
              <div className="flex items-center gap-2 px-3 py-2">
                <span className="size-3 rounded-full bg-[#ff5f57]" /><span className="size-3 rounded-full bg-[#febc2e]" /><span className="size-3 rounded-full bg-[#28c840]" />
                <div className="ml-4 flex gap-1">
                  {(["sdk", "curl"] as const).map((k) => <button key={k} onClick={() => setTab(k)} className={cn("px-3 h-7 rounded-full text-[12px] font-mono font-semibold", tab === k ? "bg-sats text-ink" : "text-paper/60")}>{k === "sdk" ? "TypeScript" : "cURL"}</button>)}
                </div>
              </div>
              <Code className="!ring-0 min-h-[330px] text-[13px]">{SNIPPETS[tab]}</Code>
            </div>
          </Reveal>
        </div>
      </section>

      {/* PROOF (light) */}
      <section id="proof" className="bg-paper text-ink scroll-mt-16">
        <div className="mx-auto max-w-[1240px] px-8 py-28">
          <Reveal><Kicker>{c.proofK}</Kicker>
            <h2 className="mt-4 [font-family:Outfit] text-[48px] font-semibold leading-[1.02] tracking-[-0.04em]">{c.proofH}</h2>
            <p className="mt-3 text-ink/60 text-[17px]">{c.proofLead}</p></Reveal>
          <div className="mt-10 rounded-[28px] bg-white shadow-[0_20px_40px_-24px_rgba(11,18,32,.2)] divide-y divide-ink/8">
            {PROOFS.map((p, i) => (
              <Reveal key={p.tx} delay={i * 80}>
                <a href={`https://stellar.expert/explorer/testnet/tx/${p.tx}`} target="_blank" rel="noreferrer" className="flex items-center gap-5 px-7 py-5 hover:bg-paper-2/60 first:rounded-t-[28px]">
                  <span className="rounded-full bg-dolar-tint text-dolar px-3 py-1 text-[12px] font-bold">completed</span>
                  <span className="font-semibold w-[240px]">{p.label}</span>
                  <span className="font-mono text-[13px] text-ink/50 flex-1 truncate">{p.tx}</span>
                  <span className="text-ink/40">↗</span>
                </a>
              </Reveal>
            ))}
            <a href={LINKS.treasury} target="_blank" rel="noreferrer" className="flex items-center gap-5 px-7 py-5 hover:bg-paper-2/60 rounded-b-[28px]">
              <span className="rounded-full bg-sats-tint text-sats-edge px-3 py-1 text-[12px] font-bold">MPC</span>
              <span className="font-semibold w-[240px]">{c.treasury}</span>
              <span className="font-mono text-[13px] text-ink/50 flex-1 truncate">GBFOG2T6BYQIN2MDU5BGF7FN5GEFHEVWIGWLCFS5UB4CUQJF4PVC26LY</span>
              <span className="text-ink/40">↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* CLOSING */}
      <section className="relative overflow-clip">
        <div className="pointer-events-none absolute left-1/2 bottom-[-520px] size-[900px] rounded-full bg-[radial-gradient(circle,#ffc83d,rgba(201,142,0,.35)_40%,transparent_68%)] sun-pulse" />
        <div className="relative mx-auto max-w-[1240px] px-8 py-32 text-center">
          <Reveal><h2 className="[font-family:Outfit] text-[64px] font-semibold leading-[1] tracking-[-0.045em]">{c.endH[0]}<br /><span className="text-sats">{c.endH[1]}</span></h2></Reveal>
          <Reveal delay={150} className="mt-10 flex justify-center gap-3">
            <a href="#dev" className="h-12 px-7 rounded-full bg-sats text-ink font-semibold inline-flex items-center shadow-[0_4px_0_var(--sats-edge)]">{c.endCta} →</a>
            <a href={LINKS.docs} target="_blank" rel="noreferrer" className="h-12 px-7 rounded-full ring-1 ring-white/30 font-semibold inline-flex items-center">{c.docs} ↗</a>
          </Reveal>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/8">
        <div className="mx-auto max-w-[1240px] px-8 py-14 grid grid-cols-[1.4fr_1fr_1fr_1fr] gap-10">
          <div><Wordmark light /><p className="mt-4 text-[14px] text-paper/50 max-w-[300px]">{c.legal}</p></div>
          {c.foot.map(([h, items]) => (
            <div key={h as string}>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-paper/40">{h as string}</p>
              <ul className="mt-4 space-y-2.5">
                {(items as unknown as [string, string][]).map(([l, href]) => <li key={l}><a href={href} {...ext(href)} className="text-[14px] text-paper/75 hover:text-sats">{l}{href.startsWith("#") ? "" : " ↗"}</a></li>)}
              </ul>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
}
