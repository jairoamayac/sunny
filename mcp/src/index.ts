#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as core from "./core.js";

const server = new McpServer({ name: "sunny", version: "0.1.0" }, {
  instructions: "Sunny lets you pay real-world local QR codes (PIX in Brazil, VietQR in Vietnam, QR Ph and more) with USDC on Stellar from this agent's own wallet. Always quote_qr first and show the user the local amount, recipient and USDC cost before pay_qr. Spending limits are enforced locally. Idle USDC earns yield in SunnyVault. Testnet only.",
});
const ok = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] });
const fail = (e: unknown) => ({ isError: true, content: [{ type: "text" as const, text: String((e as Error)?.message ?? e) }] });
const wrap = <A,>(fn: (a: A) => Promise<unknown>) => async (a: A) => { try { return ok(await fn(a)); } catch (e) { return fail(e); } };

server.registerTool("wallet_status", {
  title: "Wallet status",
  description: "The agent's Stellar address, liquid USDC, USDC saved in SunnyVault with its current APR, and today's spending limits.",
  inputSchema: {}, annotations: { readOnlyHint: true },
}, wrap(async () => ({ address: core.address, network: "stellar-testnet", walletUsdc: await core.walletUsdc(), savings: await core.savings(), limits: core.limits() })));

server.registerTool("fund_test_wallet", {
  title: "Fund test wallet",
  description: "Testnet only: create the agent's account with Friendbot, add the USDC trustline and swap test XLM for Circle testnet USDC.",
  inputSchema: { xlm: z.number().min(10).max(9000).optional().describe("Test XLM to swap for USDC (default 2000)") },
}, wrap(async ({ xlm }) => core.fundTestWallet(xlm)));

server.registerTool("quote_qr", {
  title: "Quote a QR",
  description: "Price a local QR code (the raw EMV text, starts with 000201) in USDC. Returns the local amount, recipient, rate and USDC cost, locked for 120 seconds. Does not move money.",
  inputSchema: { qr: z.string().min(20).describe("Raw text decoded from the QR"), amount: z.number().positive().optional().describe("Local-currency amount, only if the QR has none") },
  annotations: { readOnlyHint: true },
}, wrap(async ({ qr, amount }) => ({ ...(await core.quote(qr, amount)), limits: core.limits() })));

server.registerTool("pay_qr", {
  title: "Pay a QR",
  description: "Pay a local QR code end to end with the agent's USDC: quote, enforce limits, pull from savings if the wallet is short, sign and submit on Stellar, wait until Gaian pays the merchant, then sweep idle USDC back into savings. Moves real (testnet) money: confirm with the user first.",
  inputSchema: {
    qr: z.string().min(20).describe("Raw text decoded from the QR"),
    amount: z.number().positive().optional().describe("Local-currency amount, only if the QR has none"),
    max_usdc: z.number().positive().optional().describe("Abort if the quote costs more than this many USDC"),
  },
  annotations: { destructiveHint: true, openWorldHint: true },
}, wrap(async ({ qr, amount, max_usdc }) => core.payQr(qr, { amount, maxUsdc: max_usdc })));

server.registerTool("payment_status", {
  title: "Payment status",
  description: "Current status of a payment: awaiting_payment, payment_received, processing, completed, failed, expired.",
  inputSchema: { payment_id: z.string() }, annotations: { readOnlyHint: true },
}, wrap(async ({ payment_id }) => core.status(payment_id)));

server.registerTool("payment_history", {
  title: "Payment history",
  description: "Payments this agent made, newest first, with Stellar proof links.",
  inputSchema: {}, annotations: { readOnlyHint: true },
}, wrap(async () => core.history().map((p) => ({ ...p, proof: `https://stellar.expert/explorer/testnet/tx/${p.tx}` }))));

server.registerTool("save", {
  title: "Move USDC to savings",
  description: "Deposit liquid USDC into SunnyVault, where it earns the Blend USDC supply rate until it is needed to pay.",
  inputSchema: { amount: z.number().positive().describe("USDC to deposit") },
}, wrap(async ({ amount }) => ({ tx: await core.deposit(amount), savings: await core.savings() })));

server.registerTool("withdraw_savings", {
  title: "Withdraw from savings",
  description: "Move USDC from SunnyVault back to the agent's wallet.",
  inputSchema: { amount: z.number().positive().describe("USDC to withdraw") },
}, wrap(async ({ amount }) => ({ tx: await core.withdraw(amount), walletUsdc: await core.walletUsdc() })));

await server.connect(new StdioServerTransport());
