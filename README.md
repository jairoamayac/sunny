<p align="center"><img src="web/public/icon.svg" width="72" alt="Sunny"></p>
<h1 align="center">Sunny</h1>
<p align="center"><b>Let people, AI agents and company treasuries pay any local QR with dollars on Stellar.</b><br>
REST API · TypeScript SDK · MCP server for agents · Fystack MPC treasury · free sandbox · live web app</p>
<p align="center"><a href="https://github.com/jairoamayac/sunny/actions/workflows/ci.yml"><img src="https://github.com/jairoamayac/sunny/actions/workflows/ci.yml/badge.svg" alt="CI"></a></p>
<p align="center">
<a href="https://youtu.be/yXp9-CkVsa8"><b>▶ Demo video</b></a> ·
<a href="https://sunny.jairoamayac.workers.dev">Live app</a> ·
<a href="https://sunny-api.jairoamayac.workers.dev/docs">API docs</a> ·
<a href="https://sunny-api.jairoamayac.workers.dev/openapi.json">OpenAPI 3.1</a> ·
<a href="sdk">SDK</a> ·
<a href="mcp">AI agents (MCP)</a> ·
<a href="examples/pay-pix-sandbox.mjs">Example</a> ·
<a href="examples/pay-pix-fystack.mjs">Fystack treasury</a>
</p>

### ▶ Demo video (2 min)

