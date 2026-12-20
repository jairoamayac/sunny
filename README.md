<p align="center"><img src="web/public/icon.svg" width="72" alt="Sunny"></p>
<h1 align="center">Sunny</h1>
<p align="center"><b>Pay any local QR with dollars on Stellar.</b><br>
REST API · TypeScript SDK · free sandbox · live web app</p>
<p align="center">
<a href="https://sunny.jairoamayac.workers.dev">Live app</a> ·
<a href="https://sunny-api.jairoamayac.workers.dev/docs">API docs</a> ·
<a href="https://sunny-api.jairoamayac.workers.dev/openapi.json">OpenAPI 3.1</a> ·
<a href="sdk">SDK</a> ·
<a href="mcp">AI agents (MCP)</a> ·
<a href="examples/pay-pix-sandbox.mjs">Example</a>
</p>

![Sunny landing](brand/landing.png)

## What it is

Sunny turns a **USDC balance on Stellar** into payments on local QR rails: **PIX** (Brazil), **VietQR** (Vietnam), **QR Ph** (Philippines) and more. Your user scans a QR, Sunny quotes it in USDC, the user's wallet signs one Stellar transaction, and the merchant gets paid in local currency.

- **For developers:** three API calls from scanned QR to paid merchant, with a typed SDK and a sandbox that settles for real on testnet.
- **Non-custodial:** Sunny returns *unsigned* transactions. It never holds keys or funds.
- **Three ways to pay:** from your users' wallets (live), from **AI agents** through an MCP server with spending limits (live), or from a company treasury in a **Fystack MPC wallet** (sandbox).
- **Idle dollars earn:** balances wait in **SunnyVault**, a Soroban savings vault that tracks Blend's live USDC supply rate (~15.7 % on testnet today), and are pulled out just in time to pay.

Built for the *Build Your Bridge* challenge **"Stellar Payments with Fystack & Gaian"**.

## How it works

```
your app ──Bearer key──▶ Sunny API (Cloudflare Workers) ──HMAC──▶ Gaian
   │                         │ quote · order · verify                │
   │  unsigned XDR ◀─────────┘                                       ▼
   ▼                                                    PIX · VietQR · QR Ph
user wallet / Fystack MPC ──USDC + memo──▶ Stellar ──▶ Gaian deposit address
```

| Step | Call | What happens |
|---|---|---|
| 1. Quote | `POST /v1/quotes` | Parses the EMV QR, asks Gaian for the rate, locks the USDC price for 120 s |
| 2. Pay | `POST /v1/payments` | Creates the Gaian order and returns an unsigned Stellar tx (USDC to the deposit address, with the order memo) |
| 3. Sign | your wallet | The payer signs and submits to Horizon |
| 4. Confirm | `POST /v1/payments/:id/confirm` | Gaian verifies the deposit and pays the merchant |
| 5. Track | `GET /v1/payments/:id` | `awaiting_payment → payment_received → processing → completed` |

## Quickstart (sandbox)

```bash
export SUNNY=https://sunny-api.jairoamayac.workers.dev

# 1. Free sandbox key (shown once)
curl -s -X POST $SUNNY/v1/sandbox/keys -d '{"name":"my-app"}'

# 2. Quote Gaian's sample PIX (R$25)
curl -s -X POST $SUNNY/v1/quotes -H "Authorization: Bearer $KEY" \
  -d '{"address":"G…","qr":"00020126380014br.gov.bcb.pix0116test@example.com520400005303986540525.005802BR5913FULANO DE TAL6009SAO PAULO62070503***6304EC18"}'
```

Or with the SDK:

```ts
import { Sunny } from "@sunny/sdk";

const sunny = new Sunny({ apiKey: process.env.SUNNY_KEY });
const receipt = await sunny.payQr({
  address: user.publicKey,
  qr: scannedText,
  sign: (tx) => wallet.sign(tx),
});
receipt.status; // "completed"
```

