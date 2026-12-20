# @sunny/mcp: AI agents that pay real QR codes

An [MCP](https://modelcontextprotocol.io) server that gives any agent (Claude, Cursor, your own) a
**Stellar wallet with spending limits** that can pay **local QR codes** (PIX, VietQR, QR Ph…) in USDC,
and keeps idle dollars **earning yield in SunnyVault** until they are needed.

```
agent ──MCP──▶ sunny-mcp (your machine, holds the key)
                 ├─ Sunny API ──▶ Gaian ──▶ merchant paid in BRL / VND / PHP
                 ├─ Stellar: signs + submits the USDC payment (memo = order)
                 └─ SunnyVault (Soroban): idle USDC earns the Blend USDC supply rate
```

## Tools

| Tool | What it does | Moves money |
|---|---|---|
| `wallet_status` | Address, liquid USDC, savings + APR, today's limits | no |
| `fund_test_wallet` | Testnet: Friendbot + USDC trustline + XLM→USDC swap | testnet |
| `quote_qr` | Prices a QR in USDC (locked 120 s) | no |
| `pay_qr` | Quote → limits → top up from savings if short → sign → submit → wait for Gaian → sweep idle USDC to savings | **yes** |
| `payment_status` / `payment_history` | Track payments, with Stellar proof links | no |
| `save` / `withdraw_savings` | Move USDC in/out of SunnyVault | yes |

## Install

```bash
cd mcp && npm i && npm run build
```

Claude Desktop / Claude Code (`claude_desktop_config.json` or `.mcp.json`):

```json
{
  "mcpServers": {
    "sunny": {
      "command": "node",
      "args": ["/path/to/sunny/mcp/dist/index.js"],
      "env": { "SUNNY_MAX_PER_PAYMENT": "50", "SUNNY_MAX_PER_DAY": "200" }
    }
  }
}
```

Then ask: *"Fund your test wallet, then pay this PIX: 000201…6304EC18"*.

## Guardrails

| Env | Default | Meaning |
|---|---|---|
| `SUNNY_MAX_PER_PAYMENT` | `50` | Hard cap per payment (USDC), checked before any money moves |
| `SUNNY_MAX_PER_DAY` | `200` | Rolling daily cap (USDC) |
| `SUNNY_LIQUID_BUFFER` | `20` | USDC kept liquid; the rest is swept into SunnyVault after each payment |
| `SUNNY_AUTO_SAVE` | `true` | Turn the sweep off with `false` |
| `SUNNY_AGENT_SECRET` | generated | Bring your own key; otherwise one is created in `~/.sunny/agent.json` (mode 600) |
| `SUNNY_API_KEY` | auto | A sandbox key is created on first use |

`pay_qr` is annotated `destructiveHint`, so MCP clients ask the human before running it.

## SunnyVault (yield)

Soroban contract [`contracts/sunny_vault`](../contracts/sunny_vault), testnet `CCQT4COZ6OEVGWDKXB4VJBHIKQAKGLQYMUAGWR4QDXIW3KB7Y7TSUECS`:
share-based (ERC-4626 style) vault over Circle USDC with a virtual-share offset (no inflation attack),
internal accounting (donations can't move the price), checked math, re-auth on every value-moving
address and TTL bumps. 6 unit tests.

Yield: the keeper (`relayer/`, `POST /harvest`, every 5 min) reads Blend v2's USDC reserve on-chain,
computes its supply APR with Blend's interest model (utilization → borrow rate × ir_mod → × util × (1 − backstop)),
and pays the vault exactly that rate for the elapsed time. Live: `GET https://sunny-relayer.jairoamayac.workers.dev/vault`.

> **Testnet note.** Blend's testnet pool lends its own USDC (`USDC:GATALT…`), not the Circle USDC
> Gaian settles in, and the testnet DEX between them is ~100:0.8. So on testnet the keeper *mirrors*
> Blend's live rate from a funded reserve. On mainnet Blend lends Circle USDC and the vault supplies to it directly.

## Verified on testnet

`npm run smoke` drives the server over stdio: fund → save → quote → **pay a R$25 PIX with 1 USDC liquid
(3.80 pulled from the vault automatically)** → `completed`
([tx](https://stellar.expert/explorer/testnet/tx/9be54278633c90cf650dea2bf8d09a75a83afb21d429de941e432e9d36078c39)).
A harvest then paid 0.000913 USDC on 653.57 USDC over 281 s = 15.68 % APR
([tx](https://stellar.expert/explorer/testnet/tx/44d6f8fa2260863feebdfbb56f10501b719a449fb8c9ec8bce6d4f05b1d4f63b)).
A payment over `SUNNY_MAX_PER_PAYMENT` is rejected before any quote is paid.
