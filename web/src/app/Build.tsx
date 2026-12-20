import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Screen, Title, Card, Chips } from "./kit";
import { LINKS, SNIPPETS, SandboxKey, Code } from "./dev";

const T = {
  en: { k: "FOR DEVELOPERS", t: "Add QR payments\nto your app", lead: "Same API this app uses. Sandbox keys are free and instant.", key: "Get a sandbox key", note: "Shown once · Authorization: Bearer …", links: "Links" },
  es: { k: "PARA DESARROLLADORES", t: "Agrega pagos QR\na tu app", lead: "La misma API que usa esta app. Las llaves de sandbox son gratis e inmediatas.", key: "Crear llave de sandbox", note: "Se muestra una vez · Authorization: Bearer …", links: "Enlaces" },
  pt: { k: "PARA DESENVOLVEDORES", t: "Adicione pagamentos QR\nao seu app", lead: "A mesma API que este app usa. Chaves de sandbox grátis e na hora.", key: "Criar chave de sandbox", note: "Mostrada uma vez · Authorization: Bearer …", links: "Links" },
} as const;

export function Build() {
  const { lang } = useI18n();
  const c = T[lang as keyof typeof T] ?? T.en;
  const [tab, setTab] = useState<"sdk" | "curl">("sdk");
  return (
    <Screen>
      <Title kicker={c.k}>{c.t}</Title>
      <p className="text-ink-soft text-[15px] -mt-2">{c.lead}</p>
      <SandboxKey label={c.key} note={c.note} />
      <Chips value={tab} onChange={setTab} options={[{ id: "sdk", label: "SDK" }, { id: "curl", label: "cURL" }]} />
      <Code className="text-[11.5px]">{SNIPPETS[tab]}</Code>
      <Card className="!p-2">
        <p className="px-3 pt-2 pb-1 text-[12px] uppercase tracking-[0.14em] text-ink-soft">{c.links}</p>
        {([["API docs", LINKS.docs], ["GitHub", LINKS.github], ["@sunny/sdk", LINKS.sdk], ["Example (Node)", LINKS.example]] as const).map(([l, h]) => (
          <a key={l} href={h} target="_blank" className="flex justify-between rounded-2xl px-3 py-3 font-semibold hover:bg-paper-2">{l}<span className="text-ink-soft">↗</span></a>
        ))}
      </Card>
    </Screen>
  );
}