A full runnable walkthrough lives in [`examples/pay-pix-sandbox.mjs`](examples/pay-pix-sandbox.mjs). The interactive reference, with a live console, is at **[/docs](https://sunny-api.jairoamayac.workers.dev/docs)**.

## AI agents pay real QR codes

[`mcp/`](mcp) is an MCP server: Claude (or any agent) gets a Stellar wallet with hard limits and tools
`quote_qr`, `pay_qr`, `wallet_status`, `save`… Ask *"pay this PIX"* and it quotes, checks limits,
tops up from savings if needed, signs, and waits until Gaian pays the merchant. Idle USDC is swept back
into SunnyVault. Verified live: a R$25 PIX paid by an agent with 1 USDC liquid and 3.80 USDC pulled
from the vault ([tx](https://stellar.expert/explorer/testnet/tx/9be54278633c90cf650dea2bf8d09a75a83afb21d429de941e432e9d36078c39)).

## Integrations

| Partner | Used for | Status |
|---|---|---|
| **Gaian** | Quotes, orders and payouts on local QR rails (`/api/v2/quote`, `/orders`, `/verify`, `/exchange-rate`), sandbox KYC | Live in sandbox, end to end |
| **Fystack** | MPC treasury wallet on Stellar: creation, USDC trustline opt-in, balances, withdrawals to Gaian with the order memo | Wallet funded; withdrawal waits on a workspace approval policy |
| **Stellar** | USDC (Circle testnet) settlement, Horizon, testnet DEX for test funds | Live |
| **Blend v2** | Live USDC supply rate read on-chain; SunnyVault pays it on idle balances | Live (rate mirrored on testnet, see [mcp/README](mcp/README.md#sunnyvault-yield)) |
| **Privy / Stellar Wallets Kit** | Email/Google embedded wallets and existing wallets in the app | Live |

## Proof on testnet

Each payment went QR → quote → signed Stellar tx → Gaian order `completed`:

| Path | Transaction |
|---|---|
| Sunny API | [`89f37e6a…5c30`](https://stellar.expert/explorer/testnet/tx/89f37e6ac4c93fa37909f50deda05da55e818e1a3fa3e1056de8839c736f5c30) |
| `@sunny/sdk` | [`1fc94fd8…07c7`](https://stellar.expert/explorer/testnet/tx/1fc94fd860936c0ffdc2de8cb460382d32c072d76f9779724283e8854c9207c7) |
| Web app | [`b5033f86…263f`](https://stellar.expert/explorer/testnet/tx/b5033f86f43b7f33864102c02f7268e73f355494eed898150140aeea3bbc263f) |
| Fystack MPC treasury | [`GBFOG2T6…26LY`](https://stellar.expert/explorer/testnet/account/GBFOG2T6BYQIN2MDU5BGF7FN5GEFHEVWIGWLCFS5UB4CUQJF4PVC26LY) |

## The app

<p><img src="brand/app-home.png" width="300" alt="Sunny app"> <img src="brand/docs.png" width="520" alt="API docs"></p>

On a phone, Sunny is a full-screen wallet: USDC balance with local equivalents, **Pay QR** (camera scan or paste), **Build** (sandbox key and code) and settings. On desktop, the same live app runs inside a phone on the landing page.

## Repository

| Path | What |
|---|---|
| `api/` | Sunny API (Cloudflare Worker + KV): routes, Gaian HMAC client, docs page, OpenAPI |
| `sdk/` | `@sunny/sdk`: typed client and `payQr()` helper, with a live sandbox test |
| `mcp/` | `@sunny/mcp`: MCP server for AI agents (wallet, limits, pay QR, savings) |
| `contracts/sunny_vault` | SunnyVault: ERC-4626-style USDC savings vault (Soroban, 6 tests) |
| `examples/` | Node walkthrough against the live API |
| `web/` | React 19 + Vite + Tailwind app and desktop landing (Cloudflare Worker) |
| `relayer/` | Keeper Worker: harvests SunnyVault yield at Blend's live rate (`/vault`, `/harvest`) |
| `contracts/` | Soroban workspace managed with [Caatinga](https://caatinga.dev) |

## Run it locally

```bash
# API (needs GAIAN_KEY / GAIAN_SECRET in api/.dev.vars)
cd api && npm i && npx wrangler dev

# Web app
cd web && npm i && npm run dev

# SDK live test against the sandbox
cd sdk && npm i && npm test

# API docs: edit api/docs/index.html, then
cd api && npm run docs && npx wrangler deploy
```

Secrets never live in the repo: Gaian and Fystack credentials go in `.env` / `api/.dev.vars` (gitignored) and in Worker secrets.

## Security model

- No endpoint accepts a secret key; Sunny only builds unsigned XDR.
- Calls to Gaian are HMAC-SHA256 signed server-side.
- Sandbox API keys are stored as SHA-256 hashes.
- Treasury payouts go through Fystack MPC signing and workspace approval policies.

## Team

- **Jairo Amaya** · [@jairoamayac](https://github.com/jairoamayac)

---

Testnet only. No real money moves.
