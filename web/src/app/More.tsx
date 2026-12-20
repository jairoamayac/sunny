import { toast } from "sonner";
import { useI18n, LANGS } from "@/lib/i18n";
import { useWallet } from "@/lib/wallet";
import { short, EXPLORER } from "@/lib/stellar";
import { IconCopy, IconOut, IconGlobe } from "@/brand/icons";
import { Screen, Title, Card, Chips } from "./kit";
import { LINKS } from "./dev";

const T = {
  en: { t: "Settings", acc: "Your Stellar account", lang: "Language", under: "Under the hood", rails: "Local payouts (PIX, VietQR, QR Ph…)", custody: "Treasury custody (MPC wallet)", chain: "Settlement network", help: "Help & links", out: "Sign out", note: "Testnet only. No real money moves." },
  es: { t: "Ajustes", acc: "Tu cuenta Stellar", lang: "Idioma", under: "Por dentro", rails: "Pagos locales (PIX, VietQR, QR Ph…)", custody: "Custodia de tesorería (wallet MPC)", chain: "Red de liquidación", help: "Ayuda y enlaces", out: "Cerrar sesión", note: "Solo testnet. No se mueve dinero real." },
  pt: { t: "Ajustes", acc: "Sua conta Stellar", lang: "Idioma", under: "Por dentro", rails: "Pagamentos locais (PIX, VietQR, QR Ph…)", custody: "Custódia da tesouraria (carteira MPC)", chain: "Rede de liquidação", help: "Ajuda e links", out: "Sair", note: "Só testnet. Nenhum dinheiro real se move." },
} as const;

export function More() {
  const { lang, setLang } = useI18n();
  const c = T[lang as keyof typeof T] ?? T.en;
  const w = useWallet();
  const row = "flex items-center justify-between rounded-2xl px-3 py-3 hover:bg-paper-2";
  return (
    <Screen>
      <Title>{c.t}</Title>
      {w.address && (
        <Card className="flex items-center gap-3">
          <span className="size-11 rounded-full bg-sats grid place-items-center font-bold">{(w.label ?? "S")[0]}</span>
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate">{c.acc}</p>
            <a href={`${EXPLORER}/account/${w.address}`} target="_blank" className="font-mono text-[12px] text-renglon">{short(w.address)} ↗</a>
          </div>
          <button aria-label="copy" onClick={() => { navigator.clipboard.writeText(w.address!); toast.success("✓"); }}><IconCopy size={18} /></button>
        </Card>
      )}
      <Card className="space-y-3">
        <div className="flex items-center gap-2 font-semibold"><IconGlobe size={20} />{c.lang}</div>
        <Chips value={lang} onChange={setLang} options={LANGS.map((l) => ({ id: l.id, label: l.label }))} />
      </Card>
      <Card className="!p-2">
        <p className="px-3 pt-2 pb-1 text-[12px] uppercase tracking-[0.14em] text-ink-soft">{c.under}</p>
        {([["Gaian", c.rails, LINKS.gaian], ["Fystack", c.custody, LINKS.fystack], ["Stellar", c.chain, LINKS.stellar]] as const).map(([n, d, h]) => (
          <a key={n} href={h} target="_blank" className={row}><span><b className="block">{n}</b><span className="text-[13px] text-ink-soft">{d}</span></span><span className="text-ink-soft">↗</span></a>
        ))}
      </Card>
      <Card className="!p-2">
        <p className="px-3 pt-2 pb-1 text-[12px] uppercase tracking-[0.14em] text-ink-soft">{c.help}</p>
        {([["API docs", LINKS.docs], ["GitHub", LINKS.github]] as const).map(([n, h]) => (
          <a key={n} href={h} target="_blank" className={row}><b>{n}</b><span className="text-ink-soft">↗</span></a>
        ))}
      </Card>
      {w.disconnect && <button onClick={() => w.disconnect?.()} className="w-full h-12 rounded-full border-2 border-ink/15 font-semibold inline-flex items-center justify-center gap-2"><IconOut size={18} />{c.out}</button>}
      <p className="text-center text-[12px] text-ink-soft">{c.note}</p>
    </Screen>
  );
}
