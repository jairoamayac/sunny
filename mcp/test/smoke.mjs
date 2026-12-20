// Live E2E over MCP stdio against the sandbox: an agent wallet funds itself, saves, pays a PIX
// (topping up from SunnyVault because the wallet is short) and sweeps idle USDC back to savings.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { tmpdir } from "node:os";
import { join } from "node:path";
const PIX = "00020126380014br.gov.bcb.pix0116test@example.com520400005303986540525.005802BR5913FULANO DE TAL6009SAO PAULO62070503***6304EC18";
const client = new Client({ name: "smoke", version: "1" });
await client.connect(new StdioClientTransport({ command: "node", args: ["dist/index.js"], env: { ...process.env, SUNNY_STATE: join(tmpdir(), `sunny-agent-${Date.now()}.json`), SUNNY_LIQUID_BUFFER: "2" } }));
const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  const t = r.content[0].text; if (r.isError) throw new Error(`${name}: ${t}`);
  const j = JSON.parse(t); console.log(`▸ ${name}`, JSON.stringify(j).slice(0, 400)); return j;
};
console.log("tools:", (await client.listTools()).tools.map((t) => t.name).join(", "));
await call("fund_test_wallet", { xlm: 300 });
const st = await call("wallet_status");
await call("save", { amount: +(st.walletUsdc - 1).toFixed(2) });   // leave ~1 USDC liquid: the PIX costs ~4.8
await call("quote_qr", { qr: PIX });
const paid = await call("pay_qr", { qr: PIX, max_usdc: 10 });
if (paid.status !== "completed") throw new Error("payment not completed");
if (!(paid.fromSavingsUsdc > 0)) throw new Error("expected a top-up from savings");
await call("wallet_status");
await call("payment_history");
await client.close();
console.log("SMOKE OK");
