import { createRoot } from "react-dom/client";
import { PrivyProvider } from "@privy-io/react-auth";
import { I18nProvider } from "@/lib/i18n";
import { WalletProvider } from "@/lib/wallet";
import App from "@/app/App";
import "./index.css";

document.documentElement.dataset.theme = "cuaderno";

createRoot(document.getElementById("root")!).render(
  <PrivyProvider
    appId={import.meta.env.VITE_PRIVY_APP_ID}
    config={{ loginMethods: ["email", "google"], appearance: { theme: "light", accentColor: "#FFC83D" } }}
  >
    <I18nProvider>
      <WalletProvider>
        <App />
      </WalletProvider>
    </I18nProvider>
  </PrivyProvider>
);