[![Watch the Sunny demo on YouTube](brand/video-poster.png)](https://youtu.be/yXp9-CkVsa8)

> **AI agents can now pay real merchants' QR codes on Stellar, with spending limits.** One API for people, AI agents and Fystack MPC treasuries; Gaian pays the merchant in local currency in seconds.

**[Watch on YouTube](https://youtu.be/yXp9-CkVsa8)**: a person, an AI agent and a Fystack treasury each pay a real PIX on Stellar testnet. (Also in the repo: [`video/sunny-demo.mp4`](video/sunny-demo.mp4).)

![Sunny landing](brand/landing.png)

## The problem

Local QR rails are how a large share of the world now pays at the counter: **PIX** in Brazil, **VietQR** in Vietnam, **QR Ph** in the Philippines, and similar rails across Latin America and Asia. Merchants on those rails accept *their* currency, from *their* banks.

Meanwhile more and more people, freelancers, remote workers, travelers, and now software agents, hold their money as **dollars on-chain**. They hit the same wall every day:

- **Dollars on Stellar can't pay the coffee shop on the corner.** The merchant only shows a PIX or VietQR code.
- **The workarounds are slow and expensive:** cash out to a bank, wait, pay a foreign card's FX spread and fees, or ask a friend to pay and send them crypto.
- **AI agents and company treasuries can't pay the physical world at all.** Agentic payments today pay *APIs* (x402, MPP), not a merchant's QR code, and treasuries need policy and approvals, not a hot key.
- **For developers, building it is weeks of work:** QR parsing, FX quotes, KYC'd payer records, order lifecycles, HMAC-signed partner APIs, on-chain verification.

## The solution and value proposition

**Sunny makes any local QR payable with USDC on Stellar, through one API, for three kinds of payers.**

| For | Value |
|---|---|
| **People** holding USDC | Scan, see the exact price in USDC, sign once in your own wallet. The merchant gets local currency in seconds. Hold only XLM? A path payment converts it in the same transaction. |
| **AI agents** | An MCP server gives an agent its own Stellar wallet with **hard spending limits** (per payment, per day). It quotes, asks the human, pays a *real merchant*, and returns the on-chain proof. |
| **Company treasuries** | Pay suppliers' and employees' local QRs from a **Fystack MPC wallet**: no single key, and workspace policies auto-approve small payouts while larger ones wait for a human. |
| **Developers** | Three calls (`quote → pay → confirm`), a typed SDK, OpenAPI 3.1, a free sandbox key in one request, and a live console in the docs. Integrate in an afternoon, not weeks. |
| **Everyone's idle balance** | Waits in **SunnyVault** earning Blend's USDC supply rate, and is pulled out just in time to pay. |

Sunny is **non-custodial**: it never holds keys or funds. The payer always signs.

## Business model

Sunny is infrastructure, so it charges the businesses that build on it, not end users directly.

| Revenue line | How it works | Status |
|---|---|---|
| **Per-payment fee** | A small fee on top of Gaian's payout cost (target ~0.3–0.5 % of volume), shown in every quote before the payer signs | Planned for mainnet. Sandbox is free; today's quotes show only Gaian's protocol fee (e.g. $0.09 on a R$25 PIX) |
| **Developer plans** | Free sandbox and low volume; paid tiers with higher limits, webhooks, dashboards and SLAs | Planned |
| **Treasury / agent seats** | Per-workspace pricing for Fystack treasury mode and managed agent wallets with policy controls | Planned |
| **Yield share** | A small performance fee on yield earned by idle balances in SunnyVault | Planned (on mainnet, once the vault supplies to Blend directly) |

**Why it can work:** each payment Sunny routes is a Stellar transaction that costs a fraction of a cent and settles in ~5 s, so the margin lives in the fee, not in fighting network costs. Gaian carries the regulated local payout; Sunny owns the developer, agent and treasury experience on top.

**Go-to-market:** (1) wallets and neobanks with Stellar USDC users in LatAm and SEA that want "pay any QR" without building it, (2) AI-agent builders who need their agents to pay the physical world safely, (3) remote-first companies paying people and suppliers in Brazil, Vietnam and the Philippines from a dollar treasury.

## What it is

Sunny turns a **USDC balance on Stellar** into payments on local QR rails: **PIX** (Brazil), **VietQR** (Vietnam), **QR Ph** (Philippines) and more. Your user scans a QR, Sunny quotes it in USDC, the user's wallet signs one Stellar transaction, and the merchant gets paid in local currency.

- **For developers:** three API calls from scanned QR to paid merchant, with a typed SDK and a sandbox that settles for real on testnet.
- **Non-custodial:** the API hands back the *unsigned* Stellar transaction for the order. Sunny never holds keys or funds.
- **Three ways to pay:** from your users' wallets (live), from **AI agents** through an MCP server with spending limits (live), or from a company treasury in a **Fystack MPC wallet** with approval policies (live in sandbox).
- **Idle dollars earn:** balances wait in **SunnyVault**, a Soroban savings vault that tracks Blend's live USDC supply rate (~15.7 % on testnet today), and are pulled out just in time to pay.

Built for the *Build Your Bridge* challenge **"Stellar Payments with Fystack & Gaian"**.

## Why not call Gaian directly?

Gaian does the hard part: it pays the merchant in local currency. Sunny is the layer a product team would otherwise build on top of it.

| | Gaian API directly | Sunny |
|---|---|---|
| Auth | HMAC signing on your server | One Bearer key, free sandbox key in one call |
| Client | Raw HTTP | Typed SDK with a one-line `payQr()` helper, OpenAPI 3.1 |
| QR handling | You parse and route the EMV QR | Sunny parses it (amount, currency, static QRs) and quotes it in USDC |
| Who can pay | Your users | Your users, **AI agents with spending limits**, and company treasuries on **Fystack MPC** |
| Idle balances | Sit in the wallet | Earn in SunnyVault and are pulled out just in time to pay |
| Custody | Your choice | None: Sunny never holds keys or funds |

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

## How it uses Stellar

- **USDC settlement.** Every payment is a Circle USDC transfer on Stellar to Gaian's deposit address, tagged with the order memo so Gaian matches it to the merchant payout. Settles in ~5 s for a fraction of a cent.
- **Non-custodial signing, three signers.** The payer signs the order's transaction with their own wallet (Privy embedded wallet or Stellar Wallets Kit), the MCP server signs locally for AI agents, and treasuries sign through **Fystack MPC** under workspace policies.
- **Path payments.** A payer holding only XLM pays too: a `pathPaymentStrictReceive` swaps XLM → USDC on the Stellar DEX and delivers the exact quoted USDC, with the order memo, in one transaction ([`examples/pay-pix-xlm.mjs`](examples/pay-pix-xlm.mjs)).
- **Soroban.** SunnyVault is an ERC-4626-style USDC vault (virtual-share offset, internal accounting, checked math, 6 tests). A keeper Worker reads Blend v2's USDC reserve on-chain and harvests its live supply rate into the vault.
- **Soroban RPC + Horizon** for simulation, submission and status; the testnet DEX funds test wallets (XLM → USDC path payment).
- **[Caatinga](https://caatinga.dev)** manages the Soroban workspace, deployments and generated bindings.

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
| **Fystack** | MPC treasury wallet on Stellar: USDC trustline, balances, HMAC-signed withdrawals to Gaian with the order memo, workspace policy (auto-approve ≤ 50 USDC to Gaian, humans above) | Live in sandbox, end to end ([`examples/pay-pix-fystack.mjs`](examples/pay-pix-fystack.mjs)) |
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
| Fystack MPC treasury (auto-approved by policy) | [`e5282203…5d74`](https://stellar.expert/explorer/testnet/tx/e5282203ba94c705546ed17f7aa59ec0ff3932f5903f62be822613deb0cf5d74) |
| XLM-only payer via path payment | [`31a5aa1d…9be0`](https://stellar.expert/explorer/testnet/tx/31a5aa1d8049b5d69c4154de8605be7257fb0c143b3bca8f6d9bbd99b7379be0) |
| AI agent via MCP (topped up from SunnyVault) | [`8fe56b33…55b0`](https://stellar.expert/explorer/testnet/tx/8fe56b33479856924949c2b2b36dc55ff00543d9ee36db3ea45f93c6e9dd55b0) |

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
| `video/` | 2-minute demo (`sunny-demo.mp4`) and the scripts that record and assemble it |
| `examples/` | Node walkthroughs against the live API: user wallet (`pay-pix-sandbox.mjs`), XLM path payment (`pay-pix-xlm.mjs`) and Fystack treasury (`pay-pix-fystack.mjs`) |
| `web/` | React 19 + Vite + Tailwind app and desktop landing (Cloudflare Worker) |
| `relayer/` | Keeper Worker: harvests SunnyVault yield at Blend's live rate (`/vault`, `/harvest`) |
| `contracts/` | Soroban workspace managed with [Caatinga](https://caatinga.dev) |

> `contracts/` also holds contracts from an earlier prototype (`tab`, `credit_pool`, `margin_guard`, `test_token`). Sunny uses `sunny_vault`, `yield_feed` and `price_oracle`.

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
